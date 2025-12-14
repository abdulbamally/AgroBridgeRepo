export interface ApiResponse <T>{
    users: T[]
    messsage: string
}

export interface User {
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

export interface SearchUsersResponse {
  users: User[];
  message: string;
}

export type AdminStatus = 'active' | 'suspended' | 'blocked';

export interface AdminSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
  level: 'super' | 'level1' | 'level2' | 'level3';
  status: AdminStatus;
  createdDate: string;
  lastLogin: string | null;
  permissions: string[];
  createdBy: string | null;
}

export interface AdminListResponse {
  admins: AdminSummary[];
}

export interface AdminMutationResponse {
  message: string;
  admin: AdminSummary;

  
}

export type TransactionType = "EXPENSE" | "DEPOSIT" | "TRANSFER" | "WITHDRAWAL" | "PRODUCT_PAYMENT" | "DELIVERY_PAYMENT" | "REFUND" | "LOAN_DISBURSEMENT" | "LOAN_REPAYMENT" | "PROCUREMENT_PAYMENT" | "PLATFORM_COMMISSION" | "ESCROW_HOLD" | "ESCROW_RELEASE" | "POOL_CONTRIBUTION"

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  description: string;
  date: string;
  status: 'pending' | 'completed' | 'failed';
  fromAccount: string;
  toAccount: string;
  approvedBy?: string;
}

export interface PendingAction {
  id: string;
  type: 'loan_disbursement' | 'batch_disbursement' | 'investor_withdrawal' | 'expense_approval';
  amount: number;
  description: string;
  requestedBy: string;
  requestDate: string;
  priority: 'high' | 'medium' | 'low';
}
