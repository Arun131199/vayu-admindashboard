import { errorText } from "../../utils/friendlyError";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Briefcase, CalendarClock, CheckCircle2, Plane, RefreshCw, ShieldCheck, Star, XCircle } from "lucide-react";
import {
    getPilotOverview,
    reviewPilotUin,
    type AdminJobItem,
    type AdminReviewItem,
    type DroneUinStatus,
    type PilotJobStatus,
    type PilotOverview,
} from "../../service/pilotApi";
import PilotWorkPanel from "../../component/Booking/PilotWorkPanel";
import { promptDialog } from "../../component/Popup/confirmDialog";

const UIN_LABEL: Record<DroneUinStatus, [string, string]> = {
    NOT_SUBMITTED: ["Not submitted", "bg-gray-100 text-gray-600"],
    SUBMITTED: ["To verify", "bg-amber-100 text-amber-800"],
    VERIFIED: ["Verified", "bg-green-100 text-green-700"],
    REJECTED: ["Rejected", "bg-red-100 text-red-700"],
};

const JOB_LABEL: Record<PilotJobStatus, [string, string]> = {
    ASSIGNED: ["Assigned", "bg-blue-100 text-blue-700"],
    ARRIVED: ["At site", "bg-indigo-100 text-indigo-700"],
    IN_PROGRESS: ["In progress", "bg-amber-100 text-amber-800"],
    COMPLETED: ["Completed", "bg-green-100 text-green-700"],
    CANCELLED: ["Cancelled", "bg-red-100 text-red-700"],
};

const inr = (n: number | null | undefined) => `₹${Math.round(Number(n || 0)).toLocaleString("en-IN")}`;
const dt = (s: string | null | undefined) => (s ? new Date(s).toLocaleString() : "—");

function errorMessage(e: unknown, fallback: string) {
    const err = e as { response?: { data?: { message?: string } }; message?: string };
    return errorText(err, fallback);
}

