import { Response } from "express";
import { CustomRequest } from "../middlewares/authenticateToken";
import { UserRole, LoanStatus, Status } from "@prisma/client";
import prisma from "../utils/prisma";

const ADMIN_ROLES = new Set<UserRole>([
    "ADMIN",
    "ADMIN_LEVEL_1",
    "ADMIN_LEVEL_2",
    "ADMIN_LEVEL_3",
]);

/**
 * Get farmer statistics
 */
export const getFarmerStats = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user || !ADMIN_ROLES.has(req.user.role)) {
            return res.status(403).json({ message: "Unauthorized: Admin access required" });
        }

        const [
            totalFarmers,
            activeFarmers,
            totalLoansValueResult,
            repaymentData,
        ] = await Promise.all([
            // Total farmers
            prisma.user.count({
                where: { role: UserRole.FARMER },
            }),
            // Active farmers
            prisma.user.count({
                where: {
                    role: UserRole.FARMER,
                    accountStatus: Status.ACTIVE,
                },
            }),
            // Total loans value
            prisma.loanRequest.aggregate({
                where: {
                    farmer: {
                        role: UserRole.FARMER,
                    },
                },
                _sum: {
                    requestedAmount: true,
                },
            }),
            // Calculate repayment rates
            prisma.loanRequest.findMany({
                where: {
                    farmer: {
                        role: UserRole.FARMER,
                    },
                    status: {
                        in: [LoanStatus.DISBURSED, LoanStatus.COMPLETED, LoanStatus.IN_PROGRESS],
                    },
                },
                select: {
                    requestedAmount: true,
                    repaidAmount: true,
                },
            }),
        ]);

        // Calculate average repayment rate
        let avgRepaymentRate = 0;
        if (repaymentData.length > 0) {
            const totalRequested = repaymentData.reduce(
                (sum, loan) => sum + Number(loan.requestedAmount || 0),
                0
            );
            const totalRepaid = repaymentData.reduce(
                (sum, loan) => sum + Number(loan.repaidAmount || 0),
                0
            );
            avgRepaymentRate = totalRequested > 0 ? (totalRepaid / totalRequested) * 100 : 0;
        }

        return res.status(200).json({
            success: true,
            data: {
                totalFarmers,
                activeFarmers,
                avgRepaymentRate: Number(avgRepaymentRate.toFixed(1)),
                totalLoansValue: Number(totalLoansValueResult._sum.requestedAmount || 0),
            },
        });
    } catch (error: any) {
        console.error("Error fetching farmer stats:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch farmer statistics",
            error: error.message,
        });
    }
};

/**
 * Get all farmers with their details
 */
