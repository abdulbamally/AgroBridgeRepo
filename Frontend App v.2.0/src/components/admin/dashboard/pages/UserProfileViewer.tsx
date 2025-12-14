// import React, { useState } from 'react'
import { Search, User, Edit, Ban, Pause, AlertTriangle, Wallet, ShoppingCart, Star, Calendar, MapPin, Phone, Mail, CreditCard, Save, X } from 'lucide-react'
import { useState } from 'react'

// Types
interface User {
  id: string
  serialNumber: string
  accountType: 'farmer' | 'business' | 'supplier' | 'delivery' | 'individual'
  email: string
  firstName: string
  middleName?: string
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
  profilePicture?: string
  dateOfBirth: string
  address: string
  accountStatus: 'active' | 'suspended' | 'blocked'

  // Loan Details
  activeLoan: boolean
  loanHistory: number
  loansCollected: number
  paymentStatus: 'current' | 'overdue' | 'defaulted'
  creditScore: number

  // Farmer Specific
  productsInMarket?: number
  productsSold?: number
  approximateRevenue?: number
  farmerRating?: number

  // Wallet
  walletId: string
  withdrawableBalance: number
  unwithdrawableBalance: number

  // Disputes
  disputes: number

  // Procurement
  procurementFromLoans: boolean
}

// Editable user fields interface
interface EditableUserFields {
  firstName: string
  middleName?: string
  surname: string
  email: string
  phoneNumber: string
  gender: 'male' | 'female' | 'other'
  dateOfBirth: string
  state: string
  localGovernment: string
  address: string
  role: string
  accountType: 'farmer' | 'business' | 'supplier' | 'delivery' | 'individual'
  accountStatus: 'active' | 'suspended' | 'blocked'
  accountVerified: boolean
}

// Mock data for demonstration
const mockUser: User = {
  id: "USR-2024-001",
  serialNumber: "SN-789456123",
  accountType: "farmer",
  email: "john.doe@example.com",
  firstName: "John",
  middleName: "Michael",
  surname: "Doe",
  role: "Premium Farmer",
  phoneNumber: "+234-801-234-5678",
  bvn: "22123456789",
  gender: "male",
  state: "Lagos",
  localGovernment: "Ikeja",
  accountVerified: true,
  accountComplete: true,
  profileComplete: false,
  createdAt: "2024-01-15T10:30:00Z",
  lastUpdated: "2024-12-20T14:22:00Z",
  profilePicture: "/placeholder.svg?height=120&width=120",
  dateOfBirth: "1985-06-15",
  address: "123 Farm Road, Ikeja, Lagos State",
  accountStatus: "active",
  activeLoan: true,
  loanHistory: 3,
  loansCollected: 2,
  paymentStatus: "current",
  creditScore: 750,
  productsInMarket: 15,
  productsSold: 45,
  approximateRevenue: 2500000,
  farmerRating: 4.7,
  walletId: "WAL-2024-001",
  withdrawableBalance: 150000,
  unwithdrawableBalance: 25000,
  disputes: 1,
  procurementFromLoans: true
}

// Status Badge Component
const StatusBadge: React.FC<{ status: string; type: 'success' | 'warning' | 'danger' | 'info' }> = ({ status, type }) => {
  const colors = {
    success: 'bg-green-100 text-green-800 border-green-200',
    warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    danger: 'bg-red-100 text-red-800 border-red-200',
    info: 'bg-blue-100 text-blue-800 border-blue-200'
  }

  return (
    <span className={`px-2 py-1 rounded-full text-xs font-medium border ${colors[type]}`}>
      {status}
    </span>
  )
}

// Info Card Component
const InfoCard: React.FC<{ title: string; children: React.ReactNode; icon?: React.ReactNode }> = ({ title, children, icon }) => (
  <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
    <div className="flex items-center gap-2 mb-4">
      {icon}
      <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
    </div>
    {children}
  </div>
)

// Info Row Component
const InfoRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex justify-between items-center py-2 border-b border-gray-100 last:border-b-0">
    <span className="text-sm font-medium text-gray-600">{label}</span>
    <span className="text-sm text-gray-900">{value}</span>
  </div>
)

// Form Input Component
const FormInput: React.FC<{
  label: string
  name: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void
  type?: string
  required?: boolean
}> = ({ label, name, value, onChange, type = "text", required = false }) => (
  <div className="mb-4">
    <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <input
      type={type}
      id={name}
      name={name}
      value={value}
      onChange={onChange}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      required={required}
    />
  </div>
)

// Form Select Component
const FormSelect: React.FC<{
  label: string
  name: string
  value: string
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void
  options: { value: string; label: string }[]
  required?: boolean
}> = ({ label, name, value, onChange, options, required = false }) => (
  <div className="mb-4">
    <label htmlFor={name} className="block text-sm font-medium text-gray-700 mb-1">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    <select
      id={name}
      name={name}
      value={value}
      onChange={onChange}
      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
      required={required}
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  </div>
)

