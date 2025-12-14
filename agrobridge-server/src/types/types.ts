import { AccountType, TransactionType } from "@prisma/client";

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

//'main' | 'escrow' | 'investor_pool' | 'contribution_pool' | 'commission' | 'expenditure'
export interface Accounts {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  lastUpdate: string;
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