export const getAllFarmers = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user || !ADMIN_ROLES.has(req.user.role)) {
            return res.status(403).json({ message: "Unauthorized: Admin access required" });
        }

        const { search, status, location } = req.query;

        // Build where clause
        const where: any = {
            role: UserRole.FARMER,
        };

        // Status filter
        if (status && status !== 'all') {
            if (status === 'active') {
                where.accountStatus = Status.ACTIVE;
            } else if (status === 'suspended') {
                where.accountStatus = Status.SUSPENDED;
            } else if (status === 'under_review') {
                where.accountStatus = Status.BLOCKED;
            }
        }

        // Location filter - extract state name if location includes comma
        if (location && location !== 'all') {
            const locationState = (location as string).split(',')[0].trim();
            where.farmerProfile = {
                farmState: { contains: locationState, mode: 'insensitive' },
            };
        }

        // Search filter
        if (search && typeof search === 'string') {
            const searchTerm = search.toLowerCase();
            where.OR = [
                { id: { contains: searchTerm, mode: 'insensitive' } },
                { email: { contains: searchTerm, mode: 'insensitive' } },
                { firstName: { contains: searchTerm, mode: 'insensitive' } },
                { surName: { contains: searchTerm, mode: 'insensitive' } },
                {
                    farmerProfile: {
                        farmLocation: { contains: searchTerm, mode: 'insensitive' },
                    },
                },
            ];
        }

        const farmers = await prisma.user.findMany({
            where,
            include: {
                farmerProfile: {
                    select: {
                        farmSize: true,
                        farmState: true,
                        farmLga: true,
                        farmLocation: true,
                        cropTypes: true,
                        livestockTypes: true,
                    },
                },
                LoanRequest: {
                    select: {
                        id: true,
                        requestedAmount: true,
                        repaidAmount: true,
                        status: true,
                        disbursedDate: true,
                        dueDate: true,
                        loanPurpose: true,
                    },
                },
                wallet: {
                    select: {
                        Balance: true,
                    },
                },
                ordersAsSeller: {
                    select: {
                        goodsAmount: true,
                        status: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        // Format farmers data
        const formattedFarmers = farmers.map((farmer) => {
            const loans = farmer.LoanRequest || [];
            const totalLoans = loans.length;
            const activeLoans = loans.filter(
                (loan) =>
                    loan.status === LoanStatus.DISBURSED ||
                    loan.status === LoanStatus.IN_PROGRESS ||
                    loan.status === LoanStatus.APPROVED_PENDING_DISBURSEMENT
            ).length;

            // Calculate repayment rate
            const completedLoans = loans.filter(
                (loan) => loan.status === LoanStatus.COMPLETED || loan.status === LoanStatus.DISBURSED
            );
            let repaymentRate = 100;
            if (completedLoans.length > 0) {
                const totalRequested = completedLoans.reduce(
                    (sum, loan) => sum + Number(loan.requestedAmount || 0),
                    0
                );
                const totalRepaid = completedLoans.reduce(
                    (sum, loan) => sum + Number(loan.repaidAmount || 0),
                    0
                );
                repaymentRate = totalRequested > 0 ? (totalRepaid / totalRequested) * 100 : 100;
            }

            // Calculate total earnings from orders
            const totalEarnings = farmer.ordersAsSeller
                .filter((order) => order.status === 'DELIVERED' || order.status === 'ACCEPTED')
                .reduce((sum, order) => sum + Number(order.goodsAmount || 0), 0);

            // Get reputation/rating
            const reputation = Number(farmer.rating || 0);

            // Map account status to component status
            let status = 'active';
            if (farmer.accountStatus === Status.SUSPENDED) {
                status = 'suspended';
            } else if (farmer.accountStatus === Status.BLOCKED) {
                status = 'under_review';
            }

            return {
                id: farmer.id,
                farmerId: `FAR${farmer.id.substring(0, 6).toUpperCase()}`,
                firstName: farmer.firstName,
                lastName: farmer.surName,
                email: farmer.email,
                phone: farmer.phoneNumber || 'N/A',
                joinDate: farmer.createdAt.toISOString(),
                farmName: farmer.farmerProfile?.farmLocation?.split(',')[0] || 'Unnamed Farm',
                farmSize: farmer.farmerProfile?.farmSize || 0,
                location: farmer.farmerProfile?.farmState
                    ? `${farmer.farmerProfile.farmState}${farmer.farmerProfile.farmLga ? `, ${farmer.farmerProfile.farmLga}` : ''}`
                    : 'Unknown',
                cropTypes: (farmer.farmerProfile?.cropTypes || []).map((crop: string) => crop.replace(/_/g, ' ')),
                livestockTypes: (farmer.farmerProfile?.livestockTypes || []).map((livestock: string) => livestock.replace(/_/g, ' ')),
                reputation,
                totalLoans,
                activeLoans,
                repaymentRate: Number(repaymentRate.toFixed(0)),
                totalEarnings: Number(totalEarnings),
                status,
                walletBalance: Number(farmer.wallet?.Balance || 0),
                loans: loans.map((loan) => ({
                    id: loan.id,
                    amount: Number(loan.requestedAmount || 0),
                    category: loan.loanPurpose?.toLowerCase().includes('livestock')
                        ? 'livestock'
                        : loan.loanPurpose?.toLowerCase().includes('equipment')
                            ? 'equipment'
                            : 'crop',
                    status:
                        loan.status === LoanStatus.DISBURSED || loan.status === LoanStatus.IN_PROGRESS
                            ? 'active'
                            : loan.status === LoanStatus.COMPLETED
                                ? 'completed'
                                : 'defaulted',
                    disbursementDate: loan.disbursedDate?.toISOString(),
                    dueDate: loan.dueDate?.toISOString() || new Date().toISOString(),
                    paidAmount: Number(loan.repaidAmount || 0),
                    remainingAmount: Number(loan.requestedAmount || 0) - Number(loan.repaidAmount || 0),
                })),
            };
        });

        return res.status(200).json({
            success: true,
            data: formattedFarmers,
            count: formattedFarmers.length,
        });
    } catch (error: any) {
        console.error("Error fetching farmers:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch farmers",
            error: error.message,
        });
    }
};

/**
 * Get single farmer details
 */
export const getFarmerById = async (req: CustomRequest, res: Response) => {
    try {
        if (!req.user || !ADMIN_ROLES.has(req.user.role)) {
            return res.status(403).json({ message: "Unauthorized: Admin access required" });
        }

        const { id } = req.params;

        const farmer = await prisma.user.findUnique({
            where: { id },
            include: {
                farmerProfile: true,
                LoanRequest: {
                    include: {
                        repaymentSchedules: true,
                    },
                },
                wallet: true,
                ordersAsSeller: {
                    include: {
                        orderItems: {
                            include: {
                                product: true,
                            },
                        },
                    },
                },
            },
        });

        if (!farmer || farmer.role !== UserRole.FARMER) {
            return res.status(404).json({
                success: false,
                message: "Farmer not found",
            });
        }

        // Format farmer data similar to getAllFarmers
        const loans = farmer.LoanRequest || [];
        const completedLoans = loans.filter(
            (loan) => loan.status === LoanStatus.COMPLETED || loan.status === LoanStatus.DISBURSED
        );
        let repaymentRate = 100;
        if (completedLoans.length > 0) {
            const totalRequested = completedLoans.reduce(
                (sum, loan) => sum + Number(loan.requestedAmount || 0),
                0
            );
            const totalRepaid = completedLoans.reduce(
                (sum, loan) => sum + Number(loan.repaidAmount || 0),
                0
            );
            repaymentRate = totalRequested > 0 ? (totalRepaid / totalRequested) * 100 : 100;
        }

        const totalEarnings = farmer.ordersAsSeller
            .filter((order) => order.status === 'DELIVERED' || order.status === 'ACCEPTED')
            .reduce((sum, order) => sum + Number(order.goodsAmount || 0), 0);

        let status = 'active';
        if (farmer.accountStatus === Status.SUSPENDED) {
            status = 'suspended';
        } else if (farmer.accountStatus === Status.BLOCKED) {
            status = 'under_review';
        }

        const formattedFarmer = {
            id: farmer.id,
            farmerId: `FAR${farmer.id.substring(0, 6).toUpperCase()}`,
            firstName: farmer.firstName,
            lastName: farmer.surName,
            email: farmer.email,
            phone: farmer.phoneNumber || 'N/A',
            joinDate: farmer.createdAt.toISOString(),
            farmName: farmer.farmerProfile?.farmLocation?.split(',')[0] || 'Unnamed Farm',
            farmSize: farmer.farmerProfile?.farmSize || 0,
            location: farmer.farmerProfile?.farmState
                ? `${farmer.farmerProfile.farmState}${farmer.farmerProfile.farmLga ? `, ${farmer.farmerProfile.farmLga}` : ''}`
                : 'Unknown',
            cropTypes: farmer.farmerProfile?.cropTypes || [],
            livestockTypes: farmer.farmerProfile?.livestockTypes || [],
            reputation: Number(farmer.rating || 0),
            totalLoans: loans.length,
            activeLoans: loans.filter(
                (loan) =>
                    loan.status === LoanStatus.DISBURSED ||
                    loan.status === LoanStatus.IN_PROGRESS ||
                    loan.status === LoanStatus.APPROVED_PENDING_DISBURSEMENT
            ).length,
            repaymentRate: Number(repaymentRate.toFixed(0)),
            totalEarnings: Number(totalEarnings),
            status,
            walletBalance: Number(farmer.wallet?.Balance || 0),
            loans: loans.map((loan) => ({
                id: loan.id,
                amount: Number(loan.requestedAmount || 0),
                category: loan.loanPurpose?.toLowerCase().includes('livestock')
                    ? 'livestock'
                    : loan.loanPurpose?.toLowerCase().includes('equipment')
                        ? 'equipment'
                        : 'crop',
                status:
                    loan.status === LoanStatus.DISBURSED || loan.status === LoanStatus.IN_PROGRESS
                        ? 'active'
                        : loan.status === LoanStatus.COMPLETED
                            ? 'completed'
                            : 'defaulted',
                disbursementDate: loan.disbursedDate?.toISOString() || loan.createdAt.toISOString(),
                dueDate: loan.dueDate?.toISOString() || new Date().toISOString(),
                paidAmount: Number(loan.repaidAmount || 0),
                remainingAmount: Number(loan.requestedAmount || 0) - Number(loan.repaidAmount || 0),
                repaymentSchedules: loan.repaymentSchedules || [],
            })),
        };

        return res.status(200).json({
            success: true,
            data: formattedFarmer,
        });
    } catch (error: any) {
        console.error("Error fetching farmer:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch farmer",
            error: error.message,
        });
    }
};