// Profile Editor Component
const ProfileEditor: React.FC<{
  user: User
  onCancel: () => void
  onUpdate: (payload: EditableUserFields) => void
}> = ({ user, onCancel, onUpdate }) => {
  const [formData, setFormData] = useState<EditableUserFields>({
    firstName: user.firstName,
    middleName: user.middleName || '',
    surname: user.surname,
    email: user.email,
    phoneNumber: user.phoneNumber,
    gender: user.gender,
    dateOfBirth: user.dateOfBirth,
    state: user.state,
    localGovernment: user.localGovernment,
    address: user.address,
    role: user.role,
    accountType: user.accountType,
    accountStatus: user.accountStatus,
    accountVerified: user.accountVerified
  })

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target
    setFormData((prev: any) => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }))
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onUpdate(formData)
  }

  const accountTypeOptions = [
    { value: 'farmer', label: 'Farmer' },
    { value: 'business', label: 'Business' },
    { value: 'supplier', label: 'Supplier' },
    { value: 'delivery', label: 'Delivery' },
    { value: 'individual', label: 'Individual' }
  ]

  const genderOptions = [
    { value: 'male', label: 'Male' },
    { value: 'female', label: 'Female' },
    { value: 'other', label: 'Other' }
  ]

  const accountStatusOptions = [
    { value: 'active', label: 'Active' },
    { value: 'suspended', label: 'Suspended' },
    { value: 'blocked', label: 'Blocked' }
  ]

  return (
    <InfoCard title="Edit Profile" icon={<Edit size={20} className="text-blue-600" />}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormInput
            label="First Name"
            name="firstName"
            value={formData.firstName}
            onChange={handleInputChange}
            required
          />
          <FormInput
            label="Middle Name"
            name="middleName"
            value={formData.middleName || ''}
            onChange={handleInputChange}
          />
        </div>

        <FormInput
          label="Surname"
          name="surname"
          value={formData.surname}
          onChange={handleInputChange}
          required
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormInput
            label="Email"
            name="email"
            type="email"
            value={formData.email}
            onChange={handleInputChange}
            required
          />
          <FormInput
            label="Phone Number"
            name="phoneNumber"
            value={formData.phoneNumber}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormSelect
            label="Gender"
            name="gender"
            value={formData.gender}
            onChange={handleInputChange}
            options={genderOptions}
            required
          />
          <FormInput
            label="Date of Birth"
            name="dateOfBirth"
            type="date"
            value={formData.dateOfBirth}
            onChange={handleInputChange}
            required
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormInput
            label="State"
            name="state"
            value={formData.state}
            onChange={handleInputChange}
            required
          />
          <FormInput
            label="Local Government"
            name="localGovernment"
            value={formData.localGovernment}
            onChange={handleInputChange}
            required
          />
        </div>

        <FormInput
          label="Address"
          name="address"
          value={formData.address}
          onChange={handleInputChange}
          required
        />

        <FormInput
          label="Role"
          name="role"
          value={formData.role}
          onChange={handleInputChange}
          required
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormSelect
            label="Account Type"
            name="accountType"
            value={formData.accountType}
            onChange={handleInputChange}
            options={accountTypeOptions}
            required
          />
          <FormSelect
            label="Account Status"
            name="accountStatus"
            value={formData.accountStatus}
            onChange={handleInputChange}
            options={accountStatusOptions}
            required
          />
        </div>

        <div className="mb-4">
          <label className="flex items-center">
            <input
              type="checkbox"
              name="accountVerified"
              checked={formData.accountVerified}
              onChange={handleInputChange}
              className="mr-2 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <span className="text-sm font-medium text-gray-700">Account Verified</span>
          </label>
        </div>

        <div className="flex gap-3 pt-4 border-t border-gray-200">
          <button
            type="submit"
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Save size={16} />
            Update Profile
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="flex items-center gap-2 px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            <X size={16} />
            Cancel
          </button>
        </div>
      </form>
    </InfoCard>
  )
}

