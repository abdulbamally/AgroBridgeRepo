import { PrismaClient, UserRole, User, PaymentStatus, OrderStatus, TransactionStatus, TransactionType, AccountType, LoanStatus, ProcurementStatus, NotificationType } from '@prisma/client';
import { faker } from '@faker-js/faker';
import { SEED_CONFIG, NIGERIAN_STATES, NIGERIAN_LGAS } from './seed-config';
import bcrypt from 'bcryptjs';
import * as fs from 'fs';
import * as path from 'path';
import { generateTransactionReference } from "../src/utils/helpers";

const prisma = new PrismaClient();

const usedEmails = new Set<string>();
const usedPhoneNumbers = new Set<string>();
const usedNINs = new Set<string>();
const usedBVNs = new Set<string>();

const TEST_LOGIN_COUNT = 20;
const testAccounts: {
  userId: string;
  firebaseUid: string;
  email: string;
  password: string;
  role: UserRole;
}[] = [];

function generateUniqueEmail(firstName: string, lastName: string): string {
  let email: string;
  let attempts = 0;

  do {
    const randomNumber = faker.number.int({ min: 1, max: 999 });
    email = faker.internet.email({
      firstName,
      lastName,
      provider: 'agrobridge.com'
    }).toLowerCase();

    if (attempts > 0) {
      email = email.replace('@', `${randomNumber}@`);
    }

    attempts++;
    if (attempts > 10) {
      email = `${firstName.toLowerCase()}.${lastName.toLowerCase()}${faker.string.uuid().substring(0, 8)}@agrobridge.com`;
    }
  } while (usedEmails.has(email));

  usedEmails.add(email);
  return email;
}

function generateUniquePhoneNumber(): string {
  let phoneNumber: string;
  do {
    phoneNumber = `+234${faker.string.numeric(10)}`;
  } while (usedPhoneNumbers.has(phoneNumber));
  usedPhoneNumbers.add(phoneNumber);
  return phoneNumber;
}

function generateUniqueNIN(): string {
  let nin: string;
  do {
    nin = faker.string.numeric(11);
  } while (usedNINs.has(nin));
  usedNINs.add(nin);
  return nin;
}

function generateUniqueBVN(): string {
  let bvn: string;
  do {
    bvn = faker.string.numeric(11);
  } while (usedBVNs.has(bvn));
  usedBVNs.add(bvn);
  return bvn;
}

async function main() {
  console.log('🌱 Starting comprehensive database seeding...');

  // Clear existing data
  await clearDatabase();
  usedEmails.clear();
  usedPhoneNumbers.clear();
  usedNINs.clear();
  usedBVNs.clear();

  // Step 1: Create all 8 system accounts first
  console.log('🏦 Creating system accounts...');
  const systemAccounts = await createSystemAccounts();

  // Step 2: Create users with different roles
  console.log('👥 Creating users...');
  const users = await createUsers();

  // Step 3: Create farmer profiles (farmers sell products)
  const farmers = users.filter(user => user.role === 'FARMER');
  await createFarmerProfiles(farmers);

  // Step 4: Create customer profiles (users who buy products)
  const customers = users.filter(user => user.role === 'CUSTOMER');
  await createCustomerProfiles(customers);

  // Step 5: Create other profiles (business, supplier, delivery partner, labor worker)
  await createOtherProfiles(users);

  // Step 6: Create wallets for all users
  console.log('💳 Creating wallets...');
  await createWallets(users);

  // Step 7: Create products (sold by farmers and suppliers)
  console.log('📦 Creating products...');
  await createProducts(users);

  // Step 8: Create loan requests
  console.log('💰 Creating loan requests...');
  const loanRequests = await createLoanRequests(farmers);

  // Step 9: Create repayment schedules for approved/disbursed loans
  console.log('📅 Creating repayment schedules...');
  await createRepaymentSchedules(loanRequests);

  // Step 10: Create procurement requests linked to loans
  console.log('🛒 Creating procurement requests...');
  await createProcurementRequests(loanRequests, farmers);

  // Step 11: Create orders (customers buying from farmers)
  console.log('🛍️ Creating orders...');
  await createOrdersAndTransactions(users);

  // Step 12: Create investments
  const investors = users.filter(user => user.role === 'INVESTOR');
  await createInvestments(investors);

  // Step 13: Create transaction histories
  console.log('📊 Creating transaction histories...');
  await createTransactionHistories();

  // Step 14: Create user notifications
  console.log('🔔 Creating user notifications...');
  await createUserNotifications(users);

  // Step 15: Create admin notifications
  console.log('📢 Creating admin notifications...');
  await createAdminNotifications();

  // Step 16: Create audit logs
  console.log('📝 Creating audit logs...');
  await createAuditLogs(users);

  // Write test login accounts to JSON
  const testFilePath = path.join(process.cwd(), 'prisma', 'seed-test-users.json');
  fs.writeFileSync(testFilePath, JSON.stringify(testAccounts, null, 2), 'utf-8');
  console.log(`📝 Wrote ${testAccounts.length} test login accounts to ${testFilePath}`);

  console.log('✅ Database seeding completed!');
  console.log(`📊 Summary:`);
  console.log(`   - Users: ${users.length}`);
  console.log(`   - Farmers: ${farmers.length}`);
  console.log(`   - Customers: ${customers.length}`);
  console.log(`   - System Accounts: ${systemAccounts.length}`);
}

