import { useCallback, useEffect, useState } from "react";
import { CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { errorText } from "../../utils/friendlyError";
import {
    getRescheduleHistory,
    getRescheduleOptions,
    rescheduleServiceBooking,
    retryRescheduleRefund,
    type RescheduleOptions,
    type RescheduleRow,
    type ServiceEnrollmentRow,
} from "../../service/serviceEnrollmentApi";

const field = "rounded-md border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-600 dark:bg-gray-800 dark:text-white";
const refundLabel: Record<string, string> = { PENDING: "refund pending", PROCESSED: "refunded", FAILED: "refund failed" };
const dayLabel = (iso: string) =>
    new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric" });

/** Date changes of a service booking: what happened so far, and a free change by staff. */
export default function ServiceReschedulePanel({ booking, onChanged }: { booking: ServiceEnrollmentRow; onChanged: () => void }) {
    const [history, setHistory] = useState<RescheduleRow[]>([]);
    const [options, setOptions] = useState<RescheduleOptions | null>(null);
    const [date, setDate] = useState("");
    const [slot, setSlot] = useState("");
    const [busy, setBusy] = useState(false);

    const loadHistory = useCallback(
        () => getRescheduleHistory(booking.id).then(setHistory).catch((e) => toast.error(errorText(e, "Could not load the date changes"))),
        [booking.id],
    );
    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    const run = async (work: () => Promise<void>, fallback: string) => {
        setBusy(true);
        try {
            await work();
        } catch (e) {
            toast.error(errorText(e, fallback));
        } finally {
            setBusy(false);
        }
    };

    const open = () => run(async () => {
        const o = await getRescheduleOptions(booking.id);
        if (!o.canReschedule) {
            toast.error(o.blockedReason || "This booking can't be moved");
            return;
        }
        setDate("");
        setSlot("");
        setOptions(o);
    }, "Could not load the available dates");

    const save = () => run(async () => {
        const result = await rescheduleServiceBooking(booking.id, date, slot);
        toast.success(result.message);
        setOptions(null);
        await loadHistory();
        onChanged();
    }, "Could not change the date");

    const retry = (id: number) => run(async () => {
        setHistory(await retryRescheduleRefund(booking.id, id));
    }, "Could not retry the refund");

    const slots = options?.days.find((d) => d.date === date)?.slots ?? [];

    return (
        <div className="space-y-3 rounded-lg border border-gray-200 p-4 md:col-span-2 dark:border-gray-700">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
                    <CalendarClock size={18} /> Date changes
                    <span className="text-sm font-normal text-gray-500">by customer: {booking.rescheduleCount ?? 0}</span>
                </p>
                {!options && (
                    <button type="button" onClick={open} disabled={busy}
                        className="rounded-md bg-yellow-500 px-3 py-2 text-sm font-semibold text-white hover:bg-yellow-600 disabled:opacity-60">
                        Reschedule
                    </button>
                )}
            </div>

            {options && (
                <div className="space-y-3 rounded-md bg-gray-50 p-3 dark:bg-gray-800">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                        Free for the customer and not counted in their limit.
                        {options.pilotAssigned && ` ${booking.assignedPilotName || "The pilot"} will lose this job and it opens to all pilots again.`}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                        <select aria-label="New date" value={date} onChange={(e) => { setDate(e.target.value); setSlot(""); }} className={field}>
                            <option value="">New date</option>
                            {options.days.map((d) => <option key={d.date} value={d.date}>{dayLabel(d.date)}</option>)}
                        </select>
                        <select aria-label="New time" value={slot} onChange={(e) => setSlot(e.target.value)} disabled={!date} className={field}>
                            <option value="">New time</option>
                            {slots.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                        <button type="button" onClick={save} disabled={busy || !date || !slot}
                            className="rounded-md bg-green-600 px-3 py-2 text-sm font-semibold text-white hover:bg-green-700 disabled:opacity-50">
                            {busy ? "Saving..." : "Change date"}
                        </button>
                        <button type="button" onClick={() => setOptions(null)} disabled={busy} className="px-3 py-2 text-sm text-gray-600 dark:text-gray-300">
                            Close
                        </button>
                    </div>
                </div>
            )}

            {history.length === 0 ? (
                <p className="text-sm text-gray-500">The date was never changed.</p>
            ) : (
                <ul className="divide-y divide-gray-200 text-sm dark:divide-gray-700">
                    {history.map((h) => (
                        <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                            <div>
                                <p className="text-gray-900 dark:text-white">
                                    {h.oldDate}, {h.oldSlot} → {h.newDate}, {h.newSlot}
                                    {h.status === "REJECTED" && <span className="ml-2 text-red-600">Not changed: {h.failureReason}</span>}
                                </p>
                                <p className="text-xs text-gray-500">
                                    {new Date(h.doneAt ?? h.createdAt).toLocaleString("en-IN")} · {h.changedBy === "ADMIN" ? h.changedByEmail : "Customer"}
                                    {h.fee > 0 && ` · ₹${h.fee} fee`}
                                    {h.refundStatus && ` (${refundLabel[h.refundStatus]})`}
                                    {h.releasedPilotName && ` · released pilot ${h.releasedPilotName}`}
                                </p>
                            </div>
                            {h.refundStatus === "FAILED" && (
                                <button type="button" onClick={() => retry(h.id)} disabled={busy}
                                    className="rounded-md bg-yellow-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-yellow-600 disabled:opacity-60">
                                    Retry refund
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