// User Profile Component
export const UserProfile: React.FC<{ user: User }> = ({ user }) => {
  const [isEditing, setIsEditing] = useState(false)
  const [currentUser, setCurrentUser] = useState(user)

  const formatCurrency = (amount: number) => `₦${amount.toLocaleString()}`
  const formatDate = (dateString: string) => new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })

  const getAccountTypeColor = (type: string) => {
    const colors = {
      farmer: 'bg-green-100 text-green-800',
      business: 'bg-blue-100 text-blue-800',
      supplier: 'bg-purple-100 text-purple-800',
      delivery: 'bg-orange-100 text-orange-800',
      individual: 'bg-gray-100 text-gray-800'
    }
    return colors[type as keyof typeof colors] || colors.individual
  }

  const handleEditProfile = () => {
    setIsEditing(true)
  }

  const handleCancelEdit = () => {
    setIsEditing(false)
  }

  const handleUpdateProfile = async (payload: EditableUserFields) => {
    try {
      // Prepare the payload for backend API call
      const updatePayload = {
        userId: currentUser.id,
        ...payload
      }

      console.log('Payload to be sent to backend:', updatePayload)

      // Here you would make the actual API call
      // const response = await fetch(`/api/users/${currentUser.id}`, {
      //   method: 'PATCH',
      //   headers: {
      //     'Content-Type': 'application/json',
      //   },
      //   body: JSON.stringify(updatePayload)
      // })

      // For demo purposes, update the local state
      setCurrentUser(prev => ({
        ...prev,
        ...payload,
        lastUpdated: new Date().toISOString()
      }))

      setIsEditing(false)

      // Show success message (you might want to use a toast notification)
      alert('Profile updated successfully!')

    } catch (error) {
      console.error('Error updating profile:', error)
      alert('Failed to update profile. Please try again.')
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-start gap-6">
          <div className="flex-shrink-0">
            <img
              src={currentUser.profilePicture}
              alt={`${currentUser.firstName} ${currentUser.surname}`}
              className="w-24 h-24 rounded-full object-cover border-4 border-gray-100"
            />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-gray-900">
                {currentUser.firstName} {currentUser.middleName} {currentUser.surname}
              </h1>
              <span className={`px-3 py-1 rounded-full text-sm font-medium ${getAccountTypeColor(currentUser.accountType)}`}>
                {currentUser.accountType.charAt(0).toUpperCase() + currentUser.accountType.slice(1)}
              </span>
            </div>
            <p className="text-gray-600 mb-3">{currentUser.role} • ID: {currentUser.id}</p>
            <div className="flex gap-2 mb-4">
              <StatusBadge
                status={currentUser.accountStatus}
                type={currentUser.accountStatus === 'active' ? 'success' : currentUser.accountStatus === 'suspended' ? 'warning' : 'danger'}
              />
              <StatusBadge
                status={currentUser.accountVerified ? 'Verified' : 'Unverified'}
                type={currentUser.accountVerified ? 'success' : 'warning'}
              />
              <StatusBadge
                status={currentUser.profileComplete ? 'Complete Profile' : 'Incomplete Profile'}
                type={currentUser.profileComplete ? 'success' : 'warning'}
              />
            </div>

            {/* Admin Actions */}
            <div className="flex gap-2">
              <button
                onClick={handleEditProfile}
                disabled={isEditing}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Edit size={16} />
                Edit Profile
              </button>
              <button className="flex items-center gap-2 px-4 py-2 bg-yellow-600 text-white rounded-lg hover:bg-yellow-700 transition-colors">
                <Pause size={16} />
                Suspend
              </button>
              <button className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors">
                <Ban size={16} />
                Block User
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Personal Information or Profile Editor */}
        {isEditing ? (
          <div className="lg:col-span-2">
            <ProfileEditor
              user={currentUser}
              onCancel={handleCancelEdit}
              onUpdate={handleUpdateProfile}
            />
          </div>
        ) : (
          <InfoCard title="Personal Information" icon={<User size={20} className="text-blue-600" />}>
            <div className="space-y-1">
              <InfoRow label="Serial Number" value={currentUser.serialNumber} />
              <InfoRow label="Email" value={currentUser.email} />
              <InfoRow label="Phone" value={currentUser.phoneNumber} />
              <InfoRow label="BVN" value={currentUser.bvn} />
              <InfoRow label="Gender" value={currentUser.gender.charAt(0).toUpperCase() + currentUser.gender.slice(1)} />
              <InfoRow label="Date of Birth" value={new Date(currentUser.dateOfBirth).toLocaleDateString()} />
              <InfoRow label="State" value={currentUser.state} />
              <InfoRow label="LGA" value={currentUser.localGovernment} />
              <InfoRow label="Address" value={currentUser.address} />
            </div>
          </InfoCard>
        )}

        {/* Account Information - only show when not editing */}
        {!isEditing && (
          <InfoCard title="Account Information" icon={<Calendar size={20} className="text-green-600" />}>
            <div className="space-y-1">
              <InfoRow label="Created" value={formatDate(currentUser.createdAt)} />
              <InfoRow label="Last Updated" value={formatDate(currentUser.lastUpdated)} />
              <InfoRow label="Account Complete" value={currentUser.accountComplete ? 'Yes' : 'No'} />
              <InfoRow label="Profile Complete" value={currentUser.profileComplete ? 'Yes' : 'No'} />
              <InfoRow label="Verification Status" value={currentUser.accountVerified ? 'Verified' : 'Pending'} />
            </div>
          </InfoCard>
        )}

        {/* Loan Details - only show when not editing */}
        {!isEditing && (
          <InfoCard title="Loan Information" icon={<CreditCard size={20} className="text-purple-600" />}>
            <div className="space-y-1">
              <InfoRow label="Active Loan" value={currentUser.activeLoan ? 'Yes' : 'No'} />
              <InfoRow label="Loan History" value={`${currentUser.loanHistory} loans`} />
              <InfoRow label="Loans Collected" value={currentUser.loansCollected} />
              <InfoRow label="Payment Status" value={
                <StatusBadge
                  status={currentUser.paymentStatus}
                  type={currentUser.paymentStatus === 'current' ? 'success' : currentUser.paymentStatus === 'overdue' ? 'warning' : 'danger'}
                />
              } />
              <InfoRow label="Credit Score" value={currentUser.creditScore} />
              <InfoRow label="Procurement from Loans" value={currentUser.procurementFromLoans ? 'Yes' : 'No'} />
            </div>
          </InfoCard>
        )}

        {/* Wallet Information - only show when not editing */}
        {!isEditing && (
          <InfoCard title="Wallet Information" icon={<Wallet size={20} className="text-indigo-600" />}>
            <div className="space-y-1">
              <InfoRow label="Wallet ID" value={currentUser.walletId} />
              <InfoRow label="Withdrawable Balance" value={formatCurrency(currentUser.withdrawableBalance)} />
              <InfoRow label="Unwithdrawable Balance" value={formatCurrency(currentUser.unwithdrawableBalance)} />
              <InfoRow label="Total Balance" value={formatCurrency(currentUser.withdrawableBalance + currentUser.unwithdrawableBalance)} />
            </div>
          </InfoCard>
        )}

        {/* Farmer Specific Information - only show when not editing */}
        {!isEditing && currentUser.accountType === 'farmer' && (
          <InfoCard title="Farmer Statistics" icon={<ShoppingCart size={20} className="text-green-600" />}>
            <div className="space-y-1">
              <InfoRow label="Products in Market" value={currentUser.productsInMarket} />
              <InfoRow label="Products Sold" value={currentUser.productsSold} />
              <InfoRow label="Approximate Revenue" value={formatCurrency(currentUser.approximateRevenue || 0)} />
              <InfoRow label="Farmer Rating" value={
                <div className="flex items-center gap-1">
                  <Star size={16} className="text-yellow-500 fill-current" />
                  <span>{currentUser.farmerRating}/5.0</span>
                </div>
              } />
            </div>
          </InfoCard>
        )}

        {/* Disputes & Issues - only show when not editing */}
        {!isEditing && (
          <InfoCard title="Disputes & Issues" icon={<AlertTriangle size={20} className="text-red-600" />}>
            <div className="space-y-1">
              <InfoRow label="Total Disputes" value={currentUser.disputes} />
              <InfoRow label="Status" value={
                currentUser.disputes > 0 ?
                  <StatusBadge status={`${currentUser.disputes} Active`} type="warning" /> :
                  <StatusBadge status="No Issues" type="success" />
              } />
            </div>
          </InfoCard>
        )}
      </div>
    </div>
  )
}