async function clearDatabase() {
  console.log('🧹 Clearing existing data...');

  const models = [
    'UserNotification',
    'Notification',
    'AdmingNotification',
    'TransactionHistory',
    'Transaction',
    'RepaymentSchedule',
    'ProcurementItem',
    'ProcurementRequest',
    'OrderItem',
    'Order',
    'Investment',
    'ProfitShare',
    'Claim',
    'FundingPool',
    'Guarantor',
    'LivestockLoanDetails',
    'LoanRequest',
    'Images',
    'Product',
    'Wallet',
    'AuditLog',
    'Reports',
    'Account',
    'ProfessionalProfile',
    'CustomerProfile',
    'InvestorProfile',
    'OrganizationProfile',
    'LaborWorkerProfile',
    'DeliveryPartnerProfile',
    'SupplierProfile',
    'BusinessProfile',
    'FarmerProfile',
    'LivestockProject',
    'Auth',
    'User'
  ];

  for (const model of models) {
    try {
      await (prisma as any)[model.toLowerCase()].deleteMany();
      console.log(`✅ Cleared ${model}`);
    } catch (error) {
      console.log(`⚠️ Could not clear ${model}: ${error}`);
    }
  }
}

async function createSystemAccounts() {
  const systemUsers = [
    { firebaseUid: 'system-investor-pool', email: 'investor-pool@system.local', name: 'Investor Pool', accountType: AccountType.INVESTOR_POOL },
    { firebaseUid: 'system-company-pool', email: 'company-pool@system.local', name: 'Company Pool', accountType: AccountType.COMPANY_POOL },
    { firebaseUid: 'system-escrow-pool', email: 'escrow-pool@system.local', name: 'Escrow Pool', accountType: AccountType.ESCROW_POOL },
    { firebaseUid: 'system-takaful-pool', email: 'takaful-pool@system.local', name: 'Takaful Pool', accountType: AccountType.TAKAFUL_POOL },
    { firebaseUid: 'system-cooperative-pool', email: 'cooperative-pool@system.local', name: 'Cooperative Pool', accountType: AccountType.COOPERATIVE_POOL },
    { firebaseUid: 'system-insurance-pool', email: 'insurance-pool@system.local', name: 'Insurance Pool', accountType: AccountType.INSURANCE_POOL },
    { firebaseUid: 'system-ngo-pool', email: 'ngo-pool@system.local', name: 'NGO Pool', accountType: AccountType.NGO_POOL },
    { firebaseUid: 'system-user-pool', email: 'user-pool@system.local', name: 'User Pool', accountType: AccountType.USER },
  ];

  const createdAccounts: any[] = [];

  for (const sysUser of systemUsers) {
    try {
      // Create system user
      const user = await prisma.user.upsert({
        where: { firebaseUid: sysUser.firebaseUid },
        update: {},
        create: {
          firebaseUid: sysUser.firebaseUid,
          email: sysUser.email,
          firstName: sysUser.name,
          middleName: '',
          surName: '(System)',
          role: UserRole.SYSTEM,
          isVerified: true,
          isProfileComplete: true,
        },
      });

      // Create system account
      const account = await prisma.account.upsert({
        where: { accountNumber: `SYS-${sysUser.accountType}` },
        update: {},
        create: {
          accountNumber: `SYS-${sysUser.accountType}-${faker.string.alphanumeric(6).toUpperCase()}`,
          accountType: sysUser.accountType,
          balance: faker.number.float({ min: 1000000, max: 10000000 }),
          description: `${sysUser.name} System Account`,
        },
      });

      createdAccounts.push(account);
      console.log(`✅ Created system account: ${sysUser.name}`);
    } catch (error) {
      console.error(`❌ Failed to create system account ${sysUser.name}:`, error);
    }
  }

  return createdAccounts;
}

