// src/lib/api.ts
// Centralized API service utility for consistent data fetching
import {
  User,
  ApiResponse,
  SearchUsersResponse,
  AdminListResponse,
  AdminMutationResponse,
  AdminStatus,
  AdminSummary,
} from './types'

export interface ApiRespon<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface RequestUserContext {
  userId: string;
  role: string;
  firstName: string;
  surname: string;
  email: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status?: number,
    public response?: any
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface RequestConfig {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  body?: any;
  headers?: Record<string, string>;
  token?: string;
  user?: RequestUserContext;
}

class ApiService {
  private baseUrl = 'http://localhost:5000/api';
  private currentUser?: RequestUserContext;

  setUserContext(user: RequestUserContext | null | undefined) {
    this.currentUser = user || undefined;
  }

  private async request<T = any>(
    endpoint: string,
    config: RequestConfig = {}
  ): Promise<T> {
    const {
      method = 'GET',
      body,
      headers = {},
      token,
      user,
    } = config;

    const cleanEndpoint = endpoint.trim();
    const url = cleanEndpoint.startsWith('http') ? cleanEndpoint : `${this.baseUrl}${cleanEndpoint}`;

    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
    };

    const effectiveUser = user || this.currentUser;
    if (effectiveUser) {
      requestHeaders['x-user'] = JSON.stringify(effectiveUser);
    }

    // Add authorization token if provided
    if (token) {
      requestHeaders.authorization = `Bearer ${token}`;
      console.log('Authorization header set with Bearer token');
    } else {
      console.warn('No token provided for request');
    }

    const requestConfig: RequestInit = {
      method,
      headers: requestHeaders,
    };

    // Add body for non-GET requests
    if (body && method !== 'GET') {
      requestConfig.body = JSON.stringify(body);
    }