// Main Component
function UserProfileViewer() {
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedUser, setSelectedUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  const handleSearch = async () => {
    if (!searchQuery.trim()) return

    setIsLoading(true)
    // Simulate API call
    setTimeout(() => {
      setSelectedUser(mockUser)
      setIsLoading(false)
    }, 1000)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">User Profile Viewer</h1>
          <p className="text-gray-600">Search and manage user profiles with comprehensive details and admin controls.</p>
        </div>

        {/* Search Section */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Search by User ID, Email, Phone Number, or BVN..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyPress={handleKeyPress}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <button
              onClick={handleSearch}
              disabled={isLoading || !searchQuery.trim()}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isLoading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </div>

        {/* Results Section */}
        {isLoading && (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-4 text-gray-600">Searching for user...</p>
          </div>
        )}

        {selectedUser && !isLoading && (
          <UserProfile user={selectedUser} />
        )}

        {!selectedUser && !isLoading && searchQuery && (
          <div className="text-center py-12">
            <User size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600">No user found matching your search criteria.</p>
          </div>
        )}

        {!selectedUser && !isLoading && !searchQuery && (
          <div className="text-center py-12">
            <Search size={48} className="mx-auto text-gray-400 mb-4" />
            <p className="text-gray-600">Enter a search term to find a user profile.</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default UserProfileViewer