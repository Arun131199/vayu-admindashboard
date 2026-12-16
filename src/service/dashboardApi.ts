import api from "./api";

export interface MonthlyCount {
  month: string;
  count: number;
}

export interface RecentBookingRow {
  id: number;
  bookingId: string;
  name: string;
  service: string;
  status: string;
  createdAt: string;
}

export interface RecentEnquiryRow {
  id: number;
  enquiryId: string;
  name: string;
  email: string;
  status: string;
  createdAt: string;
}

export interface DashboardOverview {
  activeBookings: number;
  totalUsers: number;
  coursesEnrolledTotal: number;
  studentsTrainedTotal: number;
  coursesEnrolledMonthly: MonthlyCount[];
  studentsTrainedMonthly: MonthlyCount[];
  bookingStatusBreakdown: Record<string, number>;
  recentBookings: RecentBookingRow[];
  recentEnquiries: RecentEnquiryRow[];
}

export const getDashboardOverview = async (): Promise<DashboardOverview | null> => {
  const res = await api.get("v1/dashboard/overview");
  return res.data?.data ?? null;
};

export interface CountItem {
  key: string;
  count: number;
}

export interface DashboardProduct {
  id: number;
  name: string;
  image: string | null;
  stock: number;
  sold: number;
}

/** Lists are empty (and sales / pilots null) when the user has no permission for that module. */
export interface DashboardInsights {
  sales: {
    thisMonth: number;
    lastMonth: number;
    months: string[];
    series: { key: string; values: number[] }[];
  } | null;
  attention: CountItem[];
  topProducts: DashboardProduct[];
  lowStock: DashboardProduct[];
  upcomingBatches: { id: number; type: "RPC" | "COURSE"; name: string; date: string; booked: number; capacity: number }[];
  recentOrders: {
    id: number;
    orderId: string;
    customer: string;
    amount: number;
    status: string;
    paymentType: string | null;
    orderedAt: string;
  }[];
  pilots: { approved: number; online: number; onJob: number } | null;
}

export const getDashboardInsights = async (): Promise<DashboardInsights | null> => {
  const res = await api.get("v1/dashboard/insights");
  return res.data?.data ?? null;
};

/** Dates are yyyy-mm-dd and both are included. total is null when the user can't see any sales. */
export interface DashboardPeriod {
  from: string;
  to: string;
  total: number | null;
  sales: { key: string; amount: number }[];
  counts: CountItem[];
}

export const getDashboardPeriod = async (from: string, to: string): Promise<DashboardPeriod | null> => {
  const res = await api.get("v1/dashboard/insights/period", { params: { from, to } });
  return res.data?.data ?? null;
};