async function createUsers() {
  console.log('👥 Creating users...');

  const users: User[] = [];
  const roles: UserRole[] = [
    UserRole.FARMER, UserRole.CUSTOMER, UserRole.SUPPLIER, UserRole.DELIVERY_PARTNER,
    UserRole.INVESTOR, UserRole.ADMIN_LEVEL_1, UserRole.BUSINESS, UserRole.LABOR_WORKER
  ];

  for (let i = 0; i < SEED_CONFIG.TOTAL_USERS; i++) {
    const role: UserRole = i < SEED_CONFIG.TOTAL_FARMERS ? UserRole.FARMER :
      i < SEED_CONFIG.TOTAL_FARMERS + SEED_CONFIG.TOTAL_CUSTOMERS ? UserRole.CUSTOMER :
        i < SEED_CONFIG.TOTAL_FARMERS + SEED_CONFIG.TOTAL_CUSTOMERS + SEED_CONFIG.TOTAL_SUPPLIERS ? UserRole.SUPPLIER :
          i < SEED_CONFIG.TOTAL_FARMERS + SEED_CONFIG.TOTAL_CUSTOMERS + SEED_CONFIG.TOTAL_SUPPLIERS + SEED_CONFIG.TOTAL_DELIVERY_PARTNERS ? UserRole.DELIVERY_PARTNER :
            i < SEED_CONFIG.TOTAL_FARMERS + SEED_CONFIG.TOTAL_CUSTOMERS + SEED_CONFIG.TOTAL_SUPPLIERS + SEED_CONFIG.TOTAL_DELIVERY_PARTNERS + SEED_CONFIG.TOTAL_INVESTORS ? UserRole.INVESTOR :
              roles[Math.floor(Math.random() * roles.length)];

    const firstName = faker.person.firstName();
    const middleName = faker.person.middleName();
    const surName = faker.person.lastName();

    const email = generateUniqueEmail(firstName, surName);
    const phoneNumber = generateUniquePhoneNumber();
    const nin = generateUniqueNIN();
    const bvn = generateUniqueBVN();

    const state = faker.helpers.arrayElement(NIGERIAN_STATES);
    const lga = faker.helpers.arrayElement(NIGERIAN_LGAS[state as keyof typeof NIGERIAN_LGAS] || ['Central']);

    try {
      const firebaseUid = faker.string.uuid();

      const user = await prisma.user.create({
        data: {
          firebaseUid,
          serialNo: `USER-${faker.string.alphanumeric(8).toUpperCase()}`,
          email,
          firstName,
          middleName,
          surName,
          role,
          phoneNumber,
          nin,
          bvn,
          gender: faker.helpers.arrayElement(['Male', 'Female']),
          state,
          lga,
          isVerified: faker.datatype.boolean(0.8),
          isProfileComplete: faker.datatype.boolean(0.7),
          profilePicUrl: faker.image.avatar(),
          dateOfBirth: faker.date.birthdate({ min: 18, max: 70, mode: 'age' }),
          address: faker.location.streetAddress(),
          creditScore: faker.number.int({ min: 300, max: 850 }),
          rating: faker.number.float({ min: 1, max: 5, fractionDigits: 1 }),
        },
      });

      let passwordToStore: string | null = null;
      let hashedPassword: string;

      if (testAccounts.length < TEST_LOGIN_COUNT) {
        passwordToStore = faker.internet.password({ length: 12 });
        hashedPassword = await bcrypt.hash(passwordToStore, 10);
      } else {
        hashedPassword = '$2b$10$K7L1OJ45/4Y2nIvhRVpCe.FSmhDdWoXehVzJptJ/op0lSsvq.9.fG';
      }

      await prisma.auth.create({
        data: {
          userId: user.id,
          password: hashedPassword,
        },
      });

      if (passwordToStore) {
        testAccounts.push({
          userId: user.id,
          firebaseUid,
          email,
          password: passwordToStore,
          role,
        });
      }

      users.push(user);
      if (i % 100 === 0) {
        console.log(`✅ Created ${i} users...`);
      }
    } catch (error) {
      console.error(`❌ Failed to create user ${i}:`, error);
    }
  }

  return users;
}

