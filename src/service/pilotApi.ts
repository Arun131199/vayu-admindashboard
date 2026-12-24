import api from "./api";

export type PilotStatus = "PENDING" | "APPROVED" | "REJECTED" | "SUSPENDED";
export type KycStatus = "NOT_SUBMITTED" | "SUBMITTED" | "VERIFIED" | "REJECTED";
export type TrainingStatus = "NOT_BOOKED" | "PAYMENT_PENDING" | "BOOKED" | "COMPLETED" | "FAILED";
export type DocumentType = "AADHAAR_FRONT" | "AADHAAR_BACK" | "DGCA_CERTIFICATE" | "PROFILE_PHOTO";

export interface PilotSpeciality {
  id: number;
  serviceId: string;
  serviceName: string;
  serviceImage: string | null;
}

export interface PilotRow {
  id: number;
  userId: number | null;
  fullName: string;
  mobile: string;
  email: string | null;
  profileImage: string | null;
  city: string | null;
  area: string | null;
  address: string | null;
  lat: number | null;
  lng: number | null;
  serviceRadiusKm: number | null;
  experienceYears: number | null;
  licenseNumber: string | null;
  droneModel: string | null;
  bio: string | null;
  status: PilotStatus;
  adminNote: string | null;
  online: boolean;
  rating: number;
  ratingCount: number;
  completedJobs: number;
  specialities: PilotSpeciality[];
  locationUpdatedAt: string | null;
  createdAt: string;
  emailVerified: boolean | null;
  kycStatus: KycStatus | null;
  kycNote: string | null;
  trainingStatus: TrainingStatus | null;
  trainingSessionTitle: string | null;
  trainingStartsAt: string | null;
  trainingAmountPaid: number | null;
  assessmentScore: number | null;
  documentsUploaded: number;
}

export interface PilotDocument {
  type: DocumentType;
  uploaded: boolean;
  fileName: string | null;
  contentType: string | null;
  uploadedAt: string | null;
  viewUrl: string | null;
}

export interface ServicePilotCount {
  serviceId: number;
  serviceName: string;
  approved: number;
  pending: number;
  online: number;
}

export interface TrainingSession {
  id: number;
  title: string;
  description: string | null;
  startsAt: string;
  venue: string | null;
  fee: number;
  seatsLeft: number;
}

export interface TrainingSessionInput {
  title: string;
  description?: string;
  startsAt: string; // "2026-12-12T10:00:00"
  venue?: string;
  fee: number;
  capacity?: number;
  active?: boolean;
}

export const getPilots = async (params: { status?: PilotStatus; serviceId?: number } = {}): Promise<PilotRow[]> => {
  const res = await api.get("/v1/admin/pilots", { params });
  return res.data?.data ?? [];
};

export const getPilotCountsByService = async (): Promise<ServicePilotCount[]> => {
  const res = await api.get("/v1/admin/pilots/by-service");
  return res.data?.data ?? [];
};

export const getPilot = async (id: number): Promise<PilotRow> => {
  const res = await api.get(`/v1/admin/pilots/${id}`);
  return res.data?.data;
};

/** Aadhaar / DGCA / photo: viewUrl 15 nimisham mattum valid. */
export const getPilotDocuments = async (id: number): Promise<PilotDocument[]> => {
  const res = await api.get(`/v1/admin/pilots/${id}/documents`);
  return res.data?.data ?? [];
};

export const reviewPilotKyc = async (id: number, status: "VERIFIED" | "REJECTED", note?: string): Promise<PilotRow> => {
  const res = await api.patch(`/v1/admin/pilots/${id}/kyc`, { status, note });
  return res.data?.data;
};

export const savePilotTrainingResult = async (id: number, result: "COMPLETED" | "FAILED", score?: number): Promise<PilotRow> => {
  const res = await api.patch(`/v1/admin/pilots/${id}/training`, { result, score });
  return res.data?.data;
};

export const updatePilotStatus = async (id: number, status: PilotStatus, note?: string): Promise<PilotRow> => {
  const res = await api.patch(`/v1/admin/pilots/${id}/status`, { status, note });
  return res.data?.data;
};

