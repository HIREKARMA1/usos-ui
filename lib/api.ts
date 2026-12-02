import axios, { AxiosError, AxiosInstance } from 'axios';
import { clearSession } from './auth';
import { env, resolveApiUrl, TOKEN_KEY, type PackageId } from './constants';
import type {
  AdminStats,
  AdminActivationDetail,
  AdminUserRow,
  AuthUser,
  KycListResponse,
  KycRow,
  OverviewStats,
  PackagePlan,
  AdminPaymentList,
  CashfreeCheckoutSession,
  PaymentConfig,
  PaymentSettings,
  UpiCheckout,
  UpiPayment,
  VerifyPaymentResult,
  Referral,
  RewardClaim,
  TokenResponse,
  Transaction,
  TreeMember,
  UserNotification,
  UserRole,
} from '@/types';

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function mapRole(role: string): UserRole {
  return role === 'super_admin' ? 'admin' : 'user';
}

export function mapAuthUser(d: {
  id?: string;
  user_id?: string;
  full_name?: string;
  name?: string;
  email?: string;
  phone?: string;
  role: string;
  referral_code?: string;
  referralCode?: string;
  usos_id?: string;
  usosId?: string;
  status?: string;
}): AuthUser {
  return {
    id: d.id || d.user_id || '',
    name: d.full_name || d.name || '',
    email: d.email || '',
    phone: d.phone,
    role: mapRole(d.role),
    referralCode: d.referral_code || d.referralCode || '',
    usosId: d.usos_id || d.usosId || '',
    status:
      d.status === 'active'
        ? 'active'
        : d.status === 'pending_payment'
          ? 'pending'
          : d.status
            ? 'inactive'
            : undefined,
  };
}

function mapPackage(p: any): PackagePlan {
  return {
    id: String(p.id),
    code: p.code,
    name: p.name,
    price: (p.price_paise || 0) / 100,
    description: p.description || '',
    features: (p.items || []).map((i: any) => i.name),
    stock: p.stock_count,
    isActive: p.is_active !== false,
    createdAt: p.created_at,
    imageUrl: p.image_url || '',
    items: (p.items || []).map((i: any) => ({
      name: i.name,
      quantity: Number(i.quantity ?? 1),
    })),
  };
}

export type PackagePayload = {
  code?: string;
  name?: string;
  description?: string | null;
  image_url?: string | null;
  price_paise?: number;
  stock_count?: number;
  is_active?: boolean;
  items?: { name: string; quantity: number }[];
};

