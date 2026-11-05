import axios from "axios";
import api from "./api";

export type CourseSlotStatus = "AVAILABLE" | "FULL";
export type CoursePaymentStatus = "PENDING" | "SUCCESS" | "FAILED" | "REFUNDED";

export interface CourseBatch {
    id: number;
    courseId: number;
    courseName: string;
    batchName: string; 
    startDate: string; 
    batchDay: string; 
    maxStudents: number;
    bookedStudents: number;
    availableSeats: number;
    status: CourseSlotStatus;
    past: boolean;
}

export interface CourseBatchStudent {
    enrollmentDbId: number;
    enrollmentId: string;
    fullName: string;
    email: string;
    mobile: string;
    paymentStatus: CoursePaymentStatus;
    enrollmentStatus: string | null;
    onHold: boolean;
}

export interface CourseBatchDetail {
    batch: CourseBatch;
    students: CourseBatchStudent[];
}

export type WeekDay =
    | "MONDAY"
    | "TUESDAY"
    | "WEDNESDAY"
    | "THURSDAY"
    | "FRIDAY"
    | "SATURDAY"
    | "SUNDAY";

export interface GenerateCourseBatchPayload {
    courseId: number;
    startDate: string;
    endDate: string;
    days: WeekDay[];
    maxStudents: number;
}

export interface GenerateCourseBatchResult {
    created: number;
    skipped: number;
    createdDates: string[];
}

const BASE = "admin/course-batches";

export const getCourseBatchErrorMessage = (err: unknown, fallback = "Something went wrong"): string => {
    if (axios.isAxiosError(err)) {
        const data = err.response?.data as { message?: string } | undefined;
        return data?.message ?? err.message ?? fallback;
    }
    return fallback;
};

export const getCourseBatches = async (courseId?: number): Promise<CourseBatch[]> => {
    const res = await api.get(BASE, { params: courseId ? { courseId } : undefined });
    return res.data?.data ?? [];
};

export const getCourseBatchDetail = async (id: number): Promise<CourseBatchDetail | null> => {
    const res = await api.get(`${BASE}/${id}`);
    return res.data?.data ?? null;
};

// Paid students of a course who do not have a batch yet
export const getUnassignedCourseStudents = async (courseId: number): Promise<CourseBatchStudent[]> => {
    const res = await api.get(`${BASE}/unassigned`, { params: { courseId } });
    return res.data?.data ?? [];
};

export const searchAssignableCourseStudents = async (
    courseId: number,
    query: string
): Promise<CourseBatchStudent[]> => {
    const res = await api.get(`${BASE}/students/search`, { params: { courseId, q: query } });
    return res.data?.data ?? [];
};

export const generateCourseBatches = async (
    payload: GenerateCourseBatchPayload
): Promise<GenerateCourseBatchResult> => {
    const res = await api.post(`${BASE}/generate`, payload);
    return res.data?.data;
};

export const createCourseBatch = async (
    courseId: number,
    startDate: string,
    maxStudents: number
): Promise<CourseBatch> => {
    const res = await api.post(BASE, { courseId, startDate, maxStudents });
    return res.data?.data;
};

export const updateCourseBatchSeats = async (id: number, maxStudents: number): Promise<CourseBatch> => {
    const res = await api.patch(`${BASE}/${id}/seats`, { maxStudents });
    return res.data?.data;
};

export const deleteCourseBatch = async (id: number) => {
    const res = await api.delete(`${BASE}/${id}`);
    return res.data;
};

export const assignStudentToCourseBatch = async (batchId: number, enrollmentDbId: number) => {
    const res = await api.patch(`${BASE}/${batchId}/assign`, { enrollmentDbId });
    return res.data;
};

export const removeStudentFromCourseBatch = async (batchId: number, enrollmentDbId: number) => {
    const res = await api.patch(`${BASE}/${batchId}/remove`, { enrollmentDbId });
    return res.data;
};