export const updatePilotSpecialities = async (id: number, serviceIds: number[]): Promise<PilotRow> => {
  const res = await api.put(`/v1/admin/pilots/${id}/specialities`, { serviceIds });
  return res.data?.data;
};

export const getTrainingSessions = async (): Promise<TrainingSession[]> => {
  const res = await api.get("/v1/admin/pilot-training-sessions");
  return res.data?.data ?? [];
};

export const createTrainingSession = async (body: TrainingSessionInput): Promise<TrainingSession> => {
  const res = await api.post("/v1/admin/pilot-training-sessions", body);
  return res.data?.data;
};


// ---------------- Drone UIN + pilot overview (admin view page) ----------------

export type DroneUinStatus = "NOT_SUBMITTED" | "SUBMITTED" | "VERIFIED" | "REJECTED";
export type PilotJobStatus = "ASSIGNED" | "ARRIVED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export interface DroneInfo {
  droneModel: string | null;
  droneUin: string | null;
  uinStatus: DroneUinStatus;
  uinNote: string | null;
  submittedAt: string | null;
  verifiedAt: string | null;
}

export interface AdminJobItem {
  id: number;
  bookingCode: string;
  serviceName: string;
  packageName: string | null;
  bookingDate: string | null;
  slotTime: string | null;
  customerName: string | null;
  address: string | null;
  jobStatus: PilotJobStatus;
  payout: number | null;
  assignedAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
}

export interface AdminReviewItem {
  bookingId: number;
  bookingCode: string | null;
  serviceName: string | null;
  personName: string | null;
  rating: number;
  tags: string[];
  comment: string | null;
  createdAt: string;
}

export interface JobPhoto {
  id: number;
  stage: "BEFORE" | "AFTER";
  /** Works for 12 hours */
  url: string | null;
  takenAt: string;
}

export interface JobWork {
  jobStatus: PilotJobStatus | null;
  /** id is null when the pilot deleted the account */
  pilot: {
    id: number | null;
    name: string | null;
    mobile: string | null;
    photo: string | null;
    city: string | null;
    experienceYears: number | null;
    rating: number | null;
    ratingCount: number | null;
    completedJobs: number | null;
    droneModel: string | null;
    droneUin: string | null;
    droneUinVerified: boolean;
  } | null;
  assignedAt: string | null;
  arrivedAt: string | null;
  arrivalDistanceM: number | null;
  arrivalNote: string | null;
  checklistAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  photos: JobPhoto[];
}

export const getJobWork = async (bookingId: number): Promise<JobWork> => {
  const res = await api.get(`/v1/admin/service-enrollments/${bookingId}/work`);
  return res.data?.data;
};

export interface AdminCancelItem {
  id: number;
  bookingCode: string | null;
  serviceName: string | null;
  bookingDate: string | null;
  slotTime: string | null;
  reason: string;
  cancelledAt: string;
}

export interface PilotOverview {
  drone: DroneInfo;
  currentJob: AdminJobItem | null;
  upcomingJobs: AdminJobItem[];
  recentCompleted: AdminJobItem[];
  completedJobs: number;
  cancelledJobs: number;
  totalAssigned: number;
  totalEarnings: number;
  rating: number | null;
  ratingCount: number | null;
  /** Customers, indha pilot ku kudutha reviews */
  reviewsReceived: AdminReviewItem[];
  /** Indha pilot, customers ku kudutha reviews */
  reviewsGiven: AdminReviewItem[];
  /** Jobs this pilot accepted and then gave back. Missing on an older backend. */
  pilotCancelled?: AdminCancelItem[];
}

export const getPilotOverview = async (id: number): Promise<PilotOverview> => {
  const res = await api.get(`/v1/admin/pilots/${id}/overview`);
  return res.data?.data;
};

export const reviewPilotUin = async (id: number, status: "VERIFIED" | "REJECTED", note?: string): Promise<DroneInfo> => {
  const res = await api.patch(`/v1/admin/pilots/${id}/uin`, { status, note });
  return res.data?.data;
};

// ---------------- Pilot payouts (RazorpayX weekly) ----------------