async function createFarmerProfiles(farmers: any[]) {
  console.log('🌾 Creating farmer profiles...');

  for (const farmer of farmers) {
    try {
      const farmingSpecialization = faker.helpers.arrayElement(['CROPS', 'LIVESTOCK']);
      const cropTypes = faker.helpers.arrayElements([
        'MAIZE', 'CASSAVA', 'YAM', 'RICE', 'BEANS', 'SOYBEANS', 'TOMATO', 'PEPPER'
      ], { min: 1, max: 3 });

      const livestockTypes = farmingSpecialization === 'LIVESTOCK' ?
        faker.helpers.arrayElements(['CHICKENS', 'GOATS', 'CATTLE', 'SHEEP'], { min: 1, max: 2 }) : [];

      await prisma.farmerProfile.create({
        data: {
          userId: farmer.id,
          farmingSpecialization,
          cropTypes,
          livestockTypes,
          farmSize: faker.number.int({ min: 1, max: 100 }),
          farmLocation: faker.location.streetAddress(),
          farmState: farmer.state,
          farmLga: farmer.lga,
          farmVillage: faker.location.city(),
        },
      });
    } catch (error) {
      console.error(`❌ Failed to create farmer profile:`, error);
    }
  }
  console.log(`✅ Created ${farmers.length} farmer profiles`);
}

async function createCustomerProfiles(customers: any[]) {
  console.log('🛒 Creating customer profiles...');

  for (const customer of customers) {
    try {
      await prisma.customerProfile.create({
        data: {
          userId: customer.id,
        },
      });
    } catch (error) {
      console.error(`❌ Failed to create customer profile:`, error);
    }
  }
  console.log(`✅ Created ${customers.length} customer profiles`);
}

async function createOtherProfiles(users: any[]) {
  console.log('🏢 Creating other profiles...');

  for (const user of users) {
    try {
      switch (user.role) {
        case 'SUPPLIER':
          await prisma.supplierProfile.create({
            data: {
              userId: user.id,
              companyName: faker.company.name(),
              contactPerson: `${user.firstName} ${user.surName}`,
              phoneNumber: user.phoneNumber,
              address: user.address,
              supplyCategories: faker.helpers.arrayElements([
                'SEEDS', 'FERTILIZERS', 'EQUIPMENT', 'CHEMICALS', 'FARM_TOOLS'
              ], { min: 1, max: 3 }),
            },
          });
          break;

        case 'DELIVERY_PARTNER':
          await prisma.deliveryPartnerProfile.create({
            data: {
              userId: user.id,
              companyName: faker.company.name(),
              contactPerson: `${user.firstName} ${user.surName}`,
              phoneNumber: user.phoneNumber,
              baseAddress: user.address,
              serviceAreaText: faker.location.state(),
              vehicleTypes: faker.helpers.arrayElements(['BIKE', 'VAN', 'TRUCK', 'CAR'], { min: 1, max: 2 }),
            },
          });
          break;

        case 'LABOR_WORKER':
          await prisma.laborWorkerProfile.create({
            data: {
              userId: user.id,
              skills: faker.helpers.arrayElements([
                'PLOWING', 'PLANTING', 'WEEDING', 'HARVESTING', 'IRRIGATING',
                'FEEDING_LIVESTOCK', 'MILKING', 'HERDING'
              ], { min: 2, max: 5 }),
              availability: faker.helpers.arrayElement(['Full-time', 'Part-time', 'Seasonal']),
              contactNumber: user.phoneNumber,
              bio: faker.person.bio(),
            },
          });
          break;

        case 'INVESTOR':
          await prisma.investorProfile.create({
            data: {
              userId: user.id,
              investmentInterests: faker.helpers.arrayElements(['CROPS', 'LIVESTOCK', 'EQUIPMENT'], { min: 1, max: 3 }),
              bio: faker.person.bio(),
            },
          });
          break;

        case 'BUSINESS':
          await prisma.businessProfile.create({
            data: {
              userId: user.id,
              businessName: faker.company.name(),
              businessType: faker.company.buzzNoun(),
              yearsOfOperation: faker.number.int({ min: 1, max: 20 }),
              contactPerson: `${user.firstName} ${user.surName}`,
              phoneNumber: user.phoneNumber,
              address: user.address,
            },
          });
          break;
      }
    } catch (error) {
      console.error(`❌ Failed to create profile for ${user.role}:`, error);
    }
  }
  console.log('✅ Created all other profiles');
}

