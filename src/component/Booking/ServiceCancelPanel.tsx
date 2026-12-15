import { errorText } from "../../utils/friendlyError";
import { useState } from "react";
import { Ban, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { retryServiceRefund, type RefundStatus, type ServiceEnrollmentRow } from "../../service/serviceEnrollmentApi";

const REFUND_STYLE: Record<RefundStatus, { label: string; cls: string }> = {
    PENDING: { label: "Refund pending", cls: "bg-amber-100 text-amber-800" },
    PROCESSED: { label: "Refunded", cls: "bg-green-100 text-green-700" },
    FAILED: { label: "Refund failed", cls: "bg-red-100 text-red-700" },
    NOT_APPLICABLE: { label: "No refund", cls: "bg-gray-100 text-gray-700" },
};

const inr = (v?: number | null) => (v == null ? "—" : `₹${Number(v).toLocaleString("en-IN")}`);
const when = (v?: string | null) => (v ? new Date(v).toLocaleString("en-IN") : "—");

export default function ServiceCancelPanel({ booking }: { booking: ServiceEnrollmentRow }) {
    const [refund, setRefund] = useState({
        status: (booking.refundStatus ?? "NOT_APPLICABLE") as RefundStatus,
        id: booking.refundId ?? null,
        failure: booking.refundFailureReason ?? null,
    });
    const [busy, setBusy] = useState(false);

    // CANCELLED customer app la irundhu mattum varum (admin edit dropdown la illa)
    if ((booking.status as string) !== "CANCELLED") return null;

    const style = REFUND_STYLE[refund.status] ?? REFUND_STYLE.NOT_APPLICABLE;

    const retry = async () => {
        setBusy(true);
        try {
            const r = await retryServiceRefund(booking.id);
            setRefund({ status: r.refundStatus, id: r.refundId, failure: r.refundStatus === "FAILED" ? refund.failure : null });
            if (r.refundStatus === "FAILED") toast.error("Refund failed again. Check Razorpay dashboard.");
            else toast.success(r.message || "Refund initiated");
        } catch (e: any) {
            toast.error(errorText(e, "Could not retry refund"));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="md:col-span-2 rounded-lg border border-red-200 dark:border-red-900 bg-red-50/60 dark:bg-red-950/30 p-4 space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2">
                    <Ban size={18} className="text-red-600" />
                    <p className="font-semibold text-red-700 dark:text-red-400">
                        Cancelled by {booking.cancelledBy?.toLowerCase() ?? "customer"} · {when(booking.cancelledAt)}
                    </p>
                </div>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${style.cls}`}>{style.label}</span>
            </div>

            <div>
                <label className="text-sm font-semibold text-gray-600 dark:text-gray-400">Reason</label>
                <p className="text-gray-900 dark:text-white">{booking.cancelReasonText || booking.cancelReasonCode || "—"}</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                <Info label="Paid" value={inr(booking.amount)} />
                <Info label="Cancellation fee" value={inr(booking.cancellationFee ?? 0)} />
                <Info label="Refund amount" value={inr(booking.refundAmount ?? 0)} />
                <Info label="Refunded on" value={when(booking.refundedAt)} />
            </div>

            {refund.id && (
                <p className="text-xs text-gray-600 dark:text-gray-400">
                    Razorpay refund ID: <span className="font-mono">{refund.id}</span>
                </p>
            )}

            {refund.status === "FAILED" && (
                <div className="flex items-center justify-between gap-3 flex-wrap rounded-md bg-white dark:bg-gray-900 border border-red-200 dark:border-red-900 p-3">
                    <p className="text-sm text-red-700 dark:text-red-400">{refund.failure || "Refund failed"}</p>
                    <button
                        type="button"
                        onClick={retry}
                        disabled={busy}
                        className="inline-flex items-center gap-2 rounded-md bg-yellow-500 px-3 py-2 text-sm font-semibold text-white hover:bg-yellow-600 disabled:opacity-60"
                    >
                        <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
                        {busy ? "Retrying..." : "Retry refund"}
                    </button>
                </div>
            )}
        </div>
    );
}

function Info({ label, value }: { label: string; value: string }) {
    return (
        <div>
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400">{label}</p>
            <p className="font-medium text-gray-900 dark:text-white">{value}</p>
        </div>
    );
}