import api from "./api";
import type { ServiceEnrollmentRow } from "./serviceEnrollmentApi";

export type EnrollmentStatus = "PENDING" | "REJECTED" | "UNDER_REVIEW" | "PAYMENT_APPROVED" | "PAYMENT_PENDING" | "ENROLLED" | "COMPLETED" | "DROPPED";

export interface AssignedEmployee {
  id: number;
  name: string;
  email: string;
}

export interface RpcBatchSlot {
    id: number;
    batchDate: string;
    batchDay: string;
    maxStudents: number;
    bookedStudents: number;
    status: string;
    createdAt?: string;
    updatedAt?: string;
}

export interface RpcEnquiryRow {
    id: number;
    enrollmentId: string;

    username: string;
    email: string;
    mobile: string;

    age: string;
    gender: string;

    address: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;

    status: string;
    createdAt: string;
    updatedAt?: string;

    adminNotes?: string | null;

    batchSlot?: RpcBatchSlot | null;

    // Payment
    paymentStatus?: string;
    razorpayOrderId?: string | null;
    razorpayPaymentId?: string | null;
    razorpaySignature?: string | null;

    // Documents
    tenthMarksheetUrl?: string | null;
    aadhaarCardUrl?: string | null;
    passportUrl?: string | null;

    assignedTo?: AssignedEmployee | null;

    assignedAt?: string | null;
}

export interface RemarkRow {
  id: number;
  remark: string;
  employeeId: number;
  employeeName: string;
  createdAt: string;
}

export const getAllRpcEnquiries = async (): Promise<RpcEnquiryRow[]> => {
  const res = await api.get("v1/rpce-enroll");
  return res.data?.data ?? [];
};

export const updateRpcStatus = async (id: number, status: EnrollmentStatus, remarks?: string) => {
  const res = await api.patch(`v1/rpce-enroll/${id}/status`, { status, remarks });
  return res.data;
};

export const getServiceEnrollmentById = async (id: number): Promise<ServiceEnrollmentRow | null> => {
  const res = await api.get(`v1/service-enrollments/${id}`);
  return res.data?.data ?? null;
};

export const getRpcById = async (id: number): Promise<RpcEnquiryRow | null> => {
  const res = await api.get(`v1/rpce-enroll/${id}`);
  return res.data?.data ?? null;
};

/** The uploaded documents of one enrollment. The files are private, so they come through the backend. */
export const rpcDocuments = (row: RpcEnquiryRow) =>
  [
    { label: "10th Marksheet", type: "tenth-marksheet", url: row.tenthMarksheetUrl },
    { label: "Aadhaar", type: "aadhaar", url: row.aadhaarCardUrl },
    { label: "Passport", type: "passport", url: row.passportUrl },
  ]
    .filter((doc) => doc.url)
    .map(({ label, type }) => ({
      label,
      load: async (signal: AbortSignal): Promise<Blob> =>
        (await api.get(`v1/rpce-enroll/${row.id}/documents/${type}`, { responseType: "blob", signal })).data,
    }));

/** True when a document still opens for anyone who has its link. */
export const hasPublicDocument = (row: RpcEnquiryRow) =>
  [row.tenthMarksheetUrl, row.aadhaarCardUrl, row.passportUrl].some((url) => url?.includes("/raw/upload/"));

export const makeRpcDocumentsPrivate = async () => {
  const total = { changed: 0, failed: 0 };
  let afterId = 0;
  for (;;) {
    const res = await api.post("v1/rpce-enroll/documents/make-private", null, { params: { afterId } });
    const { changed, failed, lastId, done } = res.data.data;
    total.changed += changed;
    total.failed += failed;
    if (done) return total;
    afterId = lastId;
  }
};

export const exportRpcEnquiries = async (exportType: "EXCEL" | "PDF" | "CSV", enrollmentIds?: string[]) => {
  const res = await api.post(
    "v1/rpce-enroll/export",
    { exportType, enrollmentId: enrollmentIds && enrollmentIds.length > 0 ? enrollmentIds : undefined },
    { responseType: "blob" }
  );
  const extensionMap: Record<string, string> = { EXCEL: "xlsx", PDF: "pdf", CSV: "csv" };
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", `rpc_enrollments_report.${extensionMap[exportType]}`);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

export const importRpcEnquiries = async (file: File) => {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post("v1/rpce-enroll/import", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const downloadRpcImportTemplate = async () => {
  const res = await api.get("v1/rpce-enroll/import/download-template?type=csv", { responseType: "blob" });
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", "rpc_import_template.csv");
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};

// ===== NEW: Lead assignment & remarks =====

export const assignRpcLead = async (id: number, employeeId: number) => {
  const res = await api.patch(`v1/rpce-enroll/${id}/assign`, { employeeId });
  return res.data;
};

export const addRpcRemark = async (id: number, remark: string) => {
  const res = await api.post(`v1/rpce-enroll/${id}/remarks`, { remark });
  return res.data;
};

export const getRpcRemarks = async (id: number): Promise<RemarkRow[]> => {
  const res = await api.get(`v1/rpce-enroll/${id}/remarks`);
  return res.data?.data ?? [];
};

export const getMyAssignedLeads = async (): Promise<RpcEnquiryRow[]> => {
  const res = await api.get("v1/rpce-enroll/my-leads");
  return res.data?.data ?? [];
};