async function createWallets(users: any[]) {
  console.log('💳 Creating wallets...');

  for (const user of users) {
    try {
      await prisma.wallet.create({
        data: {
          userId: user.id,
          type: 'USER',
          Balance: user.role === 'FARMER' ?
            faker.number.float({ min: 0, max: 50000 }) :
            faker.number.float({ min: 0, max: 200000 }),
        },
      });
    } catch (error) {
      console.error(`❌ Failed to create wallet:`, error);
    }
  }
  console.log(`✅ Created ${users.length} wallets`);
}

async function createProducts(users: any[]) {
  console.log('📦 Creating products...');

  const possibleSellers = users.filter(
    user => user.role === 'FARMER' || user.role === 'SUPPLIER'
  );

  if (!possibleSellers.length) {
    console.warn('⚠️ No farmers or suppliers found - skipping product seeding');
    return;
  }

  for (let i = 0; i < SEED_CONFIG.TOTAL_PRODUCTS; i++) {
    const seller = faker.helpers.arrayElement(possibleSellers);

    const category = seller.role === 'FARMER'
      ? faker.helpers.arrayElement(['GRAINS', 'FRUITS', 'VEGETABLES', 'LIVESTOCK'])
      : faker.helpers.arrayElement(['SEEDS', 'FERTILIZERS', 'EQUIPMENT', 'FARM_TOOLS', 'CHEMICALS']);

    try {
      await prisma.product.create({
        data: {
          name: faker.commerce.productName(),
          active: faker.datatype.boolean(0.8),
          description: faker.commerce.productDescription(),
          category,
          price: parseFloat(faker.commerce.price({ min: 500, max: 50000 })),
          availability: faker.helpers.arrayElement(['In Stock', 'Limited', 'Out of Stock']),
          expiresIn: faker.date.future(),
          sellerRating: faker.number.int({ min: 1, max: 5 }),
          productLocation: faker.location.city(),
          quantity: faker.number.int({ min: 1, max: 1000 }),
          unit: faker.helpers.arrayElement(['kg', 'g', 'tons', 'bags', 'units']),
          sellerId: seller.id,
        },
      });
    } catch (error) {
      console.error(`❌ Failed to create product:`, error);
    }
  }
  console.log(`✅ Created ${SEED_CONFIG.TOTAL_PRODUCTS} products`);
}

