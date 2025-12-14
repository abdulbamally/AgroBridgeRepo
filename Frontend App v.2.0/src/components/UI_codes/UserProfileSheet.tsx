import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";

// Updated interface to match FullUserData from SearchTable
interface UserDetail {
  id: string;
  serialNumber: string;
  accountType: 'individual' | 'farmer' | 'business' | 'supplier' | 'delivery';
  email: string;
  firstName: string;
  middleName: string;
  surname: string;
  role: string;
  phoneNumber: string;
  bvn: string;
  gender: 'male' | 'female' | 'other';
  state: string;
  localGovernment: string;
  accountVerified: boolean;
  accountComplete: boolean;
  profileComplete: boolean;
  createdAt: string;
  lastUpdated: string;
  profilePicture: string;
  dateOfBirth: string;
  address: string;
  accountStatus: 'active' | 'suspended' | 'blocked';
  activeLoan: boolean;
  loanHistory: number;
  loansCollected: number;
  paymentStatus: 'current' | 'overdue' | 'defaulted';
  creditScore: number;
  productsInMarket: number;
  productsSold: number;
  approximateRevenue: number;
  farmerRating: number;
  walletId: string;
  withdrawableBalance: number;
  unwithdrawableBalance: number;
  disputes: number;
  procurementFromLoans: boolean;
}

// Define the props for the component
interface UserProfileSheetProps {
  title: string;
  userDetail: UserDetail | null;
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
}

