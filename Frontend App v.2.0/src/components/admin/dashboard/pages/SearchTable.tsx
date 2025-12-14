import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import React from 'react'
import { UserProfileSheet } from '@/components/UI_codes/UserProfileSheet'
import { apiService } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

interface User {
  serialNo: string
  firstName: string
  surName: string
  email: string
  phoneNumber: string
  state: string
  lga: string
  accountStatus: string
  role: string
  gender: string
}

// Full user shape used by the profile sheet
interface FullUserData {
  id: string
  serialNumber: string
  accountType: 'individual' | 'farmer' | 'business' | 'supplier' | 'delivery'
  email: string
  firstName: string
  middleName: string
  surname: string
  role: string
  phoneNumber: string
  bvn: string
  gender: 'male' | 'female' | 'other'
  state: string
  localGovernment: string
  accountVerified: boolean
  accountComplete: boolean
  profileComplete: boolean
  createdAt: string
  lastUpdated: string
  profilePicture: string
  dateOfBirth: string
  address: string
  accountStatus: 'active' | 'suspended' | 'blocked'
  activeLoan: boolean
  loanHistory: number
  loansCollected: number
  paymentStatus: 'current' | 'overdue' | 'defaulted'
  creditScore: number
  productsInMarket: number
  productsSold: number
  approximateRevenue: number
  farmerRating: number
  walletId: string
  withdrawableBalance: number
  unwithdrawableBalance: number
  disputes: number
  procurementFromLoans: boolean
}

interface UserSearchProps {
  userData: User[]
  // Optional callback to let parent handle row selection; receives FullUserData
  onSelectUser?: (user: FullUserData) => void
}
// (mockUsers removed) Real data comes from the `userData` prop passed by parent component.

