import { errorText } from "../../utils/friendlyError";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, RefreshCw, Send, X } from "lucide-react";
import {
    getPilotPayoutBoard,
    runPilotPayouts,
    syncPilotPayout,
    type AdminPayoutBoard,
    type PayoutStatus,
} from "../../service/pilotApi";
import { confirmDialog } from "../../component/Popup/confirmDialog";

const inr = (n: number | null | undefined) => `₹${Math.round(Number(n || 0)).toLocaleString("en-IN")}`;
const dt = (s: string | null | undefined) => (s ? new Date(s).toLocaleString() : "—");

const payoutClass: Record<PayoutStatus, string> = {
    PROCESSING: "bg-amber-100 text-amber-800",
    PAID: "bg-green-100 text-green-700",
    FAILED: "bg-red-100 text-red-700",
    REVERSED: "bg-red-100 text-red-700",
};

function errorMessage(e: unknown, fallback: string) {
    const err = e as { response?: { data?: { message?: string } } };
    return errorText(err, fallback);
}

export default function PilotPayoutsModal({ onClose, onOpenPilot }: { onClose: () => void; onOpenPilot?: (pilotId: number) => void }) {
    const [board, setBoard] = useState<AdminPayoutBoard | null>(null);
    const [filter, setFilter] = useState<PayoutStatus | "">("");
    const [loading, setLoading] = useState(true);
    const [running, setRunning] = useState<number | "all" | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            setBoard(await getPilotPayoutBoard(filter || undefined));
        } catch (e) {
            toast.error(errorMessage(e, "Could not load payouts"));
        } finally {
            setLoading(false);
        }
    }, [filter]);

    useEffect(() => {
        load();
    }, [load]);

    const payNow = async (pilotId?: number) => {
        const msg = pilotId
            ? "Send this pilot's pending earnings now?"
            : "Send pending earnings to ALL pilots with a verified account now? (This normally runs automatically every Monday.)";
        if (!(await confirmDialog({ title: pilotId ? "Pay this pilot now?" : "Pay all pilots now?", message: msg, type: "warning", confirmText: "Send payout" }))) return;
        setRunning(pilotId ?? "all");
        try {
            const r = await runPilotPayouts(pilotId);
            const text = `${r.paidPilots} sent (${inr(r.totalAmount)}), ${r.skippedPilots} skipped, ${r.failedPilots} failed`;
            if (r.failedPilots > 0) toast.error(text);
            else toast.success(text);
            r.messages.slice(0, 5).forEach((m) => toast.message(m));
            await load();
        } catch (e) {
            toast.error(errorMessage(e, "Payout run failed"));
        } finally {
            setRunning(null);
        }
    };

    const sync = async (payoutId: number) => {
        try {
            setBoard(await syncPilotPayout(payoutId));
            toast.success("Status refreshed");
        } catch (e) {
            toast.error(errorMessage(e, "Could not refresh status"));
        }
    };

    const totalDue = (board?.due ?? []).reduce((n, d) => n + Number(d.unpaidAmount), 0);
    const btn = "flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium disabled:opacity-50";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
            <div className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="text-lg font-semibold">Pilot payouts</h2>
                        <p className="text-sm text-gray-500">
                            Automatic every Monday 10 AM via RazorpayX · next run {dt(board?.nextRunAt)}
                        </p>
                    </div>
                    <div className="flex items-center gap-2">
                        <button onClick={load} className="rounded-md p-2 hover:bg-gray-100" aria-label="Refresh">
                            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                        </button>
                        <button onClick={onClose} className="rounded-md p-1 hover:bg-gray-100" aria-label="Close">
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {board && !board.razorpayxEnabled && (
                    <div className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                        RazorpayX is not configured on the server yet, so payouts will not be sent. Set RAZORPAYX_ENABLED and
                        RAZORPAYX_ACCOUNT_NUMBER on the server.
                    </div>
                )}

                {/* due */}
                <section className="mt-4 rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h3 className="text-sm font-semibold">Pending earnings</h3>
                            <p className="text-xs text-gray-500">{inr(totalDue)} across {board?.due.length ?? 0} pilot(s)</p>
                        </div>
                        <button
                            disabled={running !== null || !board?.razorpayxEnabled || !(board?.due ?? []).some((d) => d.payable)}
                            onClick={() => payNow()}
                            className={`${btn} bg-emerald-700 text-white hover:bg-emerald-800`}
                        >
                            <Send size={14} /> {running === "all" ? "Sending…" : "Pay all now"}
                        </button>
                    </div>
                    <table className="mt-3 min-w-full text-sm">
                        <thead className="text-left text-xs text-gray-500">
                            <tr>
                                <th className="py-1">Pilot</th>
                                <th>Jobs</th>
                                <th>Amount</th>
                                <th>Account</th>
                                <th></th>
                            </tr>
                        </thead>
                        <tbody>
                            {(board?.due ?? []).length === 0 && (
                                <tr>
                                    <td colSpan={5} className="py-3 text-center text-gray-500">
                                        No pending earnings.
                                    </td>
                                </tr>
                            )}
                            {(board?.due ?? []).map((d) => (
                                <tr key={d.pilotId} className="border-t border-gray-100">
                                    <td className="py-2">
                                        <button className="text-left hover:underline" onClick={() => onOpenPilot?.(d.pilotId)}>
                                            <p className="font-medium">{d.pilotName}</p>
                                            <p className="text-xs text-gray-500">{d.pilotMobile}</p>
                                        </button>
                                    </td>
                                    <td>{d.unpaidJobs}</td>
                                    <td className="font-semibold">{inr(d.unpaidAmount)}</td>
                                    <td>
                                        {d.accountStatus === "VERIFIED" ? (
                                            <span className="text-xs text-green-700">Verified</span>
                                        ) : d.accountStatus === "PENDING_REVIEW" ? (
                                            <span className="text-xs text-amber-700">Needs your review</span>
                                        ) : d.accountStatus === "REJECTED" ? (
                                            <span className="text-xs text-red-700">Rejected</span>
                                        ) : (
                                            <span className="text-xs text-gray-500">Not added</span>
                                        )}
                                    </td>
                                    <td className="text-right">
                                        <button
                                            disabled={!d.payable || running !== null || !board?.razorpayxEnabled}
                                            onClick={() => payNow(d.pilotId)}
                                            className={`${btn} ml-auto border border-gray-300 hover:bg-gray-50`}
                                        >
                                            {running === d.pilotId ? "Sending…" : "Pay now"}
                                        </button>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </section>

                {/* accounts waiting */}
                {(board?.pendingAccounts ?? []).length > 0 && (
                    <section className="mt-4 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                        <h3 className="text-sm font-semibold">Payout accounts waiting for verification</h3>
                        <ul className="mt-2 space-y-1 text-sm">
                            {board!.pendingAccounts.map((a) => (
                                <li key={a.pilotId} className="flex items-center justify-between">
                                    <span>
                                        Pilot #{a.pilotId} · {a.method === "UPI" ? a.upiId : `${a.accountHolderName} · ${a.ifsc}`}
                                    </span>
                                    <button className="text-xs font-medium text-emerald-700 hover:underline" onClick={() => onOpenPilot?.(a.pilotId)}>
                                        Open pilot
                                    </button>
                                </li>
                            ))}
                        </ul>
                    </section>
                )}

                {/* history */}
                <section className="mt-4 rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center justify-between">
                        <h3 className="text-sm font-semibold">Payout history</h3>
                        <select
                            value={filter}
                            onChange={(e) => setFilter(e.target.value as PayoutStatus | "")}
                            className="rounded-md border border-gray-300 px-2 py-1 text-xs"
                        >
                            <option value="">All</option>
                            <option value="PROCESSING">Processing</option>
                            <option value="PAID">Paid</option>
                            <option value="FAILED">Failed</option>
                            <option value="REVERSED">Reversed</option>
                        </select>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="mt-3 min-w-full text-sm">
                            <thead className="text-left text-xs text-gray-500">
                                <tr>
                                    <th className="py-1">Date</th>
                                    <th>Pilot</th>
                                    <th>Amount</th>
                                    <th>To</th>
                                    <th>Status</th>
                                    <th>UTR / reason</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {(board?.payouts ?? []).length === 0 && (
                                    <tr>
                                        <td colSpan={7} className="py-3 text-center text-gray-500">
                                            No payouts yet.
                                        </td>
                                    </tr>
                                )}
                                {(board?.payouts ?? []).map((p) => (
                                    <tr key={p.id} className="border-t border-gray-100 align-top">
                                        <td className="py-2 text-xs">
                                            {dt(p.paidAt ?? p.createdAt)}
                                            <p className="text-gray-400">{p.runType === "MANUAL" ? "Manual" : "Weekly"}</p>
                                        </td>
                                        <td>
                                            <p className="font-medium">{p.pilotName}</p>
                                            <p className="text-xs text-gray-500">{p.jobCount} job(s)</p>
                                        </td>
                                        <td className="font-semibold">{inr(p.amount)}</td>
                                        <td className="text-xs">{p.destination}</td>
                                        <td>
                                            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${payoutClass[p.status]}`}>{p.status}</span>
                                        </td>
                                        <td className="max-w-[220px] text-xs">
                                            {p.utr ? <span className="font-mono">{p.utr}</span> : <span className="text-red-700">{p.failureReason}</span>}
                                        </td>
                                        <td className="text-right">
                                            {p.status === "PROCESSING" && (
                                                <button onClick={() => sync(p.id)} className="text-xs font-medium text-emerald-700 hover:underline">
                                                    Refresh
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            </div>
        </div>
    );
}