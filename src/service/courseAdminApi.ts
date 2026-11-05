
import api from "./api";

export interface CourseAdminEnrollment {
  id?: number;
  enrollmentId?: string;
  fullName?: string;
  email?: string;
  mobile?: string;
  courseName?: string;
  course?: { courseName?: string };
  batchSlot?: {
    id?: number;
    batchName?: string;
    batchDate?: string;
  };
  status?: string;
  paymentStatus?: string;
  paymentId?: string;
  paymentReference?: string;
  razorpayOrderId?: string;
  amount?: number;
}

export interface CourseAdminBatch {
  id?: number;
  courseName?: string;
  batchName?: string;
  batchDate?: string;
  maxStudents?: number;
  bookedStudents?: number;
  availableSeats?: number;
}


export interface GenerateCourseBatchesPayload {
  courseId: number;
  startDate: string;
  endDate: string;
  days: string[];
  maxStudents: number;
}

function getData<T>(response: { data: any }): T {
  const body = response.data;

  if (body?.success === false) {
    throw new Error(body.message || "Request failed");
  }

  return body?.data ?? body;
}

export const courseAdminApi = {
  async getEnrollments(): Promise<CourseAdminEnrollment[]> {
    const response = await api.get("v1/courses/enrollments");
    const data = getData<any>(response);

    return Array.isArray(data) ? data : data?.content ?? [];
  },

  async getBatches(): Promise<CourseAdminBatch[]> {
    const response = await api.get("admin/course-batches");
    const data = getData<any>(response);

    return Array.isArray(data) ? data : data?.content ?? [];
  },

  async getPayments(): Promise<CourseAdminEnrollment[]> {
    // Until the backend provides a dedicated payment-list endpoint.
    return this.getEnrollments();
  },

  
async generateBatches(payload: GenerateCourseBatchesPayload) {
  const response = await api.post(
    "admin/course-batches/generate",
    payload
  );

  return getData<any>(response);
},

};

export async function getCourseEnrollments() {
  const response = await api.get("v1/courses/enrollments");
  const body = response.data;

  if (body?.success === false) {
    throw new Error(body.message || "Failed to load enrollments");
  }

  const data = body?.data ?? body;
  return Array.isArray(data) ? data : data?.content ?? [];
}

export async function getCourseBatches() {
  const response = await api.get("admin/course-batches");
  const body = response.data;

  if (body?.success === false) {
    throw new Error(body.message || "Failed to load batches");
  }

  const data = body?.data ?? body;
  return Array.isArray(data) ? data : data?.content ?? [];
}