async function createLoanRequests(farmers: any[]) {
  console.log('💰 Creating loan requests...');
  const loanRequests: any[] = [];

  for (let i = 0; i < SEED_CONFIG.TOTAL_LOAN_REQUESTS; i++) {
    const farmer = faker.helpers.arrayElement(farmers);
    const loanPurpose = faker.helpers.arrayElement([
      'CROP_FARMING', 'LIVESTOCK', 'EQUIPMENT', 'SEEDS', 'FERTILIZERS'
    ]);

    try {
      const requestedAmount = faker.number.float({ min: 100000, max: 300000 });
      const approvedAmount = faker.datatype.boolean(0.6) ? requestedAmount * faker.number.float({ min: 0.8, max: 1.0 }) : null;
      const status = approvedAmount ?
        faker.helpers.arrayElement([LoanStatus.APPROVED, LoanStatus.DISBURSED, LoanStatus.IN_PROGRESS]) :
        faker.helpers.arrayElement([LoanStatus.PENDING, LoanStatus.REJECTED]);

      const loanRequest = await prisma.loanRequest.create({
        data: {
          farmerId: farmer.id,
          serialNo: `LOAN-${faker.string.alphanumeric(8).toUpperCase()}`,
          loanPurpose,
          locationState: farmer.state,
          locationLGA: farmer.lga,
          farmName: `${farmer.firstName}'s Farm`,
          farmSize: faker.number.float({ min: 1, max: 50 }),
          ownershipStatus: faker.helpers.arrayElement(['OWNED', 'RENTED', 'LEASED']),
          estimatedCost: faker.number.float({ min: 50000, max: 500000 }),
          requestedAmount,
          approvedAmount,
          reason: faker.lorem.paragraph(),
          status,
          cropType: faker.helpers.arrayElement(['MAIZE', 'CASSAVA', 'RICE', 'BEANS']),
          estimatedYield: faker.number.float({ min: 1000, max: 10000 }),
          durationMonths: faker.number.int({ min: 6, max: 24 }),
          insuranceFee: faker.number.float({ min: 5000, max: 25000 }),
          commission: faker.number.float({ min: 5000, max: 15000 }),
          approvedDate: approvedAmount ? faker.date.past() : null,
          disbursedDate: status === LoanStatus.DISBURSED ? faker.date.past() : null,
        },
      });

      // Create guarantor for some loan requests
      if (faker.datatype.boolean(0.7)) {
        await prisma.guarantor.create({
          data: {
            firstName: faker.person.firstName(),
            surName: faker.person.lastName(),
            middleName: faker.person.middleName(),
            phoneNumber: generateUniquePhoneNumber(),
            placeOfWork: faker.company.name(),
            address: faker.location.streetAddress(),
            loanRequest: {
              connect: { id: loanRequest.id }
            }
          },
        });
      }

      loanRequests.push(loanRequest);
    } catch (error) {
      console.error(`❌ Failed to create loan request:`, error);
    }
  }

  console.log(`✅ Created ${loanRequests.length} loan requests`);
  return loanRequests;
}

async function createRepaymentSchedules(loanRequests: any[]) {
  console.log('📅 Creating repayment schedules...');
  let schedulesCreated = 0;

  const loansWithSchedules = loanRequests.filter(
    loan => loan.status === LoanStatus.APPROVED || loan.status === LoanStatus.DISBURSED || loan.status === LoanStatus.IN_PROGRESS
  );

  for (const loan of loansWithSchedules) {
    if (!loan.approvedAmount || !loan.durationMonths) continue;

    try {
      const monthlyPayment = loan.approvedAmount / loan.durationMonths;
      const commissionPart = monthlyPayment * 0.1; // 10% commission
      const principalPart = monthlyPayment * 0.9; // 90% principal

      for (let month = 1; month <= loan.durationMonths; month++) {
        const dueDate = new Date(loan.approvedDate || loan.createdAt);
        dueDate.setMonth(dueDate.getMonth() + month);

        const isPaid = faker.datatype.boolean(0.3) && month <= Math.floor(loan.durationMonths * 0.5);

        await prisma.repaymentSchedule.create({
          data: {
            loanRequestId: loan.id,
            dueDate,
            amountDue: monthlyPayment,
            commissionPart,
            principalPart,
            paid: isPaid,
            paidAt: isPaid ? faker.date.past() : null,
          },
        });
        schedulesCreated++;
      }
    } catch (error) {
      console.error(`❌ Failed to create repayment schedule:`, error);
    }
  }

  console.log(`✅ Created ${schedulesCreated} repayment schedules`);
}