export type PayoutMethod = "BANK" | "UPI";
export type PayoutAccountStatus = "PENDING_REVIEW" | "VERIFIED" | "REJECTED";
export type PayoutStatus = "PROCESSING" | "PAID" | "FAILED" | "REVERSED";

export interface AdminPayoutAccount {
  pilotId: number;
  method: PayoutMethod;
  accountHolderName: string | null;
  accountNumber: string | null;
  ifsc: string | null;
  upiId: string | null;
  pan: string | null;
  status: PayoutAccountStatus;
  note: string | null;
  linkedToRazorpay: boolean;
  submittedAt: string | null;
  verifiedAt: string | null;
}

export interface AdminPayoutItem {
  id: number;
  pilotId: number;
  pilotName: string;
  pilotMobile: string | null;
  amount: number;
  jobCount: number;
  status: PayoutStatus;
  destination: string | null;
  rzpPayoutId: string | null;
  utr: string | null;
  failureReason: string | null;
  runType: string | null;
  createdAt: string;
  paidAt: string | null;
}

export interface AdminDueItem {
  pilotId: number;
  pilotName: string;
  pilotMobile: string | null;
  unpaidAmount: number;
  unpaidJobs: number;
  accountStatus: PayoutAccountStatus | null;
  payable: boolean;
}

export interface AdminPayoutBoard {
  razorpayxEnabled: boolean;
  nextRunAt: string;
  due: AdminDueItem[];
  payouts: AdminPayoutItem[];
  pendingAccounts: AdminPayoutAccount[];
}

export interface PayoutRunResult {
  paidPilots: number;
  skippedPilots: number;
  failedPilots: number;
  totalAmount: number;
  messages: string[];
}

export const getPilotPayoutAccount = async (pilotId: number): Promise<AdminPayoutAccount | null> => {
  const res = await api.get(`/v1/admin/pilots/${pilotId}/payout-account`);
  return res.data?.data ?? null;
};

export const reviewPilotPayoutAccount = async (
  pilotId: number,
  status: "VERIFIED" | "REJECTED",
  note?: string
): Promise<AdminPayoutAccount> => {
  const res = await api.patch(`/v1/admin/pilots/${pilotId}/payout-account`, { status, note });
  return res.data?.data;
};

export const getPilotPayoutBoard = async (status?: PayoutStatus): Promise<AdminPayoutBoard> => {
  const res = await api.get("/v1/admin/pilot-payouts", { params: status ? { status } : {} });
  return res.data?.data;
};

export const runPilotPayouts = async (pilotId?: number): Promise<PayoutRunResult> => {
  const res = await api.post("/v1/admin/pilot-payouts/run", null, { params: pilotId ? { pilotId } : {} });
  return res.data?.data;
};

export const syncPilotPayout = async (payoutId: number): Promise<AdminPayoutBoard> => {
  const res = await api.post(`/v1/admin/pilot-payouts/${payoutId}/sync`);
  return res.data?.data;
};

// ---------------- Weekly bonus targets ----------------

/** Finish this many jobs in a week (Monday to Sunday) and get this extra amount. */
export interface BonusRule {
  id: number;
  jobs: number;
  amount: number;
}

export const getBonusRules = async (): Promise<BonusRule[]> => {
  const res = await api.get("/v1/admin/pilots/bonus-rules");
  return res.data?.data ?? [];
};

/** Saving the same number of jobs again changes its amount. */
export const saveBonusRule = async (jobs: number, amount: number): Promise<void> => {
  await api.post("/v1/admin/pilots/bonus-rules", { jobs, amount });
};

export const deleteBonusRule = async (id: number): Promise<void> => {
  await api.delete(`/v1/admin/pilots/bonus-rules/${id}`);
};

// ---------------- Pilot app crashes ----------------

export interface AppErrorGroup {
  id: number;
  message: string;
  stack: string | null;
  screen: string | null;
  fatal: boolean;
  count: number;
  pilots: string[];
  appVersions: string[];
  devices: string[];
  lastAt: string;
}

export const getPilotAppErrors = async (): Promise<AppErrorGroup[]> => {
  const res = await api.get("/v1/admin/pilots/app-errors");
  return res.data?.data ?? [];
};