function Badge({ pair }: { pair: [string, string] }) {
    return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${pair[1]}`}>{pair[0]}</span>;
}

function Stars({ value }: { value: number }) {
    return (
        <span className="inline-flex">
            {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} size={13} className={n <= value ? "fill-amber-400 text-amber-400" : "text-gray-300"} />
            ))}
        </span>
    );
}

export default function PilotOverviewPanel({ pilotId }: { pilotId: number }) {
    const [data, setData] = useState<PilotOverview | null>(null);
    const [loading, setLoading] = useState(true);
    const [working, setWorking] = useState(false);
    const [reviewTab, setReviewTab] = useState<"received" | "given">("received");

    const load = useCallback(async () => {
        setLoading(true);
        try {
            setData(await getPilotOverview(pilotId));
        } catch (e) {
            toast.error(errorMessage(e, "Could not load pilot details"));
        } finally {
            setLoading(false);
        }
    }, [pilotId]);

    useEffect(() => {
        load();
    }, [load]);

    const verifyUin = async () => {
        setWorking(true);
        try {
            const drone = await reviewPilotUin(pilotId, "VERIFIED");
            setData((d) => (d ? { ...d, drone } : d));
            toast.success("UIN verified");
        } catch (e) {
            toast.error(errorMessage(e, "Could not verify UIN"));
        } finally {
            setWorking(false);
        }
    };

    const rejectUin = async () => {
        const note = await promptDialog({ title: "Reject UIN", message: "Why is the UIN rejected? The pilot will see this.", defaultValue: "UIN does not match Digital Sky records", type: "danger", confirmText: "Reject UIN", required: true });
        if (!note || !note.trim()) return;
        setWorking(true);
        try {
            const drone = await reviewPilotUin(pilotId, "REJECTED", note.trim());
            setData((d) => (d ? { ...d, drone } : d));
            toast.success("UIN rejected");
        } catch (e) {
            toast.error(errorMessage(e, "Could not reject UIN"));
        } finally {
            setWorking(false);
        }
    };

    if (loading && !data) {
        return <section className="mt-4 rounded-xl border border-gray-200 p-4 text-sm text-gray-500">Loading drone, jobs & reviews…</section>;
    }
    if (!data) return null;

    const { drone } = data;
    const btn = "flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium disabled:opacity-50";
    const reviews = reviewTab === "received" ? data.reviewsReceived : data.reviewsGiven;

    return (
        <>
            {/* Drone & UIN */}
            <section className="mt-4 rounded-xl border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-semibold">
                        <Plane size={16} /> Drone & UIN
                    </h3>
                    <Badge pair={UIN_LABEL[drone.uinStatus]} />
                </div>
                <dl className="mt-3 space-y-1 text-sm">
                    <div className="flex justify-between gap-4">
                        <dt className="text-gray-500">Drone model</dt>
                        <dd className="text-right">{drone.droneModel ?? "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                        <dt className="text-gray-500">UIN</dt>
                        <dd className="text-right font-mono font-semibold tracking-wide">{drone.droneUin ?? "—"}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                        <dt className="text-gray-500">Submitted</dt>
                        <dd className="text-right">{dt(drone.submittedAt)}</dd>
                    </div>
                    {drone.verifiedAt && (
                        <div className="flex justify-between gap-4">
                            <dt className="text-gray-500">Verified</dt>
                            <dd className="text-right">{dt(drone.verifiedAt)}</dd>
                        </div>
                    )}
                </dl>
                {drone.uinStatus === "REJECTED" && drone.uinNote && <p className="mt-2 text-xs text-red-600">Rejected: {drone.uinNote}</p>}
                {drone.droneUin && (
                    <p className="mt-2 text-xs text-gray-500">
                        Check this UIN on DGCA Digital Sky before verifying.
                    </p>
                )}
                {drone.droneUin && drone.uinStatus !== "VERIFIED" && (
                    <div className="mt-3 flex gap-2">
                        <button disabled={working} onClick={verifyUin} className={`${btn} bg-green-600 text-white hover:bg-green-700`}>
                            <ShieldCheck size={14} /> Verify UIN
                        </button>
                        <button disabled={working || drone.uinStatus === "REJECTED"} onClick={rejectUin} className={`${btn} bg-red-50 text-red-700 hover:bg-red-100`}>
                            <XCircle size={14} /> Reject
                        </button>
                    </div>
                )}
                {drone.uinStatus === "VERIFIED" && (
                    <button disabled={working} onClick={rejectUin} className={`${btn} mt-3 border border-gray-300 text-gray-700 hover:bg-gray-50`}>
                        <XCircle size={14} /> Revoke verification
                    </button>
                )}
                {!drone.droneUin && <p className="mt-2 text-xs text-gray-500">The pilot has not entered a UIN yet.</p>}
            </section>

            {/* Job stats */}
            <section className="mt-4 rounded-xl border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-semibold">
                        <Briefcase size={16} /> Jobs
                    </h3>
                    <button onClick={load} className="rounded-md p-1 text-gray-500 hover:bg-gray-100" aria-label="Refresh">
                        <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                    </button>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2 text-center">
                    <Stat label="Completed" value={String(data.completedJobs)} />
                    <Stat label="Upcoming" value={String(data.upcomingJobs.length + (data.currentJob ? 1 : 0))} />
                    <Stat label="Cancelled" value={String(data.cancelledJobs)} />
                    <Stat label="Earned" value={inr(data.totalEarnings)} />
                </div>

                <h4 className="mt-4 text-xs font-semibold uppercase tracking-wide text-gray-500">Current job</h4>
                {data.currentJob ? <JobRow job={data.currentJob} highlight /> : <p className="mt-1 text-sm text-gray-500">No job in progress right now.</p>}

                <h4 className="mt-4 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    <CalendarClock size={13} /> Upcoming jobs ({data.upcomingJobs.length})
                </h4>
                {data.upcomingJobs.length === 0 ? (
                    <p className="mt-1 text-sm text-gray-500">No upcoming jobs.</p>
                ) : (
                    <ul className="mt-1 space-y-2">
                        {data.upcomingJobs.map((j) => (
                            <li key={j.id}>
                                <JobRow job={j} />
                            </li>
                        ))}
                    </ul>
                )}

                <h4 className="mt-4 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                    <CheckCircle2 size={13} /> Recently completed
                </h4>
                {data.recentCompleted.length === 0 ? (
                    <p className="mt-1 text-sm text-gray-500">No completed jobs yet.</p>
                ) : (
                    <ul className="mt-1 space-y-2">
                        {data.recentCompleted.map((j) => (
                            <li key={j.id}>
                                <JobRow job={j} />
                            </li>
                        ))}
                    </ul>
                )}

                {data.pilotCancelled && data.pilotCancelled.length > 0 && (
                    <>
                        <h4 className="mt-4 flex items-center gap-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
                            <XCircle size={13} /> Cancelled by the pilot ({data.pilotCancelled.length})
                        </h4>
                        <ul className="mt-1 space-y-2">
                            {data.pilotCancelled.map((c) => (
                                <li key={c.id} className="rounded-lg border border-gray-200 p-3 text-sm">
                                    <div className="font-medium">{c.serviceName}</div>
                                    <div className="text-xs text-gray-500">
                                        #{c.bookingCode} · {c.bookingDate || "—"} {c.slotTime || ""}
                                    </div>
                                    <div className="mt-1 text-xs text-red-700">{c.reason}</div>
                                    <div className="mt-1 text-xs text-gray-500">Cancelled {dt(c.cancelledAt)}</div>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </section>

            {/* Reviews */}
            <section className="mt-4 rounded-xl border border-gray-200 p-4">
                <div className="flex items-center justify-between">
                    <h3 className="flex items-center gap-2 text-sm font-semibold">
                        <Star size={16} /> Reviews
                    </h3>
                    <span className="text-sm">
                        <span className="font-semibold">⭐ {(data.rating ?? 0).toFixed(1)}</span>
                        <span className="text-gray-500"> ({data.ratingCount ?? 0})</span>
                    </span>
                </div>
                <div className="mt-3 flex gap-1 rounded-lg bg-gray-100 p-1 text-xs font-medium">
                    <button
                        onClick={() => setReviewTab("received")}
                        className={`flex-1 rounded-md py-1.5 ${reviewTab === "received" ? "bg-white shadow-sm" : "text-gray-600"}`}
                    >
                        From customers ({data.reviewsReceived.length})
                    </button>
                    <button
                        onClick={() => setReviewTab("given")}
                        className={`flex-1 rounded-md py-1.5 ${reviewTab === "given" ? "bg-white shadow-sm" : "text-gray-600"}`}
                    >
                        Pilot's reviews of customers ({data.reviewsGiven.length})
                    </button>
                </div>
                {reviews.length === 0 ? (
                    <p className="mt-3 text-sm text-gray-500">No reviews yet.</p>
                ) : (
                    <ul className="mt-3 divide-y divide-gray-100">
                        {reviews.map((r) => (
                            <ReviewRow key={`${reviewTab}-${r.bookingId}`} review={r} />
                        ))}
                    </ul>
                )}
            </section>
        </>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <div className="rounded-lg bg-gray-50 px-2 py-2">
            <div className="text-base font-semibold">{value}</div>
            <div className="text-[11px] text-gray-500">{label}</div>
        </div>
    );
}

function JobRow({ job, highlight }: { job: AdminJobItem; highlight?: boolean }) {
    const [open, setOpen] = useState(false);
    return (
        <div className={`mt-1 rounded-lg border p-3 text-sm ${highlight ? "border-amber-300 bg-amber-50" : "border-gray-200"}`}>
            <div className="flex items-start justify-between gap-2">
                <div>
                    <div className="font-medium">
                        {job.serviceName}
                        {job.packageName ? <span className="text-gray-500"> · {job.packageName}</span> : null}
                    </div>
                    <div className="text-xs text-gray-500">
                        #{job.bookingCode} · {job.bookingDate || "—"} {job.slotTime || ""}
                    </div>
                </div>
                <Badge pair={JOB_LABEL[job.jobStatus] ?? ["—", "bg-gray-100 text-gray-600"]} />
            </div>
            <div className="mt-1 text-xs text-gray-600">
                {job.customerName ?? "Customer"}
                {job.address ? ` · ${job.address}` : ""}
            </div>
            <div className="mt-1 flex justify-between text-xs text-gray-500">
                <span>
                    {job.jobStatus === "COMPLETED" ? `Completed ${dt(job.completedAt)}` : job.startedAt ? `Started ${dt(job.startedAt)}` : `Accepted ${dt(job.assignedAt)}`}
                </span>
                {job.payout != null && <span className="font-medium text-gray-700">Payout {inr(job.payout)}</span>}
            </div>
            {job.jobStatus !== "ASSIGNED" && (
                <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open}
                    className="mt-2 rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50">
                    {open ? "Hide work photos" : "Work photos"}
                </button>
            )}
            {open && <div className="mt-2"><PilotWorkPanel bookingId={job.id} showPilot={false} /></div>}
        </div>
    );
}

function ReviewRow({ review }: { review: AdminReviewItem }) {
    const low = review.rating <= 2;
    return (
        <li className="py-3 text-sm">
            <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                    <Stars value={review.rating} />
                    {low && <span className="rounded bg-red-100 px-1.5 py-0.5 text-[10px] font-semibold text-red-700">LOW</span>}
                </div>
                <span className="text-xs text-gray-400">{new Date(review.createdAt).toLocaleDateString()}</span>
            </div>
            <div className="mt-1 text-xs text-gray-500">
                {review.personName ?? "—"} · {review.serviceName ?? ""} {review.bookingCode ? `· #${review.bookingCode}` : ""}
            </div>
            {review.tags.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                    {review.tags.map((t) => (
                        <span key={t} className={`rounded-full px-2 py-0.5 text-xs ${review.rating >= 4 ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                            {t}
                        </span>
                    ))}
                </div>
            )}
            {review.comment && <p className="mt-2 text-gray-700">“{review.comment}”</p>}
        </li>
    );
}