async function createProcurementRequests(loanRequests: any[], farmers: any[]) {
  console.log('🛒 Creating procurement requests...');
  let procurementsCreated = 0;

  // Create procurements for approved/disbursed loans
  const eligibleLoans = loanRequests.filter(
    loan => loan.status === LoanStatus.APPROVED || loan.status === LoanStatus.DISBURSED
  );

  for (let i = 0; i < Math.min(eligibleLoans.length, 500); i++) {
    const loan = eligibleLoans[i];
    const farmer = farmers.find(f => f.id === loan.farmerId);
    if (!farmer) continue;

    try {
      const procurementStatus = faker.helpers.arrayElement([
        ProcurementStatus.PENDING,
        ProcurementStatus.APPROVED,
        ProcurementStatus.PROCUREMENT_IN_PROGRESS,
        ProcurementStatus.DELIVERED,
        ProcurementStatus.COMPLETED
      ]);

      const totalAmount = faker.number.float({ min: 50000, max: 200000 });

      const procurementRequest = await prisma.procurementRequest.create({
        data: {
          farmerId: farmer.id,
          loanRequestId: loan.id,
          totalAmount,
          status: procurementStatus,
        },
      });

      // Create multiple procurement items (3-8 items per request)
      const itemCount = faker.number.int({ min: 3, max: 8 });
      const suppliers = await prisma.user.findMany({
        where: { role: UserRole.SUPPLIER },
        take: 10,
      });

      for (let j = 0; j < itemCount; j++) {
        const supplier = suppliers.length > 0 ? faker.helpers.arrayElement(suppliers) : null;

        await prisma.procurementItem.create({
          data: {
            procurementRequestId: procurementRequest.id,
            productName: faker.commerce.productName(),
            quantity: faker.number.int({ min: 10, max: 100 }),
            estimatedPrice: totalAmount / itemCount + faker.number.float({ min: -5000, max: 5000 }),
            supplierId: supplier?.id,
          },
        });
      }

      procurementsCreated++;
    } catch (error) {
      console.error(`❌ Failed to create procurement request:`, error);
    }
  }

  console.log(`✅ Created ${procurementsCreated} procurement requests with items`);
}

async function createOrdersAndTransactions(users: any[]) {
  console.log('🛍️ Creating orders and transactions...');

  const customers = users.filter(user => user.role === 'CUSTOMER');
  const deliveryPartners = users.filter(user => user.role === 'DELIVERY_PARTNER');

  const products = await prisma.product.findMany({
    include: { seller: true },
  });

  if (!customers.length || !products.length) {
    console.warn('⚠️ Not enough customers or products to create orders');
    return;
  }

  let ordersCreated = 0;

  for (let i = 0; i < SEED_CONFIG.TOTAL_ORDERS; i++) {
    const buyer = faker.helpers.arrayElement(customers);
    const product = faker.helpers.arrayElement(products);
    const deliveryPerson = deliveryPartners.length
      ? faker.helpers.arrayElement(deliveryPartners)
      : null;

    const quantity = faker.number.int({ min: 1, max: 10 });
    const goodsAmount = product.price * quantity;
    const deliveryFee = faker.number.float({ min: 500, max: 5000 });
    const status = faker.helpers.arrayElement([
      OrderStatus.PROCESSING,
      OrderStatus.ACCEPTED,
      OrderStatus.DELIVERED,
      OrderStatus.CANCELLED,
    ]);

    try {
      const order = await prisma.order.create({
        data: {
          orderNumber: `ORD-${faker.string.alphanumeric(10).toUpperCase()}`,
          buyerId: buyer.id,
          sellerId: product.sellerId,
          deliveryPersonId: deliveryPerson ? deliveryPerson.id : null,
          goodsAmount,
          deliveryFee,
          commissionPercent: faker.number.float({ min: 1, max: 5 }),
          status,
          paymentStatus: PaymentStatus.Paid,
          shippingAddress: buyer.address,
          sellerContact: product.seller?.phoneNumber ?? null,
          buyerContact: buyer.phoneNumber,
          orderItems: {
            create: {
              productId: product.id,
              quantity,
              price: product.price,
            },
          },
        },
      });

      const totalAmount = goodsAmount + deliveryFee;

      // Create transaction for order
      await prisma.transaction.create({
        data: {
          type: TransactionType.PRODUCT_PAYMENT,
          status: TransactionStatus.COMPLETED,
          amount: totalAmount,
          description: `Payment for order ${order.orderNumber}`,
          userId: buyer.id,
          orderId: order.id,
          reference: generateTransactionReference(),
          balanceAfter: faker.number.float({ min: 0, max: 100000 }),
        },
      });

      ordersCreated++;
    } catch (error) {
      console.error(`❌ Failed to create order:`, error);
    }
  }

  console.log(`✅ Created ${ordersCreated} orders with transactions`);
}