    try {
      console.log('Request URL:', url);
      console.log('Request Config:', { method, headers: requestHeaders });
      console.log('Request body:', body);
      const response = await fetch(url, requestConfig);
      console.log('Response status:', response.status);

      // Handle different response statuses
      if (!response.ok) {
        console.log('response error - status not ok')

        let errorMessage = `HTTP error! status: ${response.status}`;
        try {
          const errorData = await response.json();
          console.log('Error response data:', errorData);
          errorMessage = errorData.message || errorData.error || errorMessage;
        } catch {
          // If error response is not JSON, use status text
          errorMessage = response.statusText || errorMessage;
        }
        throw new ApiError(errorMessage, response.status, response);
      }

      console.log('called request function')
      // Handle empty responses (like DELETE operations)
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const data = response.json();
        console.log(data)

        return await data
      } else {
        return {} as T;
      }
    } catch (error) {
      if (error instanceof ApiError) {
        throw error;
      }
      throw new ApiError(`Network error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Generic CRUD methods
  async get<T = any>(endpoint: string, token?: string): Promise<T> {
    console.log('called the get function')

    return this.request<T>(endpoint, { method: 'GET', token });
  }

  async post<T = any>(endpoint: string, data: any, token?: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'POST', body: data, token });
  }

  async put<T = any>(endpoint: string, data: any, token?: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'PUT', body: data, token });
  }

  async delete<T = any>(endpoint: string, token?: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE', token });
  }

  // Specific API methods for the application

  // User and Authentication
  async getUserProfile(userId: string, token: string) {
    return this.get(`${import.meta.env.VITE_GET_USERPROFILE_API_URL}/${userId}`, token);
  }
  // User and Authentication
  async verifyEmail(email: string) {
    return this.get(`${import.meta.env.VITE_VERIFY_EMAIL_API_URL}/${email}`);
  }

  async adminGetUserData(userId: string, token: string) {
    return this.get(`${import.meta.env.VITE_GET_USERS_DATA_API_URL}/${userId}`, token)
  }
  async searchUsers(token: string, searchQuery: string, mode: string) {
    const data = this.get(`${import.meta.env.VITE_SEARCH_USERS_API_URL}?searchby=${mode}&searchquery=${searchQuery}`, token);
    console.log('searching')
    console.log(data)
    return data

  }

  // Products
  async getMyProducts(token: string) {
    // Use env var if set, otherwise use the standard endpoint
    const endpoint = import.meta.env.VITE_GET_MYPRODUCTS_API_URL || '/products/myproducts';
    return this.get(endpoint, token);
  }

  async getAllProducts(token?: string) {
    return this.get(import.meta.env.VITE_GET_ALLPRODUCTS_API_URL, token);
  }

  async getProduct(productId: string, token?: string, includeStats?: boolean) {
    // Use env var if set, otherwise use the standard endpoint
    const baseEndpoint = import.meta.env.VITE_GET_PRODUCT_API_URL || `/products/${productId}`;
    const url = includeStats
      ? `${baseEndpoint}?includeStats=true`
      : baseEndpoint;
    return this.get(url, token);
  }
  async createProduct(productData: any, token: string) {
    return this.post('/products', productData, token);
  }

  async uploadImage(formData: FormData, token: string) {
    const url = `${this.baseUrl}/products/imageupload`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ message: 'Failed to upload image' }));
      throw new ApiError(errorData.message || 'Failed to upload image', response.status);
    }

    const data = await response.json();
    return { success: true, data: { id: data.imageId }, imageId: data.imageId };
  }
  async updateProduct(productId: string, productData: any, token: string) {
    return this.request(`/products/${productId}`, {
      method: 'PATCH',
      body: productData,
      token
    });
  }

  async deleteProduct(productId: string, token?: string) {
    return this.request(`/products/${productId}`, {
      method: 'DELETE',
      token
    });
  }

  async searchProduct(productId: string, token?: string) {
    return this.get(`${import.meta.env.VITE_SEARCH_PRODUCT_API_URL}/${productId}`, token);
  }

  // Recommendations
  async getRecommendations(token: string, page: number = 1, limit: number = 20) {
    return this.get(`/recommendations?page=${page}&limit=${limit}`, token);
  }

  async toggleFavorite(productId: string, token: string) {
    return this.post('/recommendations/favorite', { productId }, token);
  }

  async getFavorites(token: string) {
    return this.get('/recommendations/favorites', token);
  }

  async trackProductView(productId: string, durationMs?: number, token?: string) {
    return this.post('/recommendations/track-view', { productId, durationMs }, token);
  }

  async trackProductClick(productId: string, action: string, token?: string) {
    return this.post('/recommendations/track-click', { productId, action }, token);
  }

  async trackSearch(query: string, filters?: any, token?: string) {
    return this.post('/recommendations/track-search', { query, filters }, token);
  }


  //LOANS
  async createLoan(productData: any, token: string) {
    return this.post(import.meta.env.VITE_CREATE_LOAN_API_URL, productData, token);
  }

  async getLoanstats(token?: string) {
    return this.get(import.meta.env.VITE_CREATE_LOAN_STATS_URL, token);
  }

  async getFarmerLoan(token?: string) {
    return this.get(import.meta.env.VITE_GET_LOAN_API_URL, token);
  }

  async searchLoan(token: string) {
    return this.get('', token);
  }

  async getUserLoan(id: string, token?: string) {
    return this.get(`${import.meta.env.VITE_GET_USER_LOAN_API_URL}${id}`, token);
  }

  async getAllLoan(token?: string) {
    return this.get(`${import.meta.env.VITE_GET_ALL_LOANS_API_URL}`, token);
  }

  async genericAppRej(id: string, token?: string) {
    return this.get(`${import.meta.env.VITE_GENERIC_APPROVE_REJECT_LOANS_API_URL}${id}`, token);
  }

  async approveLoan(id: string, token?: string) {
    return this.request(`${import.meta.env.VITE_APPROVE_LOANS_API_URL}/${id}/approve`, {
      method: 'PATCH',
      token,
    });
  }
  async rejectLoan(id: string, reason?: string, token?: string) {
    return this.request(`${import.meta.env.VITE_ADMIN_REJECT_LOANS_API_URL}/${id}/reject`, {
      method: 'PATCH',
      body: { reason: reason || 'Loan request rejected by admin' },
      token,
    });
  }

  async reasignLoanSupervisor(id: string, token?: string) {
    return this.get(`${import.meta.env.VITE_APPROVE_LOANS_API_URL}${id}/reassign`, token);
  }

  async adminApproveLoan(id: string, token?: string) {
    return this.get(`${import.meta.env.VITE_APPROVE_LOANS_API_URL}${id}/admin-approve`, token);
  }

  async adminRejectDisburseLoan(id: string, token?: string) {
    return this.post(import.meta.env.VITE_ADMIN_REJECT_DISBURSE_LOANS_API_URL, { id }, token);
  }

  async adminDisburseLoan(loanId: string, token?: string) {
    return this.post(import.meta.env.VITE_ADMIN_DISBURSE_LOANS_API_URL, { loanId }, token);
  }

  async repayLoan(id: string, token?: string) {
    return this.get(`${import.meta.env.VITE_APPROVE_LOANS_API_URL}${id}/repayments`, token);
  }

  // Orders
  async getOderStats(token?: string) {
    return this.get(import.meta.env.VITE_GET_ORDERSTATS_API_URL, token);
  }

  async searchOrders(token: string | undefined, searchQuerry: string) {
    return this.get(`${import.meta.env.VITE_GET_SEARCH_ORDERS_API_URL}?searchquerry=${searchQuerry}`, token);
  }

  async getUserOrders(token: string) {
    // TODO: Backend needs to implement user orders endpoint
    return this.get('/orders/user', token);
  }

  async getUserWallet(userId: string, token: string) {
    return this.get(`/users/${userId}/wallet`, token);
  }

  async checkout(orderData: any, token: string) {
    return this.post('/orders/checkout', orderData, token);
  }

  async createOrder(orderData: any, token: string) {
    return this.post('/orders', orderData, token); // ✅ This exists
  }

  async updateOrderStatus(orderId: string, status: string, token: string) {
    // TODO: Backend needs to implement order status update endpoint
    return this.put(`/orders/${orderId}/status`, { status }, token);
  }




  // Wallet
  async getWallet(token: string) {
    return this.get(import.meta.env.VITE_GET_WALLET_API_URL || '/wallets', token);
  }
  async getWalletStats(token: string) {
    return this.get(import.meta.env.VITE_GET_WALLET_STATS_API_URL || '/wallets/stats', token);
  }
  async getWalletCategories(token: string) {
    return this.get(import.meta.env.VITE_GET_WALLET_CATEGORIES_API_URL || '/wallets/categories', token);
  }
  async searchWallets(searchTerm: string, token: string) {
    return this.get(`/wallets/search?searchTerm=${encodeURIComponent(searchTerm)}`, token);
  }

  // Market endpoints
  async getTrendingProducts(limit: number = 10, token: string) {
    return this.get(`/market/trending-products?limit=${limit}`, token);
  }

  async getMarketInsights(token: string) {
    return this.get('/market/insights', token);
  }

  async getCategoryPerformance(token: string) {
    return this.get('/market/categories', token);
  }

  async getRevenueData(period: 'daily' | 'weekly' | 'monthly' | 'yearly' = 'monthly', token: string, startDate?: string, endDate?: string) {
    const params = new URLSearchParams({ period });
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    return this.get(`/market/revenue?${params.toString()}`, token);
  }

  async getTradingVolume(period: 'daily' | 'weekly' | 'monthly' | 'yearly' = 'monthly', token: string, startDate?: string, endDate?: string) {
    const params = new URLSearchParams({ period });
    if (startDate) params.append('startDate', startDate);
    if (endDate) params.append('endDate', endDate);
    return this.get(`/market/trading-volume?${params.toString()}`, token);
  }

  async getDailyMarketStats(token: string, date?: string) {
    const params = date ? `?date=${date}` : '';
    return this.get(`/market/daily-stats${params}`, token);
  }

  async getPriceTrends(months: number = 6, token: string) {
    return this.get(`/market/price-trends?months=${months}`, token);
  }

  // Procurement endpoints
  async getProcurementStats(token: string) {
    return this.get('/procurements/stats', token);
  }

  async getAllProcurements(token: string) {
    return this.get('/procurements/all', token);
  }

  async getMonthlyProcurementTrends(months: number = 6, token: string) {
    return this.get(`/procurements/trends?months=${months}`, token);
  }

  async getProcurementCategoryDistribution(token: string) {
    return this.get('/procurements/categories', token);
  }

  async getProcurementSummary(token: string) {
    return this.get('/procurements/summary', token);
  }

  // Procurement processing endpoints
  async searchProcurement(searchTerm: string, token: string) {
    return this.get(`/procurements/search?searchTerm=${encodeURIComponent(searchTerm)}`, token);
  }

  async disburseProcurement(procurementId: string, token: string) {
    return this.request('/procurements/disburse', {
      method: 'POST',
      body: { procurementId },
      token,
    });
  }

  async declineProcurement(procurementId: string, reason?: string, token?: string) {
    return this.request('/procurements/decline', {
      method: 'POST',
      body: { procurementId, reason },
      token,
    });
  }

  async batchProcessApprovedProcurements(token: string) {
    return this.request('/procurements/batch-process', {
      method: 'POST',
      token,
    });
  }

  // Farmer endpoints
  async getFarmerStats(token: string) {
    return this.get('/farmers/stats', token);
  }

  async getAllFarmers(search?: string, status?: string, location?: string, token?: string) {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (status) params.append('status', status);
    if (location) params.append('location', location);
    const queryString = params.toString();
    return this.get(`/farmers${queryString ? `?${queryString}` : ''}`, token);
  }

  async getFarmerById(farmerId: string, token: string) {
    return this.get(`/farmers/${farmerId}`, token);
  }

  // Notification endpoints
  async getNotifications(page?: number, limit?: number, unreadOnly?: boolean, token?: string) {
    const params = new URLSearchParams();
    if (page) params.append('page', page.toString());
    if (limit) params.append('limit', limit.toString());
    if (unreadOnly) params.append('unreadOnly', 'true');
    const queryString = params.toString();
    return this.get(`/notifications${queryString ? `?${queryString}` : ''}`, token);
  }

  async getUnreadNotificationCount(token: string) {
    return this.get('/notifications/unread-count', token);
  }

  async markNotificationAsRead(notificationId: string, token: string) {
    return this.request(`/notifications/${notificationId}/read`, {
      method: 'PATCH',
      token,
    });
  }

  async markAllNotificationsAsRead(token: string) {
    return this.request('/notifications/read-all', {
      method: 'PATCH',
      token,
    });
  }

  async deleteNotification(notificationId: string, token: string) {
    return this.request(`/notifications/${notificationId}`, {
      method: 'DELETE',
      token,
    });
  }

  // Finance/Disbursement endpoints
  async getApprovedLoansPendingDisbursement(token: string) {
    return this.get('/finance/approved-loans', token);
  }

  async disburseLoan(loanId: string, accountId: string, amount?: number, token?: string) {
    return this.request('/finance/disburse', {
      method: 'POST',
      body: {
        loanId,
        accountId,
        ...(amount && { amount }),
      },
      token,
    });
  }

  async batchDisburseLoans(
    batchName: string,
    accountId: string,
    loanIds: string[],
    scheduledDate?: string,
    token?: string
  ) {
    return this.request(`${import.meta.env.VITE_FINANCE_API_URL || '/api/finance'}/batch-disburse`, {
      method: 'POST',
      body: {
        batchName,
        accountId,
        loanIds,
        ...(scheduledDate && { scheduledDate }),
      },
      token,
    });
  }


  async verifyWallet(walletId: string, token: string) {
    return this.get(`/wallet/verify-wallet?walletId=${walletId}`, token);
  }

  async sendMoney(recipientWalletId: string, amount: number, transactionPin: string, token: string) {
    return this.post('/wallet/send-money', { recipientWalletId, amount, transactionPin }, token);
  }

  async fundWalletExternal(amount: number, paymentMethod: string, paymentReference?: string, token?: string) {
    return this.post('/wallet/fund-external', { amount, paymentMethod, paymentReference }, token);
  }


  //FINANCE TRANSACTIONS
  async getFinanceStats(token?: string) {
    return this.get(import.meta.env.VITE_API__FINANCE_STATS_URL, token);
  }
  async getTransactionHistory(
    token: string,
    params: {
      page?: string;
      limit?: string;
      status?: string;
      type?: string;
      startDate?: string;
      endDate?: string;
    } = {}
  ) {
    const { page = '1', limit = '50', status, type, startDate, endDate } = params;
    const queryParams = new URLSearchParams({ page, limit });

    if (status) queryParams.append('status', status);
    if (type) queryParams.append('type', type);
    if (startDate) queryParams.append('startDate', startDate);
    if (endDate) queryParams.append('endDate', endDate);

    const url = `${import.meta.env.VITE_GET_TRANSACTION_HISTORY_API_URL}?${queryParams.toString()}`;
    return this.get(url, token);
  }
  async getUserTransactions(token: string) {
    return this.get(import.meta.env.VITE_GET_USER_HISTORY_API_URL, token);
  }
  async getMyTransactionsHistory(token: string) {
    return this.get(`${import.meta.env.VITE_GET_MY_TRANSACTION_HISTORY_API_URL}`, token);
  }

  async getSystemAccounts(token: string) {
    return this.get(import.meta.env.VITE_GET_SYSTEM_ACCOUNTS_URL, token);
  }
  async createSystemAccounts(accountData: any, token: string) {
    return this.post(import.meta.env.VITE_CREATE_SYSTEM_ACCOUNT_URL, accountData, token);
  }
  async getPendingActions(token: string) {
    return this.get(import.meta.env.VITE_GET_FINANCE_PENDING_ACTIONS_URL, token);
  }

  async fundWallet(paymeentMethod: string, amount: number, token: string) {
    // TODO: Implement backend endpoint for sending money between wallets
    // For now, this is a placeholder that will need backend implementation
    return this.post(import.meta.env.VITE_TRANSFER_API_URL, { paymeentMethod, amount }, token);
  }
  async approveProcurement(procId: string, token: string) {
    return this.post(import.meta.env.VITE_ADMIN_APPROVE_PROCUREMENT_API_URL, { procId }, token)
  }
  async rejectProcurement(procId: string, token: string) {
    return this.post(import.meta.env.VITE_ADMIN_REJECT_PROCUREMENT_API_URL, { procId }, token)
  }

  async transfer(userId: string, fromAccountId: string, toAccountId: string, description: string, type: string, amount: number, token: string) {
    // TODO: Implement backend endpoint for sending money between wallets
    // For now, this is a placeholder that will need backend implementation
    return this.post(import.meta.env.VITE_TRANSFER_API_URL, { userId, amount, type, description, fromAccountId, toAccountId }, token);
  }

  async approveTransaction(transactionId: string, token: string) {
    return this.post(`/transactions/${transactionId}/approve`, {}, token);
  }

  async rejectTransaction(transactionId: string, token: string) {
    return this.post(`/transactions/${transactionId}/reject`, {}, token);
  }
  // Loans
  async createLoanRequest(loanData: any, token: string) {
    return this.post(import.meta.env.VITE_CREATE_LOAN_API_URL, loanData, token);
  }

  async getUserLoans(token: string) {
    return this.get(import.meta.env.VITE_GET_LOAN_API_URL, token); // Fixed: backend uses /mine
  }

  async getLoanById(loanId: string, token: string) {
    return this.get(`${import.meta.env.VITE_GET_USER_LOAN_API_URL}${loanId}`, token);
  }

  async getRepaymentSchedule(loanRequestId: string, token: string) {
    return this.get(`/repayments/${loanRequestId}`, token);
  }

  async payLoanInstallment(scheduleId: string, token: string) {
    return this.post(`/repayments/schedules/${scheduleId}/pay`, {}, token);
  }



  // Dashboard/Analytics - TODO: These endpoints need to be implemented in backend
  async getDashboardStats(token: string, id: string) {
    return this.get(`${import.meta.env.VITE_GET_DASHBOARD_API_URL}/${id}`, token);
  }

  async getRecentActivity(token: string) {
    return this.get('/dashboard/recent-activity', token);
  }

  // Admin endpoints - TODO: These endpoints need to be implemented in backend
  async getAllUsers(token: string) {
    return this.get('/admin/users', token);
  }

  async signInAdmin(data: any) {
    return this.post(import.meta.env.VITE_ADMIN_SIGN_IN_API_URL, data)
  }

  async getAdmins(token: string): Promise<AdminListResponse> {
    return this.get('/users/admins', token);
  }

  async createAdmin(
    admin: {
      firstName: string;
      lastName: string;
      email: string;
      phone: string;
      level: AdminSummary['level'];
      password: string;
    },
    token: string
  ): Promise<AdminMutationResponse> {
    return this.post('/users/admins', admin, token);
  }

  async updateAdminStatus(
    adminId: string,
    status: AdminStatus,
    token: string
  ): Promise<AdminMutationResponse> {
    return this.request(`/users/admins/${adminId}/status`, {
      method: 'PATCH',
      body: { status },
      token,
    });
  }

  async updateAdminLevel(
    adminId: string,
    level: AdminSummary['level'],
    token: string
  ): Promise<AdminMutationResponse> {
    return this.request(`/users/admins/${adminId}/role`, {
      method: 'PATCH',
      body: { level },
      token,
    });
  }

  async getSystemStats(token: string) {
    return this.get('/admin/stats', token);
  }

  async getAllLoans(token: string) {
    return this.get('/admin/loans', token);
  }

  async getAllOrders(token: string) {
    return this.get('/admin/orders', token);
  }
}

// Export a singleton instance
export const apiService = new ApiService();

// Custom hook for API calls with loading and error states
export interface UseApiState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

import { useState, useEffect } from 'react';
import { Meta } from 'react-router-dom';

export interface UseApiOptions {
  skip?: boolean;
}
export function useApi<T = any>(
  apiCall: () => Promise<T>,
  dependencies: any[] = [],
  options: UseApiOptions = {}
): UseApiState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState<boolean>(!options.skip);
  const [error, setError] = useState<string | null>(null);

  const fetchData = async () => {
    try {
      console.log('Called refetch');
      setLoading(true);
      setError(null);
      const result = await apiCall();
      console.log(result);
      setData(result);
    } catch (err) {
      const errorMessage = err instanceof ApiError ? err.message : 'An unexpected error occurred';
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (options.skip) {
      // If we're skipping this call (e.g., missing token/user), make sure we are not stuck in loading state
      setLoading(false);
      return;
    }
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);

  return {
    data,
    loading,
    error,
    refetch: fetchData,
  };
}

// Utility function for handling async operations in components
export async function handleApiCall<T>(
  apiCall: () => Promise<T>,
  onSuccess?: (data: T) => void,
  onError?: (error: string) => void
): Promise<{ success: boolean; data?: T; error?: string }> {
  try {
    const data = await apiCall();
    onSuccess?.(data);
    return { success: true, data };
  } catch (err) {
    const errorMessage = err instanceof ApiError ? err.message : 'An unexpected error occurred';
    onError?.(errorMessage);
    return { success: false, error: errorMessage };
  }
}