export function UserProfileSheet({ title, userDetail, isOpen, onOpenChange }: UserProfileSheetProps) {
  if (!userDetail) {
    return null; // Don't render anything if there's no user selected
  }

  // Helper functions
  const formatCurrency = (amount: number) => `₦${amount.toLocaleString()}`;
  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return dateString;
    }
  };

  const getStatusBadge = (status: string, type: 'success' | 'warning' | 'danger') => {
    const colors = {
      success: 'bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs',
      warning: 'bg-yellow-100 text-yellow-800 px-2 py-1 rounded-full text-xs',
      danger: 'bg-red-100 text-red-800 px-2 py-1 rounded-full text-xs'
    };
    return <span className={colors[type]}>{status}</span>;
  };

  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent className="overflow-y-auto w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>
            Displaying full details for {userDetail.firstName} {userDetail.surname}.
          </SheetDescription>
        </SheetHeader>
        
        <div className="grid grid-cols-1 gap-6 px-4 py-4">
          {/* Profile Picture */}
          <div className="flex justify-center">
            <img 
              src={userDetail.profilePicture || (userDetail.gender === "female" ? "/assets/images/female-profile-pic.jpg" : "/assets/images/male-profile-pic.jpg")} 
              alt="Profile Picture" 
              className="w-24 h-24 rounded-full object-cover border-4 border-gray-100" 
            />
          </div>

          {/* Basic Information */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg text-gray-900">Basic Information</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>User ID:</Label>
              <p className="text-sm">{userDetail.id}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Serial Number:</Label>
              <p className="text-sm">{userDetail.serialNumber}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>First Name:</Label>
              <p className="text-sm">{userDetail.firstName}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Middle Name:</Label>
              <p className="text-sm">{userDetail.middleName || 'N/A'}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Last Name:</Label>
              <p className="text-sm">{userDetail.surname}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Gender:</Label>
              <p className="text-sm capitalize">{userDetail.gender}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Date of Birth:</Label>
              <p className="text-sm">{new Date(userDetail.dateOfBirth).toLocaleDateString()}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Role:</Label>
              <p className="text-sm">{userDetail.role}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Account Type:</Label>
              <p className="text-sm capitalize">{userDetail.accountType}</p>
            </div>
          </div>

          <Separator />

          {/* Contact Information */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg text-gray-900">Contact Information</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Email:</Label>
              <p className="text-sm break-all">{userDetail.email}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Phone:</Label>
              <p className="text-sm">{userDetail.phoneNumber}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>BVN:</Label>
              <p className="text-sm">{userDetail.bvn}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Address:</Label>
              <p className="text-sm">{userDetail.address}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>State:</Label>
              <p className="text-sm">{userDetail.state}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>LGA:</Label>
              <p className="text-sm">{userDetail.localGovernment}</p>
            </div>
          </div>

          <Separator />

          {/* Account Status */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg text-gray-900">Account Status</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Account Status:</Label>
              {getStatusBadge(
                userDetail.accountStatus, 
                userDetail.accountStatus === 'active' ? 'success' : 
                userDetail.accountStatus === 'suspended' ? 'warning' : 'danger'
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Verified:</Label>
              {getStatusBadge(
                userDetail.accountVerified ? 'Verified' : 'Unverified',
                userDetail.accountVerified ? 'success' : 'warning'
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Account Complete:</Label>
              <p className="text-sm">{userDetail.accountComplete ? 'Yes' : 'No'}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Profile Complete:</Label>
              <p className="text-sm">{userDetail.profileComplete ? 'Yes' : 'No'}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Created:</Label>
              <p className="text-sm">{formatDate(userDetail.createdAt)}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Last Updated:</Label>
              <p className="text-sm">{formatDate(userDetail.lastUpdated)}</p>
            </div>
          </div>

          <Separator />

          {/* Loan Information */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg text-gray-900">Loan Information</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Active Loan:</Label>
              {getStatusBadge(
                userDetail.activeLoan ? 'Yes' : 'No',
                userDetail.activeLoan ? 'warning' : 'success'
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Loan History:</Label>
              <p className="text-sm">{userDetail.loanHistory} loans</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Loans Collected:</Label>
              <p className="text-sm">{userDetail.loansCollected}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Payment Status:</Label>
              {getStatusBadge(
                userDetail.paymentStatus,
                userDetail.paymentStatus === 'current' ? 'success' :
                userDetail.paymentStatus === 'overdue' ? 'warning' : 'danger'
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Credit Score:</Label>
              <p className="text-sm font-semibold">{userDetail.creditScore}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Procurement from Loans:</Label>
              <p className="text-sm">{userDetail.procurementFromLoans ? 'Yes' : 'No'}</p>
            </div>
          </div>

          <Separator />

          {/* Wallet Information */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg text-gray-900">Wallet Information</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Wallet ID:</Label>
              <p className="text-sm">{userDetail.walletId}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Withdrawable Balance:</Label>
              <p className="text-sm font-semibold text-green-600">{formatCurrency(userDetail.withdrawableBalance)}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Unwithdrawable Balance:</Label>
              <p className="text-sm font-semibold text-orange-600">{formatCurrency(userDetail.unwithdrawableBalance)}</p>
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Total Balance:</Label>
              <p className="text-sm font-bold text-blue-600">
                {formatCurrency(userDetail.withdrawableBalance + userDetail.unwithdrawableBalance)}
              </p>
            </div>
          </div>

          {/* Farmer Specific Information - Only show for farmers */}
          {userDetail.accountType === 'farmer' && (
            <>
              <Separator />
              <div className="space-y-3">
                <h3 className="font-semibold text-lg text-gray-900">Farmer Statistics</h3>
                
                <div className="grid grid-cols-2 gap-3">
                  <Label>Products in Market:</Label>
                  <p className="text-sm">{userDetail.productsInMarket}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <Label>Products Sold:</Label>
                  <p className="text-sm">{userDetail.productsSold}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <Label>Approximate Revenue:</Label>
                  <p className="text-sm font-semibold text-green-600">{formatCurrency(userDetail.approximateRevenue)}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <Label>Farmer Rating:</Label>
                  <p className="text-sm">
                    <span className="text-yellow-500">★</span> {userDetail.farmerRating}/5.0
                  </p>
                </div>
              </div>
            </>
          )}

          <Separator />

          {/* Disputes */}
          <div className="space-y-3">
            <h3 className="font-semibold text-lg text-gray-900">Disputes & Issues</h3>
            
            <div className="grid grid-cols-2 gap-3">
              <Label>Total Disputes:</Label>
              {userDetail.disputes > 0 ? 
                getStatusBadge(`${userDetail.disputes} Active`, 'warning') :
                getStatusBadge('No Issues', 'success')
              }
            </div>
          </div>
        </div>

        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}