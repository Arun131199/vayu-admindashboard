import { errorText, handleSessionExpired } from "./friendlyError";
const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? "";

export type ExamStatus = "DRAFT" | "LIVE" | "CLOSED";
export type PaymentStatus = "SUCCESS" | "PENDING" | "FAILED";
export type AttemptStatus = "NOT_STARTED" | "IN_PROGRESS" | "SUBMITTED" | "EXPIRED";

export interface ExamResponse {
    id: number;
    title: string;
    category: string;
    questionCount: number;
    uploadedQuestions: number;
    durationMinutes: number;
    price: number;
    startTime: string | null;
    endTime: string | null;
    status: ExamStatus;
    isDefaultForNewUsers: boolean;
    createdAt: string;
    /** Step 2 of job applications: free, never shown as the paid app test */
    jobTest?: boolean;
}

export interface ExamPayload {
    title: string;
    category: string;
    questionCount: number;
    durationMinutes: number;
    price: number;
    isDefaultForNewUsers: boolean;
    jobTest?: boolean;
}

export interface QuestionRow {
    question: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    correct: string;
    category: string;
    difficulty: string;
}

export interface ImportResult {
    imported: number;
    skipped: number;
    errors: string[];
}

export interface Participant {
    id: number;
    userId: number;
    userName: string;
    email: string | null;
    mobile: string | null;
    paymentId: string;
    profile: string | null;
    payment_status: PaymentStatus;
    attemptId: number | null;
    attemptStatus: AttemptStatus;
    score: number | null;
    totalQuestions: number | null;
    percentage: number | null;
    timeTakenSeconds: number | null;
    startedAt: string | null;
    submittedAt: string | null;
    couponCode: string | null;
    paidAt: string | null;
}

export interface ReviewQuestion {
    number: number;
    questionId: number;
    question: string;
    optionA: string;
    optionB: string;
    optionC: string;
    optionD: string;
    selected: string | null;
    correct: string;
    answered: boolean;
    isCorrect: boolean;
    category: string | null;
    difficulty: string | null;
}

export interface AttemptReview {
    attemptId: number;
    userId: number;
    userName: string;
    email: string | null;
    mobile: string | null;
    testTitle: string;
    status: AttemptStatus;
    score: number | null;
    totalQuestions: number | null;
    correctCount: number;
    wrongCount: number;
    unansweredCount: number;
    percentage: number | null;
    timeTakenSeconds: number | null;
    startedAt: string | null;
    submittedAt: string | null;
    couponCode: string | null;
    questions: ReviewQuestion[];
}

export interface PageResponse<T> {
    content: T[];
    page: number;
    size: number;
    totalElements: number;
    totalPages: number;
    first: boolean;
    last: boolean;
}

interface ApiEnvelope<T> {
    success: boolean;
    statusCode: number;
    message: string;
    data: T;
}

export function getErrorMessage(error: unknown): string {
    return errorText(error);
}

export function formatDuration(totalSeconds: number | null | undefined): string {
    if (totalSeconds === null || totalSeconds === undefined) return "-";
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
    return `${minutes}m ${seconds}s`;
}

export function formatDateTime(value: string | null | undefined): string {
    if (!value) return "-";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "-";
    return date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const token = localStorage.getItem("token");
    const response = await fetch(`${BASE_URL}${path}`, {
        ...init,
        headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...init?.headers,
        },
    });

    let body: unknown = null;
    try {
        body = await response.json();
    } catch {
        body = null;
    }

    const envelope =
        body !== null &&
        typeof body === "object" &&
        "success" in body &&
        "data" in body
            ? (body as ApiEnvelope<T>)
            : null;

    if (response.status === 401) handleSessionExpired();

    if (!response.ok || (envelope && envelope.success === false)) {
        const message = envelope?.message ?? (body as { message?: unknown } | null)?.message;
        throw new Error(errorText({ response: { status: response.status, data: { message } } }));
    }

    return (envelope ? envelope.data : body) as T;
}

const ADMIN = "/admin/mobile-tests";

export const createExam = (payload: ExamPayload) =>
    request<ExamResponse>(ADMIN, { method: "POST", body: JSON.stringify(payload) });

export const listExams = (page = 0, size = 100) =>
    request<PageResponse<ExamResponse>>(`${ADMIN}?page=${page}&size=${size}`);

export const listArchivedExams = (page = 0, size = 100) =>
    request<PageResponse<ExamResponse>>(`${ADMIN}/archived?page=${page}&size=${size}`);

// Archiving an exam also closes it; a restored exam stays CLOSED until reopened.
export const archiveExam = (id: number) =>
    request<null>(`${ADMIN}/${id}`, { method: "DELETE" });

export const restoreExam = (id: number) =>
    request<ExamResponse>(`${ADMIN}/${id}/restore`, { method: "PATCH" });

export const changeExamStatus =(id: number, status: ExamStatus) =>
    request<ExamResponse>(`${ADMIN}/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) });

export const importQuestions = (id: number, questions: QuestionRow[], replaceExisting: boolean) =>
    request<ImportResult>(`${ADMIN}/${id}/questions/import`, {
        method: "POST",
        body: JSON.stringify({ questions, replaceExisting }),
    });

export const listParticipants = (id: number, status?: PaymentStatus, page = 0, size = 50) =>
    request<PageResponse<Participant>>(
        `${ADMIN}/${id}/participants?page=${page}&size=${size}${status ? `&status=${status}` : ""}`
    );

export const getAttemptReview = (attemptId: number) =>
    request<AttemptReview>(`${ADMIN}/attempts/${attemptId}/review`);