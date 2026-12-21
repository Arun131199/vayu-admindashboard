import { errorText } from "../utils/friendlyError";
import api from "./api";


export type SlotStatus = "AVAILABLE" | "FULL";
export type PaymentStatus = "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";
export type BatchDay = "MONDAY" | "TUESDAY" | "WEDNESDAY" | "THURSDAY" | "FRIDAY" | "SATURDAY" | "SUNDAY";

export interface RpcBatch {
  id: number;
  rptoId: number | null;
  rptoName: string | null;
  batchDate: string; 
  batchName: string;
  maxStudents: number;
  bookedStudents: number;
  availableSeats: number;
  status: SlotStatus;
  past: boolean;
}

export interface RpcBatchStudent {
  rpcEnrollId: number;
  totalFee: number | null;
  amountPaid: number | null;
  /** What a confirmed student still has to pay. */
  balance: number;
  enrollmentId: string;
  username: string;
  email: string;
  mobile: string;
  paymentStatus: PaymentStatus;
  enrollmentStatus: string | null;
  onHold: boolean;
}

export interface RpcBatchDetail {
  batch: RpcBatch;
  students: RpcBatchStudent[];
}

export interface GenerateBatchPayload {
  rptoId: number;
  startDate: string;
  endDate: string;
  days: BatchDay[];
  maxStudents: number;
}

export interface GenerateBatchResult {
  created: number;
  skipped: number;
  createdDates: string[];
}

const BASE = "admin/rpc/batches";

export const getErrorMessage = (err: unknown, fallback = "Something went wrong"): string => errorText(err, fallback);

export const getRpcBatches = async (rptoId: number): Promise<RpcBatch[]> => {
  const res = await api.get(BASE, { params: { rptoId } });
  return res.data?.data ?? [];
};

export const getRpcBatchDetail = async (id: number): Promise<RpcBatchDetail | null> => {
  const res = await api.get(`${BASE}/${id}`);
  return res.data?.data ?? null;
};

export const getUnassignedRpcStudents = async (): Promise<RpcBatchStudent[]> => {
  const res = await api.get(`${BASE}/unassigned`);
  return res.data?.data ?? [];
};

export const searchAssignableRpcStudents = async (query: string): Promise<RpcBatchStudent[]> => {
  const res = await api.get(`${BASE}/students/search`, { params: { q: query } });
  return res.data?.data ?? [];
};

export const generateRpcBatches = async (payload: GenerateBatchPayload): Promise<GenerateBatchResult> => {
  const res = await api.post(`${BASE}/generate`, payload);
  return res.data?.data;
};

export const createRpcBatch = async (rptoId: number, batchDate: string, maxStudents: number): Promise<RpcBatch> => {
  const res = await api.post(BASE, { rptoId, batchDate, maxStudents });
  return res.data?.data;
};

export const updateRpcBatchSeats = async (id: number, maxStudents: number): Promise<RpcBatch> => {
  const res = await api.patch(`${BASE}/${id}/seats`, { maxStudents });
  return res.data?.data;
};

export const deleteRpcBatch = async (id: number) => {
  const res = await api.delete(`${BASE}/${id}`);
  return res.data;
};

export const assignStudentToRpcBatch = async (batchId: number, rpcEnrollId: number) => {
  const res = await api.patch(`${BASE}/${batchId}/assign`, { rpcEnrollId });
  return res.data;
};

export const removeStudentFromRpcBatch = async (batchId: number, rpcEnrollId: number) => {
  const res = await api.patch(`${BASE}/${batchId}/remove`, { rpcEnrollId });
  return res.data;
};


export interface WalkInPayload {
  username: string;
  mobile: string;
  paymentStatus: "SUCCESS" | "PENDING";
  /** Rupees collected now. Left out: the full fee. */
  amountPaid?: number;
  paymentNote?: string;
  email?: string;
  age?: string;
  gender?: string;
  address?: string;
  city?: string;
  state?: string;
  postalCode?: string;
}

export const addWalkInRpcStudent = async (batchId: number, payload: WalkInPayload) => {
  const res = await api.post(`${BASE}/${batchId}/walk-in`, payload);
  return res.data;
};

export const markRpcStudentPaid = async (batchId: number, rpcEnrollId: number, amount?: number, paymentNote?: string) => {
  const res = await api.patch(`${BASE}/${batchId}/mark-paid`, { rpcEnrollId, amount, paymentNote });
  return res.data;
};