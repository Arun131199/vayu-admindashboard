import { useState } from "react";
import { Ban, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { errorText } from "../../utils/friendlyError";
import { retryOrderRefund, type OrderRow, type RefundStatus } from "../../service/orderApi";

const REFUND_STYLE: Record<RefundStatus, { label: string; cls: string }> = {
    PENDING: { label: "Refund pending", cls: "bg-amber-100 text-amber-800" },
    PROCESSED: { label: "Refunded", cls: "bg-green-100 text-green-700" },
    FAILED: { label: "Refund failed", cls: "bg-red-100 text-red-700" },
    NOT_APPLICABLE: { label: "No refund needed", cls: "bg-gray-100 text-gray-700" },
};

/** Refund of a cancelled store order. Orders cancelled before automatic refunds have no status. */
export default function OrderRefundPanel({ order, onChange }: { order: OrderRow; onChange: (order: OrderRow) => void }) {
    const [busy, setBusy] = useState(false);

    if (!order.refundStatus) {
        if (order.orderStatus !== "CANCELLED") return null;
        return (
            <p className="md:col-span-2 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
                This order was cancelled before automatic refunds were added. If it was paid online, check the refund in the Razorpay dashboard.
            </p>
        );
    }

    const style = REFUND_STYLE[order.refundStatus];

    const retry = async () => {
        setBusy(true);
        try {
            const updated = await retryOrderRefund(order.id);
            onChange(updated);
            if (updated.refundStatus === "FAILED") toast.error("Refund failed again. Check the Razorpay dashboard.");
            else toast.success(updated.refundStatus === "PROCESSED" ? "Refund processed" : "Refund started");
        } catch (e) {
            toast.error(errorText(e, "Could not retry the refund"));
        } finally {
            setBusy(false);
        }
    };

    return (
        <div className="md:col-span-2 space-y-3 rounded-lg border border-red-200 bg-red-50/60 p-4 dark:border-red-900 dark:bg-red-950/30">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-2 font-semibold text-red-700 dark:text-red-400">
                    <Ban size={18} /> Order cancelled
                </p>
                <span className={`rounded-full px-3 py-1 text-xs font-semibold ${style.cls}`}>{style.label}</span>
            </div>

            {order.refundStatus !== "NOT_APPLICABLE" && (
                <div className="grid grid-cols-2 gap-3 text-sm md:grid-cols-3">
                    <Info label="Refund amount" value={order.refundAmount == null ? "—" : `₹${Number(order.refundAmount).toLocaleString("en-IN")}`} />
                    <Info label="Refunded on" value={order.refundedAt ? new Date(order.refundedAt).toLocaleString("en-IN") : "—"} />
                    <Info label="Razorpay refund ID" value={order.refundId || "—"} />
                </div>
            )}

            {order.refundStatus === "FAILED" && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-red-200 bg-white p-3 dark:border-red-900 dark:bg-gray-900">
                    <p className="text-sm text-red-700 dark:text-red-400">{order.refundFailureReason || "Refund failed"}</p>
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
            <p className="break-all font-medium text-gray-900 dark:text-white">{value}</p>
        </div>
    );
}