async function createInvestments(investors: any[]) {
  console.log('📈 Creating investments...');

  for (const investor of investors) {
    try {
      await prisma.investment.create({
        data: {
          investorId: investor.id,
          amount: faker.number.float({ min: 50000, max: 500000 }),
          type: faker.helpers.arrayElement(['GENERAL_POOL', 'DIRECT_LOAN']),
        },
      });
    } catch (error) {
      console.error(`❌ Failed to create investment:`, error);
    }
  }
  console.log(`✅ Created ${investors.length} investments`);
}

async function createTransactionHistories() {
  console.log('📊 Creating transaction histories...');

  const transactions = await prisma.transaction.findMany({
    take: 1000,
  });

  let historiesCreated = 0;

  for (const transaction of transactions) {
    if (transaction.status === TransactionStatus.COMPLETED) {
      try {
        // Create history entry showing status change
        await prisma.transactionHistory.create({
          data: {
            transactionId: transaction.id,
            previousStatus: TransactionStatus.PENDING,
            newStatus: TransactionStatus.COMPLETED,
          },
        });
        historiesCreated++;
      } catch (error) {
        console.error(`❌ Failed to create transaction history:`, error);
      }
    }
  }

  console.log(`✅ Created ${historiesCreated} transaction histories`);
}

async function createUserNotifications(users: any[]) {
  console.log('🔔 Creating user notifications...');

  let notificationsCreated = 0;

  for (let i = 0; i < 500; i++) {
    const user = faker.helpers.arrayElement(users);
    const notificationType = faker.helpers.arrayElement([
      NotificationType.TRANSACTION,
      NotificationType.ORDER_UPDATE,
      NotificationType.LOAN_STATUS,
      NotificationType.INCOMING_TRANSFER,
    ]);

    try {
      const notification = await prisma.notification.create({
        data: {
          userId: user.id,
          title: faker.lorem.sentence(),
          message: faker.lorem.paragraph(),
          type: notificationType,
          referenceId: faker.string.uuid(),
          isRead: faker.datatype.boolean(0.4),
        },
      });

      // Create user notification link
      await prisma.userNotification.create({
        data: {
          userId: user.id,
          notificationId: notification.id,
          isRead: notification.isRead,
        },
      });

      notificationsCreated++;
    } catch (error) {
      console.error(`❌ Failed to create notification:`, error);
    }
  }

  console.log(`✅ Created ${notificationsCreated} user notifications`);
}

async function createAdminNotifications() {
  console.log('📢 Creating admin notifications...');

  let adminNotificationsCreated = 0;

  for (let i = 0; i < 100; i++) {
    try {
      await prisma.admingNotification.create({
        data: {
          title: faker.lorem.sentence(),
          message: faker.lorem.paragraph(),
          isRead: faker.datatype.boolean(0.3),
        },
      });
      adminNotificationsCreated++;
    } catch (error) {
      console.error(`❌ Failed to create admin notification:`, error);
    }
  }

  console.log(`✅ Created ${adminNotificationsCreated} admin notifications`);
}

async function createAuditLogs(users: any[]) {
  console.log('📝 Creating audit logs...');

  const adminUsers = users.filter(user =>
    user.role === UserRole.ADMIN ||
    user.role === UserRole.ADMIN_LEVEL_1 ||
    user.role === UserRole.ADMIN_LEVEL_2 ||
    user.role === UserRole.ADMIN_LEVEL_3
  );

  if (adminUsers.length === 0) {
    console.warn('⚠️ No admin users found - skipping audit logs');
    return;
  }

  let auditLogsCreated = 0;

  const actions = [
    'CREATE_USER',
    'UPDATE_USER',
    'APPROVE_LOAN',
    'REJECT_LOAN',
    'DISBURSE_LOAN',
    'CREATE_ACCOUNT',
    'UPDATE_ACCOUNT',
    'APPROVE_PROCUREMENT',
    'REJECT_PROCUREMENT',
  ];

  for (let i = 0; i < 200; i++) {
    const admin = faker.helpers.arrayElement(adminUsers);
    const action = faker.helpers.arrayElement(actions);

    try {
      await prisma.auditLog.create({
        data: {
          userId: admin.id,
          role: admin.role,
          action,
          details: faker.lorem.sentence(),
        },
      });
      auditLogsCreated++;
    } catch (error) {
      console.error(`❌ Failed to create audit log:`, error);
    }
  }

  console.log(`✅ Created ${auditLogsCreated} audit logs`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
