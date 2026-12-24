import api from "./api";

export type CouponTarget = "RPC" | "COURSE" | "SERVICE" | "PRODUCT";
export type DiscountType = "PERCENT" | "FLAT";

export const TARGET_LABELS: Record<CouponTarget, string> = {
  RPC: "RPC",
  COURSE: "Course",
  SERVICE: "Service",
  PRODUCT: "Product",
};

/** A coupon code staff made in Razorpay and added here. The server works out the price from it. */
export interface PromoCoupon {
  id: number;
  code: string;
  title: string;
  description?: string | null;
  discountType: DiscountType;
  discountValue: number;
  /** Percent coupons only: largest discount in rupees. */
  maxDiscount?: number | null;
  minAmount?: number | null;
  appliesTo: CouponTarget[];
  /** Shown in the app's first-time popup. Only one coupon at a time. */
  welcomeOffer: boolean;
  /** Popup only for users who sign up after it was made the welcome offer. */
  newUsersOnly: boolean;
  /** In the offer banner on the app's Home screen, seen by everyone. */
  showOnHome: boolean;
  active: boolean;
  startsAt?: string | null;
  expiresAt?: string | null;
  usageLimit?: number | null;
  perUserLimit: number;
  razorpayRef?: string | null;
  usedCount: number;
  createdBy?: string | null;
  createdAt?: string | null;
}

export type PromoCouponInput = Omit<PromoCoupon, "id" | "usedCount" | "createdBy" | "createdAt">;

/** One paid use of a coupon. */
export interface CouponRedemption {
  id: number;
  code: string;
  target: CouponTarget;
  referenceId?: string | null;
  razorpayOrderId?: string | null;
  paymentId?: string | null;
  userId?: number | null;
  userName?: string | null;
  userMobile?: string | null;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  usedAt?: string | null;
}

const BASE = "admin/promo-coupons";

export const listPromoCoupons = async (): Promise<PromoCoupon[]> =>
  (await api.get(BASE)).data?.data ?? [];

export const createPromoCoupon = async (body: PromoCouponInput): Promise<PromoCoupon> =>
  (await api.post(BASE, body)).data?.data;

export const updatePromoCoupon = async (id: number, body: PromoCouponInput): Promise<PromoCoupon> =>
  (await api.put(`${BASE}/${id}`, body)).data?.data;

export const deletePromoCoupon = async (id: number): Promise<void> => {
  await api.delete(`${BASE}/${id}`);
};

export const listCouponUsage = async (): Promise<CouponRedemption[]> =>
  (await api.get(`${BASE}/usage`)).data?.data ?? [];

/** The coupon used on one booking / order, by its id or its Razorpay order / payment id. */
export const lookupCouponUsage = async (ref?: string | null, pay?: string | null): Promise<CouponRedemption | null> => {
  if (!ref && !pay) return null;
  const params: Record<string, string> = {};
  if (ref) params.ref = ref;
  if (pay) params.pay = pay;
  return (await api.get(`${BASE}/usage/lookup`, { params })).data?.data ?? null;
};

/** Each user's first coupon use, keyed by user id. */
export const firstCouponUse = async (userIds: number[]): Promise<Record<string, CouponRedemption>> => {
  if (userIds.length === 0) return {};
  return (await api.get(`${BASE}/first-use`, { params: { userIds: userIds.join(",") } })).data?.data ?? {};
};

export const rupees = (v?: number | null) => `₹${Number(v ?? 0).toLocaleString("en-IN")}`;

export const discountLabel = (c: Pick<PromoCoupon, "discountType" | "discountValue" | "maxDiscount">) =>
  c.discountType === "PERCENT"
    ? `${Number(c.discountValue)}% off${c.maxDiscount ? ` (up to ${rupees(c.maxDiscount)})` : ""}`
    : `${rupees(c.discountValue)} off`;
