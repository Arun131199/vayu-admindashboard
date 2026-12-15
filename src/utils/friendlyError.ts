import { toast } from "sonner";

// Single place that turns any failure into a sentence an admin can act on.
// Raw text (status codes, stack traces, SQL, "Network Error") is only logged to the console.

const NETWORK = "Could not reach the server. Please check your internet connection and try again";
const DEFAULT = "Something went wrong. Please try again";

const BY_STATUS: Record<number, string> = {
    401: "Your session has expired. Please log in again",
    403: "You do not have permission to do this. Please contact your admin",
    413: "The file is too large. Please choose a smaller file",
    429: "Too many tries. Please wait a moment and try again",
    502: "The server is not available right now. Please try again in a moment",
    503: "The server is not available right now. Please try again in a moment",
    504: "The server is taking too long. Please try again in a moment",
};

const TECHNICAL =
    /exception|\b(java|jakarta|org|com)\.[a-z]|\bsql\b|jdbc|hibernate|constraint|\bnull\b|undefined|status code|network error|failed to fetch|unexpected token|json|https?:\/\/|[{}<>]/i;

export const isReadable = (message: unknown): message is string =>
    typeof message === "string" && message.trim() !== "" && message.length <= 300 && !TECHNICAL.test(message);

interface HttpErrorLike {
    name?: string;
    message?: string;
    code?: string;
    isAxiosError?: boolean;
    response?: { status?: number; data?: { message?: unknown } };
}

export function errorStatus(error: unknown): number | undefined {
    return (error as HttpErrorLike | null)?.response?.status;
}

export function errorText(error: unknown, fallback: string = DEFAULT): string {
    const e = (error ?? {}) as HttpErrorLike;

    if (e.response) {
        const message = e.response.data?.message;
        if (isReadable(message)) return message;
        return BY_STATUS[e.response.status ?? 0] ?? fallback;
    }
    if (e.isAxiosError || (error instanceof TypeError && /fetch|network/i.test(error.message))) return NETWORK;
    // Our own `throw new Error("…")`; programming errors (TypeError, …) keep the fallback.
    if (error instanceof Error && error.name === "Error" && isReadable(error.message)) return error.message;
    return fallback;
}

/** For background loads: log it and tell the admin once. A section the role may not see stays quiet. */
export function reportLoadError(error: unknown, fallback: string) {
    console.error(fallback, error);
    const status = errorStatus(error);
    if (status === 401 || status === 403) return;
    const text = errorText(error, fallback);
    toast.error(text, { id: text });
}

let expiring = false;

/** A rejected token cannot recover: clear it and go to the login page. */
export function handleSessionExpired() {
    if (expiring || !localStorage.getItem("token")) return;
    expiring = true;
    ["isAuthenticated", "user", "token", "permissions", "role", "employeeId"].forEach((key) => localStorage.removeItem(key));
    toast.error(BY_STATUS[401], { id: "session-expired" });
    setTimeout(() => window.location.assign("/login"), 1500);
}

export interface ImportSummary {
    successCount: number;
    failedCount: number;
    errors: { rowNumber: number; reason: string }[];
}

/** Import endpoints answer 200 even when some rows failed; accepts the envelope or its data. */
export function readImportSummary(result: unknown): ImportSummary | null {
    const outer = result as { data?: unknown } | null | undefined;
    const body = (outer?.data && typeof outer.data === "object" ? outer.data : outer) as Partial<ImportSummary> | null | undefined;
    if (!body || typeof body.failedCount !== "number") return null;
    return { successCount: body.successCount ?? 0, failedCount: body.failedCount, errors: body.errors ?? [] };
}