class ApiClient {
  readonly client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: env.apiUrl,
      headers: { 'Content-Type': 'application/json' },
    });

    this.client.interceptors.request.use((cfg) => {
      cfg.baseURL = resolveApiUrl();
      const token = getToken();
      if (token) cfg.headers.Authorization = `Bearer ${token}`;
      return cfg;
    });

    this.client.interceptors.response.use(
      (res) => res,
      (error: AxiosError) => {
        const url = error.config?.url || '';
        const isAuthAttempt =
          url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/google');
        if (error.response?.status === 401 && typeof window !== 'undefined' && !isAuthAttempt) {
          // Clear token + user together so admin UI cannot stay "logged in" without auth.
          clearSession();
          if (!window.location.pathname.startsWith('/login')) {
            window.location.href = '/login';
          }
        }
        return Promise.reject(error);
      }
    );
  }

  async login(email: string, password: string): Promise<TokenResponse> {
    const res = await this.client.post('/api/v1/auth/login', { email, password });
    const d = res.data;
    const user = mapAuthUser(d);
    return {
      access_token: d.access_token,
      role: user.role,
      user: { ...user, id: d.user_id },
    };
  }

  async googleAuth(body: {
    id_token: string;
    phone?: string;
    package_code?: string;
    sponsor_referral_code?: string;
    placement_user_id?: string;
    full_name?: string;
  }): Promise<TokenResponse> {
    const res = await this.client.post('/api/v1/auth/google', body);
    const d = res.data;
    const user = mapAuthUser(d);
    return {
      access_token: d.access_token,
      role: user.role,
      user: { ...user, id: d.user_id },
    };
  }

  async register(data: {
    full_name: string;
    email?: string;
    phone: string;
    password: string;
    package_code: string;
    sponsor_referral_code?: string;
    placement_user_id?: string;
    preferred_binary_side?: string;
  }) {
    const res = await this.client.post<{
      message: string;
      user_id: string;
      email: string;
      referral_code: string;
      status: string;
      resumed?: boolean;
    }>('/api/v1/auth/register', data);
    return res.data;
  }

  async getPaymentConfig(): Promise<PaymentConfig> {
    return this.get<PaymentConfig>('/api/v1/payments/config');
  }

  async createPaymentOrder(): Promise<CashfreeCheckoutSession> {
    return this.post<CashfreeCheckoutSession>('/api/v1/payments/create-order', {});
  }

  async verifyPayment(orderId: string): Promise<VerifyPaymentResult> {
    return this.post<VerifyPaymentResult>('/api/v1/payments/verify', { order_id: orderId });
  }

  async getUpiCheckout(): Promise<UpiCheckout> {
    // Membership no longer uses UPI QR. Keep this method only so any stale
    // client bundle does not hard-fail on GET /payments/upi.
    const cfg = await this.getPaymentConfig();
    return {
      upi_id: '',
      display_name: 'Cashfree',
      qr_code_url: null,
      instructions: [
        'Membership payment uses Cashfree.',
        'Refresh this page, then click Pay Now.',
      ],
      amount_paise: cfg.entry_fee_paise,
      amount_inr: cfg.entry_fee_inr,
      currency: cfg.currency || 'INR',
      intent_ready: false,
      payment: null,
    };
  }

  async submitUpiPayment(transactionId: string, orderId?: string): Promise<UpiPayment> {
    return this.post<UpiPayment>('/api/v1/payments/submit', {
      transaction_id: transactionId,
      order_id: orderId || undefined,
    });
  }

  async cancelUpiOrder(
    orderId: string,
    reason: 'cancelled' | 'app_unsupported' | 'browser_error'
  ): Promise<UpiPayment> {
    return this.post<UpiPayment>(`/api/v1/payments/${orderId}/cancel`, { reason });
  }

  async getUpiPaymentStatus(id: string): Promise<UpiPayment> {
    return this.get<UpiPayment>(`/api/v1/payments/${id}/status`);
  }

  async verifyShopPayment(_payload: {
    order_id: string;
    payment_id: string;
    signature: string;
    status?: string;
  }): Promise<{ message: string; status: string; order_id: string }> {
    throw new Error('Shop payments use UPI QR submission');
  }

  async getOverview(): Promise<OverviewStats> {
    const d = await this.get<any>('/api/v1/users/overview');
    const max = d.max_direct_referrals || 4;
    const used = d.referral_slots_used ?? d.direct_referral_count ?? 0;
    const treeSlotsUsed =
      typeof d.tree_slots_used === 'number' ? d.tree_slots_used : Math.min(used, max);
    const rank = typeof d.current_rank === 'string' ? d.current_rank.trim() : '';
    return {
      totalEarnings: (d.wallet_balance_paise || 0) / 100,
      walletBalance: (d.wallet_balance_paise || 0) / 100,
      directReferrals: used,
      maxDirectReferrals: max,
      referralSlotsFull: Boolean(d.referral_slots_full),
      treeSlotsUsed,
      qualifiedDirects: d.qualified_directs || 0,
      daysLeftInWindow: d.days_left_in_window,
      isSmart: Boolean(d.is_smart),
      currentLevel: d.current_level || 0,
      totalDownline: d.total_downline || 0,
      activeDownline: d.active_downline || 0,
      rank,
      kycStatus: d.kyc_status || 'not_submitted',
      kycRejectedReason: d.kyc_rejected_reason || null,
    };
  }

  async getRewardPlan(): Promise<{
    rules: Record<string, unknown>;
    levels: Array<{
      level: number;
      nodes: number;
      title?: string;
      rank_label?: string;
      cash_paise: number;
      material_reward?: string | null;
    }>;
  }> {
    return this.get('/api/v1/rewards/plan');
  }

  async getGenealogy(): Promise<TreeMember> {
    return this.get<TreeMember>('/api/v1/genealogy/my-tree');
  }

  async getWallet(): Promise<Transaction[]> {
    const rows = await this.get<any[]>('/api/v1/wallet/transactions');
    return (rows || []).map((t) => ({
      id: t.id,
      date: t.created_at,
      type: t.category?.includes('referral') || t.category === 'sponsor_share'
        ? 'referral'
        : t.category?.includes('matching')
          ? 'binary'
          : t.category === 'withdrawal'
            ? 'withdrawal'
            : 'reward',
      description: t.description || t.category,
      amount: (t.amount_paise || 0) / 100,
      status: t.status === 'cleared' ? 'completed' : t.status === 'pending' ? 'pending' : 'failed',
    }));
  }

  async getReferrals(): Promise<Referral[]> {
    const rows = await this.get<any[]>('/api/v1/users/referrals');
    return (rows || []).map((r) => ({
      id: r.id,
      name: r.full_name,
      joinedAt: r.created_at,
      packageId: 'A',
      status:
        r.status === 'active'
          ? 'active'
          : r.status === 'pending_payment' || r.status === 'pending'
            ? 'pending'
            : 'inactive',
      referralCode: r.referral_code,
      usosId: r.usos_id || '',
    }));
  }

  async getPackages(opts?: { activeOnly?: boolean }): Promise<PackagePlan[]> {
    const activeOnly = opts?.activeOnly !== false;
    const rows = await this.get<any[]>('/api/v1/packages', { active_only: activeOnly });
    return (rows || []).map(mapPackage);
  }

  async createPackage(data: PackagePayload): Promise<PackagePlan> {
    const row = await this.post<any>('/api/v1/packages', data);
    return mapPackage(row);
  }

  async updatePackage(id: string, data: PackagePayload): Promise<PackagePlan> {
    const row = await this.patch<any>(`/api/v1/packages/${id}`, data);
    return mapPackage(row);
  }

  async duplicatePackage(id: string): Promise<PackagePlan> {
    const row = await this.post<any>(`/api/v1/packages/${id}/duplicate`);
    return mapPackage(row);
  }

  async deletePackage(id: string): Promise<void> {
    await this.delete(`/api/v1/packages/${id}`);
  }

  async uploadPaymentQr(file: File) {
    const body = new FormData();
    body.append('file', file);
    const res = await this.client.post<{ url: string }>('/api/v1/uploads/payment-qr', body, {
      headers: { 'Content-Type': false as unknown as string },
    });
    return res.data;
  }

  async uploadPackageImage(file: File) {
    const body = new FormData();
    body.append('file', file);
    const res = await this.client.post<{ url: string }>('/api/v1/uploads/packages', body, {
      headers: { 'Content-Type': false as unknown as string },
    });
    return res.data;
  }

  async getAdminStats(): Promise<AdminStats> {
    const d = await this.get<any>('/api/v1/admin/analytics');
    return {
      totalRevenue: (d.gross_revenue_paise || 0) / 100,
      totalUsers: d.total_members || 0,
      activeUsers: d.active_members || 0,
      totalPayouts: (d.cleared_payouts_paise || 0) / 100,
      pendingPayouts: (d.pending_payouts_paise || 0) / 100,
      pendingRewards: d.pending_rewards || 0,
      monthlyGrowth: 0,
      kycTotal: d.kyc_total || 0,
      kycPending: d.kyc_pending || 0,
      kycApproved: d.kyc_approved || 0,
      kycRejected: d.kyc_rejected || 0,
      memberGrowth: Array.isArray(d.member_growth)
        ? d.member_growth.map((point: { label?: string; members?: number }) => ({
            label: String(point.label || ''),
            members: Number(point.members) || 0,
          }))
        : [],
      revenueMonths: Array.isArray(d.revenue_months)
        ? d.revenue_months.map((point: { month?: string; value?: number }) => ({
            month: String(point.month || ''),
            value: Number(point.value) || 0,
          }))
        : [],
    };
  }

  async getAdminUsers(query?: string): Promise<AdminUserRow[]> {
    const params: Record<string, unknown> = { limit: 200 };
    const trimmed = query?.trim();
    if (trimmed) params.q = trimmed;
    const rows = await this.get<any[]>('/api/v1/admin/users', params);
    return (rows || []).map((u) => {
      const totalEarningsPaise = Number(u.total_earnings_paise ?? u.totalEarningsPaise ?? 0);
      const earnings =
        totalEarningsPaise > 0
          ? totalEarningsPaise / 100
          : Number(u.earnings ?? 0);
      const level = Number(u.current_level ?? u.level ?? 0);

      const display = u.display_status || u.status;
      const status =
        display === 'active'
          ? 'active'
          : display === 'inactive' || display === 'suspended'
            ? 'inactive'
            : display === 'pending' || display === 'pending_payment'
              ? 'pending'
              : 'inactive';

      return {
        id: u.id,
        usosId: u.usos_id || '',
        name: u.full_name || '',
        email: u.email || '',
        phone: u.phone || '',
        referralCode: u.referral_code || '',
        sponsorName: u.sponsor_name || '',
        sponsorUsosId: u.sponsor_usos_id || '',
        packageId: (u.package_code || '') as PackageId,
        status,
        rawStatus: u.status || '',
        statusReason: u.status_reason || '',
        initialPaymentStatus: u.initial_payment_status || 'none',
        monthlyEligiblePaise: Number(u.monthly_eligible_paise || 0),
        monthlyThresholdPaise: Number(u.monthly_threshold_paise || 100000),
        monthlyPeriod: u.monthly_period || '',
        level: Number.isFinite(level) ? level : 0,
        joinedAt: u.created_at,
        totalEarningsPaise,
        earnings: Number.isFinite(earnings) ? earnings : 0,
      };
    });
  }

  async getAdminUserActivation(userId: string): Promise<AdminActivationDetail> {
    const row = await this.get<any>(`/api/v1/admin/users/${userId}/activation`);
    const display = row.display_status;
    return {
      displayStatus:
        display === 'active' ? 'active' : display === 'pending' ? 'pending' : 'inactive',
      statusReason: row.status_reason || '',
      initialPaymentStatus: row.initial_payment_status || 'none',
      monthlyEligiblePaise: Number(row.monthly_eligible_paise || 0),
      monthlyThresholdPaise: Number(row.monthly_threshold_paise || 100000),
      monthlyPeriod: row.monthly_period || '',
      months: (row.months || []).map((month: any) => ({
        period: month.period,
        eligiblePaise: Number(month.eligible_paise || 0),
        thresholdPaise: Number(month.threshold_paise || 0),
        exempt: Boolean(month.exempt),
        closed: Boolean(month.closed),
        outcome: month.outcome || '',
      })),
      history: (row.history || []).map((event: any) => ({
        id: event.id,
        period: event.period,
        previousStatus: event.previous_status,
        newStatus: event.new_status,
        reason: event.reason || '',
        eligiblePaise: event.eligible_paise,
        thresholdPaise: event.threshold_paise,
        source: event.source || '',
        createdAt: event.created_at,
      })),
    };
  }

  async toggleUserStatus(userId: string, status: string) {
    return this.client.patch(`/api/v1/admin/users/${userId}/status`, { status });
  }

  async deleteAdminUser(userId: string) {
    return this.client.delete(`/api/v1/admin/users/${userId}`);
  }

  async getRewardClaims(status?: RewardClaim['status']): Promise<RewardClaim[]> {
    const apiStatus =
      status === 'pending' ? 'pending_verification' : status;
    const params = apiStatus ? { status: apiStatus } : undefined;
    const rows = await this.get<any[]>('/api/v1/rewards/queue', params);
    return (rows || []).map((r) => this.mapRewardClaim(r));
  }

  async updateRewardStatus(
    id: string,
    status: 'approved' | 'fulfilled' | 'rejected'
  ) {
    return this.patch(`/api/v1/rewards/${id}`, { status });
  }

  private mapRewardClaim(r: {
    id: string;
    user_name?: string;
    referral_code?: string;
    milestone_key: string;
    level?: number;
    cash_paise?: number;
    material_reward?: string | null;
    achieved_at: string;
    status: string;
  }): RewardClaim {
    let claimStatus: RewardClaim['status'] = 'pending';
    if (r.status === 'approved') claimStatus = 'approved';
    else if (r.status === 'fulfilled') claimStatus = 'fulfilled';
    else if (r.status === 'rejected') claimStatus = 'rejected';

    return {
      id: r.id,
      userName: r.user_name || r.referral_code || '',
      referralCode: r.referral_code,
      milestone: r.milestone_key,
      level: r.level,
      cashPaise: r.cash_paise || 0,
      materialReward: r.material_reward,
      requestedAt: r.achieved_at,
      status: claimStatus,
    };
  }

  async getMemberActivation() {
    return this.get<{
      display_status: string;
      joining_verified: boolean;
      needs_repurchase: boolean;
      status_reason: string;
      monthly_eligible_paise: number;
      monthly_threshold_paise: number;
      remaining_paise: number;
    }>('/api/v1/auth/activation');
  }

  async getMe() {
    const d = await this.get<{
      id: string;
      email: string;
      phone?: string;
      full_name: string;
      role: string;
      referral_code: string;
      status: string;
    }>('/api/v1/auth/me');
    return mapAuthUser(d);
  }

  async get<T = unknown>(path: string, params?: Record<string, unknown>): Promise<T> {
    const res = await this.client.get<T>(path, { params });
    return res.data;
  }

  async post<T = unknown>(path: string, data?: unknown): Promise<T> {
    const res = await this.client.post<T>(path, data);
    return res.data;
  }

  async patch<T = unknown>(path: string, data?: unknown): Promise<T> {
    const res = await this.client.patch<T>(path, data);
    return res.data;
  }

  async put<T = unknown>(path: string, data?: unknown): Promise<T> {
    const res = await this.client.put<T>(path, data);
    return res.data;
  }

  async delete<T = unknown>(path: string): Promise<T> {
    const res = await this.client.delete<T>(path);
    return res.data;
  }

  // ----- Shop -----

  async getShopProducts() {
    return this.get<any[]>('/api/v1/shop/products');
  }

  async getShopProduct(id: string) {
    return this.get<any>(`/api/v1/shop/products/${id}`);
  }

  async getAdminProducts() {
    return this.get<any[]>('/api/v1/shop/admin/products');
  }

  async createProduct(data: Record<string, unknown>) {
    return this.post('/api/v1/shop/admin/products', data);
  }

  async updateProduct(id: string, data: Record<string, unknown>) {
    return this.patch(`/api/v1/shop/admin/products/${id}`, data);
  }

  async deleteProduct(id: string) {
    return this.delete(`/api/v1/shop/admin/products/${id}`);
  }

  async permanentlyDeleteProduct(id: string) {
    return this.delete(`/api/v1/shop/admin/products/${id}/permanent`);
  }

  async uploadProductImage(file: File) {
    const body = new FormData();
    body.append('file', file);
    const res = await this.client.post<{ url: string }>('/api/v1/uploads/products', body, {
      // Let the browser set multipart boundary (default JSON Content-Type breaks uploads)
      headers: { 'Content-Type': false as unknown as string },
    });
    return res.data;
  }

  async getCart() {
    return this.get<any>('/api/v1/shop/cart');
  }

  async upsertCart(product_id: string, quantity: number) {
    return this.put('/api/v1/shop/cart', { product_id, quantity });
  }

  async checkoutShop(payload: Record<string, unknown>) {
    return this.post<any>('/api/v1/shop/checkout', payload);
  }

  async submitShopUpiPayment(orderId: string, transactionId: string) {
    return this.post<any>(`/api/v1/shop/orders/${orderId}/submit-payment`, {
      transaction_id: transactionId,
    });
  }

  async getShopOrderPayment(orderId: string) {
    return this.get<any>(`/api/v1/shop/orders/${orderId}/payment`);
  }

  async getShopOrders() {
    return this.get<any[]>('/api/v1/shop/orders');
  }

  async getShopOrder(id: string) {
    return this.get<any>(`/api/v1/shop/orders/${id}`);
  }

  async getPoints() {
    return this.get<any>('/api/v1/shop/points');
  }

  async redeemPoints(points: number) {
    return this.post<any>('/api/v1/shop/points/redeem', { points });
  }

  async withdrawWallet(amountPaise: number) {
    return this.post('/api/v1/wallet/withdraw', { amount_paise: amountPaise });
  }

  async getMyProfile() {
    return this.get<any>('/api/v1/users/me');
  }

  async updateMyLocation(payload: Record<string, unknown>) {
    return this.put<any>('/api/v1/users/me/location', payload);
  }

  async searchLocations(q: string, limit = 8) {
    return this.get<{ items: any[] }>(
      `/api/v1/location/search?q=${encodeURIComponent(q)}&limit=${limit}`
    );
  }

  async reverseGeocode(latitude: number, longitude: number) {
    return this.post<any>('/api/v1/location/reverse', { latitude, longitude });
  }

  async getMyWithdrawals() {
    return this.get<any[]>('/api/v1/wallet/withdrawals');
  }

  async getAdminWithdrawals(status?: string, scope?: 'queue' | 'history') {
    return this.get<{ payout_mode?: string; payout_provider: string; items: any[] }>(
      '/api/v1/wallet/admin/withdrawals',
      {
        ...(status ? { status } : {}),
        ...(scope && scope !== 'queue' ? { scope } : {}),
      }
    );
  }

  async confirmWithdrawalPayment(id: string, utr?: string) {
    return this.post<{ status: string }>(`/api/v1/wallet/admin/withdrawals/${id}/confirm-payment`, {
      utr: utr?.trim() || null,
    });
  }

  async rejectWithdrawal(id: string, note?: string) {
    return this.post<{ status: string }>(`/api/v1/wallet/admin/withdrawals/${id}/reject`, {
      note: note || null,
    });
  }

  async getKycStatus() {
    return this.get<{
      kyc_status: string;
      pan_number?: string | null;
      aadhaar_number?: string | null;
      rejected_reason?: string | null;
      approved_at?: string | null;
      submitted_at?: string | null;
      editable: boolean;
    }>('/api/v1/users/me/kyc-status');
  }

  async getPaymentSettings() {
    return this.get<PaymentSettings>('/api/v1/admin/payment-settings');
  }

  async updatePaymentSettings(data: {
    upi_id: string;
    display_name: string;
    qr_code_url?: string | null;
    instructions: string;
  }) {
    return this.put<PaymentSettings>('/api/v1/admin/payment-settings', data);
  }

  async getAdminPayments(params?: {
    q?: string;
    status?: string;
    kind?: 'membership' | 'shop' | 'all';
    page?: number;
    page_size?: number;
  }) {
    return this.get<AdminPaymentList>('/api/v1/admin/payments', params);
  }

  async approveAdminPayment(id: string) {
    return this.patch(`/api/v1/admin/payments/${id}/approve`);
  }

  async rejectAdminPayment(id: string, reason: string) {
    return this.patch(`/api/v1/admin/payments/${id}/reject`, { reason });
  }

  async getAdminKyc(params?: { q?: string; status?: string; page?: number; page_size?: number }) {
    return this.get<KycListResponse>('/api/v1/admin/kyc', params);
  }

  async getAdminKycDetail(userId: string) {
    return this.get<KycRow>(`/api/v1/admin/kyc/${userId}`);
  }

  async approveKyc(userId: string) {
    return this.put<KycRow>(`/api/v1/admin/kyc/${userId}/approve`);
  }

  async rejectKyc(userId: string, reason: string) {
    return this.put<KycRow>(`/api/v1/admin/kyc/${userId}/reject`, { reason });
  }

  async resetKyc(userId: string) {
    return this.put<KycRow>(`/api/v1/admin/kyc/${userId}/reset`);
  }

  async getNotifications() {
    return this.get<{ unread_count: number; items: UserNotification[] }>('/api/v1/users/me/notifications');
  }

  async markNotificationRead(id: string) {
    return this.post<UserNotification>(`/api/v1/users/me/notifications/${id}/read`);
  }

  async markAllNotificationsRead() {
    return this.post<{ updated: number }>('/api/v1/users/me/notifications/read-all');
  }
}

export const api = new ApiClient();

export function roleHome(role: UserRole): string {
  return role === 'admin' ? '/admin' : '/user';
}