function SearchTable({ userData, onSelectUser }: UserSearchProps) {
  const {token} = useAuth()
  // State for the list of users. Keep it in local state so the table can manage UI-level changes
  // while still being controlled by the `userData` prop.
  const [users, setUsers] = React.useState<User[]>(userData);
  // State for the selected user to pass to the sheet when no parent handler is provided
  const [selectedUser, setSelectedUser] = React.useState<User | null>(null);
  // State to control the visibility of the sheet
  const [isSheetOpen, setIsSheetOpen] = React.useState(false);
  // Full user detail fetched from API (used by the sheet)
  const [userDetail, setUserDetail] = React.useState<FullUserData | null>(null);
  // Loading state for fetching full user details
  const [detailLoading, setDetailLoading] = React.useState(false);

  // Keep users in-sync when parent `userData` changes
  React.useEffect(() => {
    setUsers(userData ?? []);
  }, [userData]);

  // Handle row click: fetch full user details, show overlay while loading, then
  // either call parent `onSelectUser` with full data or open local sheet with full data.
  const handleRowClick = async (user: User) => {
    const idToFetch = user.serialNo || user.email;
    if (!idToFetch) return;

    try {
      setDetailLoading(true);
      setUserDetail(null);
      // fetch full user data (admin-level endpoint)
      const full = await apiService.adminGetUserData(idToFetch, token!);

      // Normalize/map the returned `full` object into the sheet-friendly shape
      const roleRaw = (full?.role || user.role || 'individual').toString().toLowerCase();
      const allowedRoles: FullUserData['accountType'][] = ['individual', 'farmer', 'business', 'supplier', 'delivery'];
      const accountType = (allowedRoles.find(r => roleRaw.includes(r)) ?? 'individual') as FullUserData['accountType'];
      const genderRaw = (full?.gender || user.gender || 'male').toString().toLowerCase();
      const gender = genderRaw === 'female' ? 'female' : genderRaw === 'other' ? 'other' : 'male';

      const sheetDetail: FullUserData = {
        id: full?.id ?? full?.userId ?? idToFetch,
        serialNumber: full?.serialNumber ?? full?.serialNo ?? user.serialNo,
        accountType,
        email: full?.email ?? user.email ?? '',
        firstName: full?.firstName ?? full?.givenName ?? user.firstName ?? '',
        middleName: full?.middleName ?? full?.middle ?? '',
        surname: full?.surname ?? full?.lastName ?? user.surName ?? '',
        role: full?.role ?? user.role ?? '',
        phoneNumber: full?.phoneNumber ?? full?.phone ?? user.phoneNumber ?? '',
        bvn: full?.bvn ?? '',
        gender,
        state: full?.state ?? user.state ?? '',
        localGovernment: full?.localGovernment ?? full?.lga ?? user.lga ?? '',
        accountVerified: !!full?.accountVerified,
        accountComplete: !!full?.accountComplete,
        profileComplete: !!full?.profileComplete,
        createdAt: full?.createdAt ?? new Date().toISOString(),
        lastUpdated: full?.updatedAt ?? full?.lastUpdated ?? new Date().toISOString(),
        profilePicture: full?.profilePicture ?? full?.profilePicUrl ?? '',
        dateOfBirth: full?.dateOfBirth ?? new Date().toISOString(),
        address: full?.address ?? full?.location ?? '',
        accountStatus: (full?.accountStatus === 'active' || user.accountStatus === 'Active') ? 'active' : 'suspended',
        activeLoan: !!full?.activeLoan,
        loanHistory: full?.loanHistory ?? 0,
        loansCollected: full?.loansCollected ?? 0,
        paymentStatus: full?.paymentStatus ?? 'current',
        creditScore: typeof full?.creditScore === 'number' ? full.creditScore : (full?.score ?? 0),
        productsInMarket: full?.productsInMarket ?? 0,
        productsSold: full?.productsSold ?? 0,
        approximateRevenue: full?.approximateRevenue ?? 0,
        farmerRating: full?.farmerRating ?? 0,
        walletId: full?.walletId ?? '',
        withdrawableBalance: full?.withdrawableBalance ?? 0,
        unwithdrawableBalance: full?.unwithdrawableBalance ?? 0,
        disputes: full?.disputes ?? 0,
        procurementFromLoans: !!full?.procurementFromLoans,
      };

      // if parent wants to handle the selection, call it with the mapped FullUserData
      if (onSelectUser) {
        try { onSelectUser(sheetDetail); } catch (e) { console.warn('onSelectUser handler failed', e); }
        return;
      }

      // otherwise open local sheet with the mapped details
      setSelectedUser(user);
      setUserDetail(sheetDetail);
      setIsSheetOpen(true);
    } catch (err) {
      console.error('Failed to fetch user details', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleSheetOpenChange = (open: boolean) => {
    setIsSheetOpen(open);
    if (!open) setSelectedUser(null);
  };
  return (
    <div className="relative">
      <Table>
        <TableCaption>A list of Users.</TableCaption>
        <TableHeader className='' >
          <TableRow className='text-neutral-50'>
            <TableHead className="w-[100px]">ID</TableHead>
            <TableHead>First Name</TableHead>
            <TableHead>Last Name</TableHead>
            <TableHead className="text-right">Email</TableHead>
            <TableHead className="text-right">Phone Number</TableHead>
            <TableHead className="text-right">State</TableHead>
            <TableHead className="text-right">Account Status</TableHead>
            <TableHead className="text-right">Account Type</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {users.map((user) => (
            <TableRow 
              key={user.serialNo} 
              onClick={() => handleRowClick(user)}
              className="cursor-pointer hover:bg-gray-100"
            >
              <TableCell className="font-medium">{user.serialNo}</TableCell>
              <TableCell>{user.firstName}</TableCell>
              <TableCell>{user.surName}</TableCell>
              <TableCell className="text-right">{user.email}</TableCell>
              <TableCell className="text-right">{user.phoneNumber}</TableCell>
              <TableCell className="text-right">{user.state}</TableCell>
              <TableCell className="text-right">{user.accountStatus}</TableCell>
              <TableCell className="text-right">{user.role}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      
      {/* User Profile Sheet */}
      {selectedUser && (
        <UserProfileSheet
          title={`${selectedUser.firstName} ${selectedUser.surName}`}
          userDetail={userDetail}
          isOpen={isSheetOpen}
          onOpenChange={handleSheetOpenChange}
        />
      )}

      {/* Overlay while loading user detail */}
      {detailLoading && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white" />
        </div>
      )}
    </div>
  )
}

export default SearchTable