import { errorText } from "../../utils/friendlyError";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
    Bug,
    CalendarPlus,
    CheckCircle2,
    ExternalLink,
    FileText,
    Gift,
    GraduationCap,
    MapPin,
    RefreshCw,
    Search,
    ShieldCheck,
    ShieldOff,
    Wallet,
    X,
    XCircle,
} from "lucide-react";
import {
    createTrainingSession,
    getPilotCountsByService,
    getPilotDocuments,
    getPilots,
    getTrainingSessions,
    reviewPilotKyc,
    savePilotTrainingResult,
    updatePilotStatus,
    type DocumentType,
    type KycStatus,
    type PilotDocument,
    type PilotRow,
    type PilotStatus,
    type ServicePilotCount,
    type TrainingSession,
    type TrainingStatus,
} from "../../service/pilotApi";
import PilotOverviewPanel from "./PilotOverviewPanel";

import PilotPayoutAccountCard from "./PilotPayoutAccountCard";
import PilotPayoutsModal from "./PilotPayoutsModal";
import PilotBonusModal from "./PilotBonusModal";
import PilotAppErrorsModal from "./PilotAppErrorsModal";
import { promptDialog } from "../../component/Popup/confirmDialog";

const STATUS_TABS: Array<{ key: PilotStatus | "ALL"; label: string }> = [
    { key: "ALL", label: "All" },
    { key: "PENDING", label: "Pending" },
    { key: "APPROVED", label: "Approved" },
    { key: "REJECTED", label: "Rejected" },
    { key: "SUSPENDED", label: "Suspended" },
];

const statusClass: Record<PilotStatus, string> = {
    PENDING: "bg-amber-100 text-amber-700",
    APPROVED: "bg-green-100 text-green-700",
    REJECTED: "bg-red-100 text-red-700",
    SUSPENDED: "bg-gray-200 text-gray-700",
};

const kycLabel: Record<KycStatus, [string, string]> = {
    NOT_SUBMITTED: ["Docs pending", "bg-gray-100 text-gray-600"],
    SUBMITTED: ["KYC to review", "bg-amber-100 text-amber-700"],
    VERIFIED: ["KYC verified", "bg-green-100 text-green-700"],
    REJECTED: ["KYC rejected", "bg-red-100 text-red-700"],
};

const trainingLabel: Record<TrainingStatus, [string, string]> = {
    NOT_BOOKED: ["Training not booked", "bg-gray-100 text-gray-600"],
    PAYMENT_PENDING: ["Payment pending", "bg-amber-100 text-amber-700"],
    BOOKED: ["Training booked", "bg-blue-100 text-blue-700"],
    COMPLETED: ["Training passed", "bg-green-100 text-green-700"],
    FAILED: ["Training failed", "bg-red-100 text-red-700"],
};

const DOC_LABEL: Record<DocumentType, string> = {
    AADHAAR_FRONT: "Aadhaar (front)",
    AADHAAR_BACK: "Aadhaar (back)",
    DGCA_CERTIFICATE: "DGCA Remote Pilot Certificate",
    PROFILE_PHOTO: "Profile photo",
};

function Avatar({ src, name, size = 40 }: { src: string | null; name: string; size?: number }) {
    if (src) {
        return <img src={src} alt="" style={{ width: size, height: size }} className="rounded-full border border-gray-200 object-cover" />;
    }
    return (
        <span
            style={{ width: size, height: size, fontSize: size * 0.4 }}
            className="flex items-center justify-center rounded-full bg-emerald-50 font-semibold text-emerald-700"
        >
            {name.trim().charAt(0).toUpperCase() || "?"}
        </span>
    );
}

function errorMessage(e: unknown, fallback: string) {
    const err = e as { response?: { data?: { message?: string } } };
    return errorText(err, fallback);
}

export default function Pilots() {
    const [pilots, setPilots] = useState<PilotRow[]>([]);
    const [counts, setCounts] = useState<ServicePilotCount[]>([]);
    const [loading, setLoading] = useState(false);
    const [status, setStatus] = useState<PilotStatus | "ALL">("ALL");
    const [serviceId, setServiceId] = useState<number | null>(null);
    const [query, setQuery] = useState("");
    const [selected, setSelected] = useState<PilotRow | null>(null);
    const [busyId, setBusyId] = useState<number | null>(null);
    const [showSessions, setShowSessions] = useState(false);
    const [showPayouts, setShowPayouts] = useState(false);
    const [showBonus, setShowBonus] = useState(false);
    const [showErrors, setShowErrors] = useState(false);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            const [list, byService] = await Promise.all([
                getPilots({
                    status: status === "ALL" ? undefined : status,
                    serviceId: serviceId ?? undefined,
                }),
                getPilotCountsByService(),
            ]);
            setPilots(list);
            setCounts(byService);
        } catch (e) {
            toast.error(errorMessage(e, "Could not load pilots"));
        } finally {
            setLoading(false);
        }
    }, [status, serviceId]);

    useEffect(() => {
        load();
    }, [load]);

    const visible = useMemo(() => {
        const q = query.trim().toLowerCase();
        if (!q) return pilots;
        return pilots.filter((p) =>
            [p.fullName, p.mobile, p.email, p.city, p.area, p.licenseNumber]
                .filter(Boolean)
                .some((v) => String(v).toLowerCase().includes(q)),
        );
    }, [pilots, query]);

    const changeStatus = async (pilot: PilotRow, next: PilotStatus) => {
        let note: string | undefined;
        if (next === "REJECTED" || next === "SUSPENDED") {
            const input = await promptDialog({ title: `${next === "REJECTED" ? "Reject" : "Suspend"} ${pilot.fullName}?`, message: `Reason for ${next.toLowerCase()}. The pilot will see this.`, defaultValue: pilot.adminNote ?? "", type: "danger", confirmText: next === "REJECTED" ? "Reject" : "Suspend" });
            if (input === null) return;
            note = input;
        }
        try {
            setBusyId(pilot.id);
            const updated = await updatePilotStatus(pilot.id, next, note);
            toast.success(`${pilot.fullName} is now ${next.toLowerCase()}`);
            setSelected((s) => (s && s.id === updated.id ? updated : s));
            await load();
        } catch (e) {
            toast.error(errorMessage(e, "Could not update status"));
        } finally {
            setBusyId(null);
        }
    };

    return (
        <main className="flex flex-col gap-4 p-2">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-xl font-semibold">Pilots</h1>
                    <p className="text-sm text-gray-500">
                        Pilots who registered in the pilot app, grouped by the services they specialise in. Only approved pilots
                        appear in the customer app's Discover.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    <button
                        onClick={() => setShowSessions(true)}
                        className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 hover:bg-gray-50"
                    >
                        <GraduationCap size={16} /> Training sessions
                    </button>
                    <button
                        onClick={() => setShowPayouts(true)}
                        className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 hover:bg-gray-50"
                    >
                        <Wallet size={16} /> Payouts
                    </button>
                    <button
                        onClick={() => setShowBonus(true)}
                        className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 hover:bg-gray-50"
                    >
                        <Gift size={16} /> Bonus
                    </button>
                    <button
                        onClick={() => setShowErrors(true)}
                        className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 hover:bg-gray-50"
                    >
                        <Bug size={16} /> App errors
                    </button>
                    <button
                        onClick={load}
                        className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-800 hover:bg-gray-50"
                    >
                        <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
                    </button>
                </div>
            </div>

            {/* Service-wise pilot counts. Click to filter. */}
            <section className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
                <button
                    onClick={() => setServiceId(null)}
                    className={`rounded-xl border p-3 text-left transition ${serviceId === null ? "border-yellow-500 bg-yellow-50" : "border-gray-200 bg-white hover:border-gray-300"
                        }`}
                >
                    <p className="text-sm font-medium text-gray-600">All services</p>
                    <p className="mt-1 text-2xl font-semibold">{counts.reduce((n, c) => n + c.approved, 0)}</p>
                    <p className="text-xs text-gray-500">approved pilot-service links</p>
                </button>
                {counts.map((c) => (
                    <button
                        key={c.serviceId}
                        onClick={() => setServiceId(c.serviceId === serviceId ? null : c.serviceId)}
                        className={`rounded-xl border p-3 text-left transition ${serviceId === c.serviceId
                            ? "border-yellow-500 bg-yellow-50"
                            : "border-gray-200 bg-white hover:border-gray-300"
                            }`}
                    >
                        <p className="truncate text-sm font-medium text-gray-600" title={c.serviceName}>
                            {c.serviceName}
                        </p>
                        <p className="mt-1 text-2xl font-semibold">{c.approved}</p>
                        <p className="text-xs text-gray-500">
                            {c.online} online · {c.pending} pending
                        </p>
                    </button>
                ))}
            </section>

            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1 rounded-lg bg-gray-100 p-1">
                    {STATUS_TABS.map((t) => (
                        <button
                            key={t.key}
                            onClick={() => setStatus(t.key)}
                            className={`rounded-md px-3 py-1.5 text-sm ${status === t.key ? "bg-white font-medium shadow-sm" : "text-gray-600 hover:text-gray-900"
                                }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>
                <label className="flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2">
                    <Search size={16} className="text-gray-400" />
                    <input
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search name, phone, city, licence"
                        className="w-64 text-sm outline-none"
                    />
                </label>
            </div>

            <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
                <table className="min-w-full text-sm">
                    <thead className="bg-gray-50 text-left text-gray-600">
                        <tr>
                            <th className="px-4 py-3 font-medium">Pilot</th>
                            <th className="px-4 py-3 font-medium">Location</th>
                            <th className="px-4 py-3 font-medium">Specialist in</th>
                            <th className="px-4 py-3 font-medium">Onboarding</th>
                            <th className="px-4 py-3 font-medium">Status</th>
                            <th className="px-4 py-3 font-medium text-right">Actions</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {visible.length === 0 && (
                            <tr>
                                <td colSpan={6} className="px-4 py-10 text-center text-gray-500">
                                    {loading ? "Loading pilots…" : "No pilots match these filters."}
                                </td>
                            </tr>
                        )}
                        {visible.map((p) => (
                            <tr key={p.id} className="hover:bg-gray-50">
                                <td className="px-4 py-3">
                                    <button onClick={() => setSelected(p)} className="flex items-center gap-3 text-left cursor-pointer">
                                        <Avatar src={p.profileImage} name={p.fullName} />
                                        <span>
                                            <span className="flex items-center gap-2 font-medium">
                                                {p.fullName}
                                                {p.online && <span className="h-2 w-2 rounded-full bg-green-500" title="Online" />}
                                            </span>
                                            <span className="block text-xs text-gray-500">{p.mobile}</span>
                                        </span>
                                    </button>
                                </td>
                                <td className="px-4 py-3">
                                    <span className="flex items-center gap-1">
                                        <MapPin size={14} className="text-gray-400" />
                                        {[p.area, p.city].filter(Boolean).join(", ") || "—"}
                                    </span>
                                    <span className="text-xs text-gray-500">
                                        {p.lat != null ? `Covers ${p.serviceRadiusKm ?? 25} km` : "No location yet"}
                                    </span>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex max-w-xs flex-wrap gap-1">
                                        {p.specialities.map((s) => (
                                            <span key={s.id} className="rounded-full bg-blue-50 px-2 py-0.5 text-xs text-blue-700">
                                                {s.serviceName}
                                            </span>
                                        ))}
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <div className="flex flex-col items-start gap-1">
                                        <Pill pair={kycLabel[p.kycStatus ?? "NOT_SUBMITTED"]} />
                                        <Pill pair={trainingLabel[p.trainingStatus ?? "NOT_BOOKED"]} />
                                        <span className="text-xs text-gray-500">{p.documentsUploaded ?? 0}/4 documents</span>
                                    </div>
                                </td>
                                <td className="px-4 py-3">
                                    <span className={`rounded-full px-2 py-1 text-xs font-medium ${statusClass[p.status]}`}>
                                        {p.status}
                                    </span>
                                </td>
                                <td className="px-4 py-3">
                                    <StatusActions pilot={p} busy={busyId === p.id} onChange={changeStatus} />
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {selected && (
                <PilotDrawer
                    pilot={selected}
                    busy={busyId === selected.id}
                    onClose={() => setSelected(null)}
                    onChange={changeStatus}
                    onUpdated={async (u) => {
                        setSelected(u);
                        await load();
                    }}
                />
            )}

            {showSessions && <TrainingSessionsModal onClose={() => setShowSessions(false)} />}

            {showBonus && <PilotBonusModal onClose={() => setShowBonus(false)} />}
            {showErrors && <PilotAppErrorsModal onClose={() => setShowErrors(false)} />}

            {showPayouts && (
                <PilotPayoutsModal
                    onClose={() => setShowPayouts(false)}
                    onOpenPilot={(id) => {
                        const p = pilots.find((x) => x.id === id);
                        if (p) {
                            setShowPayouts(false);
                            setSelected(p);
                        } else {
                            toast.message("Pilot is not in the current list. Clear the filters and try again.");
                        }
                    }}
                />
            )}
        </main>
    );
}

function StatusActions({
    pilot,
    busy,
    onChange,
}: {
    pilot: PilotRow;
    busy: boolean;
    onChange: (p: PilotRow, s: PilotStatus) => void;
}) {
    const btn = "flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium disabled:opacity-50";
    return (
        <div className="flex justify-end gap-2">
            {pilot.status !== "APPROVED" && (
                <button disabled={busy} onClick={() => onChange(pilot, "APPROVED")} className={`${btn} bg-green-600 text-white hover:bg-green-700`}>
                    <CheckCircle2 size={14} /> Approve
                </button>
            )}
            {pilot.status === "PENDING" && (
                <button disabled={busy} onClick={() => onChange(pilot, "REJECTED")} className={`${btn} bg-red-50 text-red-700 hover:bg-red-100`}>
                    <XCircle size={14} /> Reject
                </button>
            )}
            {pilot.status === "APPROVED" && (
                <button disabled={busy} onClick={() => onChange(pilot, "SUSPENDED")} className={`${btn} bg-gray-100 text-gray-700 hover:bg-gray-200`}>
                    <ShieldOff size={14} /> Suspend
                </button>
            )}
        </div>
    );
}

function Pill({ pair }: { pair: [string, string] }) {
    return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${pair[1]}`}>{pair[0]}</span>;
}

function PilotDrawer({
    pilot,
    busy,
    onClose,
    onChange,
    onUpdated,
}: {
    pilot: PilotRow;
    busy: boolean;
    onClose: () => void;
    onChange: (p: PilotRow, s: PilotStatus) => void;
    onUpdated: (p: PilotRow) => void;
}) {
    const [docs, setDocs] = useState<PilotDocument[]>([]);
    const [docsLoading, setDocsLoading] = useState(true);
    const [working, setWorking] = useState(false);
    const [score, setScore] = useState(pilot.assessmentScore != null ? String(pilot.assessmentScore) : "");

    const loadDocs = useCallback(async () => {
        try {
            setDocsLoading(true);
            setDocs(await getPilotDocuments(pilot.id));
        } catch (e) {
            toast.error(errorMessage(e, "Could not load documents"));
        } finally {
            setDocsLoading(false);
        }
    }, [pilot.id]);

    useEffect(() => {
        loadDocs();
    }, [loadDocs]);

    // View links 15 nimisham thaan valid: click pannum bodhu pudhusa eduthu open pannurom
    const openDoc = async (type: DocumentType) => {
        const win = window.open("", "_blank");
        try {
            const fresh = await getPilotDocuments(pilot.id);
            setDocs(fresh);
            const url = fresh.find((d) => d.type === type)?.viewUrl;
            if (url && win) win.location.href = url;
            else {
                win?.close();
                toast.error("Preview not available");
            }
        } catch (e) {
            win?.close();
            toast.error(errorMessage(e, "Could not open document"));
        }
    };

    const run = async (fn: () => Promise<PilotRow>, msg: string) => {
        try {
            setWorking(true);
            const updated = await fn();
            toast.success(msg);
            onUpdated(updated);
        } catch (e) {
            toast.error(errorMessage(e, "Action failed"));
        } finally {
            setWorking(false);
        }
    };

    const verifyKyc = () => run(() => reviewPilotKyc(pilot.id, "VERIFIED"), "KYC verified");
    const rejectKyc = async () => {
        const note = await promptDialog({ title: "Reject KYC", message: "What should the pilot fix? This is shown in the pilot app.", defaultValue: pilot.kycNote ?? "", type: "danger", confirmText: "Reject KYC", required: true });
        if (!note) return;
        run(() => reviewPilotKyc(pilot.id, "REJECTED", note), "KYC rejected. Pilot asked to re-upload");
    };
    const trainingResult = (result: "COMPLETED" | "FAILED") => {
        const n = score.trim() === "" ? undefined : Number(score);
        if (n != null && (Number.isNaN(n) || n < 0 || n > 100)) return toast.error("Score must be 0–100");
        run(() => savePilotTrainingResult(pilot.id, result, n), result === "COMPLETED" ? "Training marked as passed" : "Training marked as failed");
    };

    const kyc = pilot.kycStatus ?? "NOT_SUBMITTED";
    const training = pilot.trainingStatus ?? "NOT_BOOKED";
    const canApprove = kyc === "VERIFIED" && training === "COMPLETED";

    const rows: Array<[string, string]> = [
        ["Mobile", pilot.mobile],
        ["Email", pilot.email ? `${pilot.email}${pilot.emailVerified ? " ✓" : " (not verified)"}` : "—"],
        ["City / Area", [pilot.area, pilot.city].filter(Boolean).join(", ") || "—"],
        ["Location", pilot.lat != null ? `${pilot.lat.toFixed(5)}, ${pilot.lng?.toFixed(5)}` : "—"],
        ["Service radius", `${pilot.serviceRadiusKm ?? 25} km`],
        ["Experience", pilot.experienceYears != null ? `${pilot.experienceYears} years` : "—"],
        ["Drone model", pilot.droneModel ?? "—"],
        ["Rating", `${pilot.rating?.toFixed(1) ?? "0.0"} (${pilot.ratingCount} reviews)`],
        ["Completed jobs", String(pilot.completedJobs)],
        ["Registered", new Date(pilot.createdAt).toLocaleString()],
    ];

    const btn = "flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium disabled:opacity-50";

    return (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/30" onClick={onClose}>
            <aside className="h-full w-full max-w-lg overflow-y-auto bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                        <Avatar src={pilot.profileImage} name={pilot.fullName} size={56} />
                        <div>
                            <h2 className="text-lg font-semibold">{pilot.fullName}</h2>
                            <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusClass[pilot.status]}`}>{pilot.status}</span>
                            {pilot.online && <span className="ml-2 text-xs text-green-600">● Online</span>}
                        </div>
                    </div>
                    <button onClick={onClose} className="rounded-md p-1 hover:bg-gray-100" aria-label="Close">
                        <X size={18} />
                    </button>
                </div>

                <PilotOverviewPanel pilotId={pilot.id} />
                <PilotPayoutAccountCard pilotId={pilot.id} />

                {/* 1. Documents + KYC */}
                <section className="mt-5 rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center justify-between">
                        <h3 className="flex items-center gap-2 text-sm font-semibold">
                            <FileText size={16} /> 1. Documents & KYC
                        </h3>
                        <Pill pair={kycLabel[kyc]} />
                    </div>
                    <ul className="mt-3 divide-y divide-gray-100 text-sm">
                        {docsLoading && <li className="py-2 text-gray-500">Loading documents…</li>}
                        {!docsLoading &&
                            docs.map((d) => (
                                <li key={d.type} className="py-3">
                                    <div className="flex items-center justify-between gap-3">
                                        <span>
                                            <span className="font-medium">{DOC_LABEL[d.type]}</span>
                                            <span className="block text-xs text-gray-500">
                                                {d.uploaded ? `${d.fileName ?? "file"} · ${d.uploadedAt ? new Date(d.uploadedAt).toLocaleString() : ""}` : "Not uploaded"}
                                            </span>
                                        </span>
                                        {d.uploaded && (
                                            <button onClick={() => openDoc(d.type)} className={`${btn} border border-gray-300 hover:bg-gray-50`}>
                                                <ExternalLink size={14} /> Open
                                            </button>
                                        )}
                                    </div>

                                    {/* Image na inga ye preview, PDF na "Open" la paakalaam */}
                                    {d.uploaded && d.viewUrl && d.contentType?.startsWith("image/") && (
                                        <img
                                            src={d.viewUrl}
                                            alt={DOC_LABEL[d.type]}
                                            onClick={() => openDoc(d.type)}
                                            className="mt-2 max-h-56 w-full cursor-zoom-in rounded-lg border border-gray-200 bg-gray-50 object-contain"
                                        />
                                    )}
                                    {d.uploaded && d.contentType === "application/pdf" && (
                                        <button
                                            onClick={() => openDoc(d.type)}
                                            className="mt-2 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50 py-6 text-xs text-gray-600 hover:bg-gray-100"
                                        >
                                            <FileText size={16} /> PDF document – click to open
                                        </button>
                                    )}
                                </li>
                            ))}
                    </ul>
                    {pilot.kycNote && kyc === "REJECTED" && <p className="mt-2 text-xs text-red-600">Asked to fix: {pilot.kycNote}</p>}
                    {(kyc === "SUBMITTED" || kyc === "REJECTED") && (
                        <div className="mt-3 flex gap-2">
                            <button disabled={working || kyc !== "SUBMITTED"} onClick={verifyKyc} className={`${btn} bg-green-600 text-white hover:bg-green-700`}>
                                <ShieldCheck size={14} /> Verify KYC
                            </button>
                            <button disabled={working} onClick={rejectKyc} className={`${btn} bg-red-50 text-red-700 hover:bg-red-100`}>
                                <XCircle size={14} /> Reject & ask to re-upload
                            </button>
                        </div>
                    )}
                    {kyc === "NOT_SUBMITTED" && <p className="mt-2 text-xs text-gray-500">Waiting for the pilot to upload all 4 documents.</p>}
                </section>

                {/* 2. Training */}
                <section className="mt-4 rounded-xl border border-gray-200 p-4">
                    <div className="flex items-center justify-between">
                        <h3 className="flex items-center gap-2 text-sm font-semibold">
                            <GraduationCap size={16} /> 2. Training
                        </h3>
                        <Pill pair={trainingLabel[training]} />
                    </div>
                    <dl className="mt-3 space-y-1 text-sm">
                        <div className="flex justify-between">
                            <dt className="text-gray-500">Batch</dt>
                            <dd className="text-right">
                                {pilot.trainingSessionTitle ?? "—"}
                                {pilot.trainingStartsAt && <span className="block text-xs text-gray-500">{new Date(pilot.trainingStartsAt).toLocaleString()}</span>}
                            </dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-gray-500">Fee paid</dt>
                            <dd>{pilot.trainingAmountPaid != null ? `₹${pilot.trainingAmountPaid}` : "—"}</dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-gray-500">Assessment</dt>
                            <dd>{pilot.assessmentScore != null ? `${pilot.assessmentScore}%` : "—"}</dd>
                        </div>
                    </dl>
                    {(training === "BOOKED" || training === "COMPLETED") && (
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                            <input
                                value={score}
                                onChange={(e) => setScore(e.target.value.replace(/\D/g, "").slice(0, 3))}
                                placeholder="Score %"
                                className="w-24 rounded-md border border-gray-300 px-2 py-1.5 text-sm"
                            />
                            <button disabled={working} onClick={() => trainingResult("COMPLETED")} className={`${btn} bg-green-600 text-white hover:bg-green-700`}>
                                <CheckCircle2 size={14} /> Passed
                            </button>
                            <button disabled={working} onClick={() => trainingResult("FAILED")} className={`${btn} bg-red-50 text-red-700 hover:bg-red-100`}>
                                <XCircle size={14} /> Failed
                            </button>
                        </div>
                    )}
                    {(training === "NOT_BOOKED" || training === "PAYMENT_PENDING") && (
                        <p className="mt-2 text-xs text-gray-500">Pilot books and pays for training from the pilot app.</p>
                    )}
                </section>

                <section className="mt-4 rounded-xl border border-gray-200 p-4">
                    <h3 className="text-sm font-semibold">3. Final approval</h3>
                    {!canApprove && pilot.status !== "APPROVED" && (
                        <p className="mt-1 text-xs text-gray-500">Approve unlocks after KYC is verified and training is passed.</p>
                    )}
                    <div className="mt-3">
                        {canApprove || pilot.status !== "PENDING" ? (
                            <StatusActions pilot={pilot} busy={busy || working} onChange={onChange} />
                        ) : (
                            <button
                                disabled={busy || working}
                                onClick={() => onChange(pilot, "REJECTED")}
                                className={`${btn} bg-red-50 text-red-700 hover:bg-red-100`}
                            >
                                <XCircle size={14} /> Reject pilot
                            </button>
                        )}
                    </div>
                    {pilot.adminNote && <p className="mt-2 text-xs text-red-600">Admin note: {pilot.adminNote}</p>}
                </section>

                <h3 className="mt-5 text-sm font-medium text-gray-600">Specialist in</h3>
                <div className="mt-2 flex flex-wrap gap-2">
                    {pilot.specialities.map((s) => (
                        <span key={s.id} className="rounded-full bg-blue-50 px-3 py-1 text-xs text-blue-700">{s.serviceName}</span>
                    ))}
                </div>

                <dl className="mt-5 divide-y divide-gray-100 text-sm">
                    {rows.map(([k, v]) => (
                        <div key={k} className="flex justify-between gap-4 py-2">
                            <dt className="text-gray-500">{k}</dt>
                            <dd className="text-right font-medium">{v}</dd>
                        </div>
                    ))}
                </dl>
            </aside>
        </div>
    );
}

function TrainingSessionsModal({ onClose }: { onClose: () => void }) {
    const [sessions, setSessions] = useState<TrainingSession[]>([]);
    const [saving, setSaving] = useState(false);
    const [form, setForm] = useState({
        title: "Vayuratha SOP & Field Safety Training",
        startsAt: "",
        venue: "",
        fee: "1499",
        capacity: "30",
    });

    const load = useCallback(async () => {
        try {
            setSessions(await getTrainingSessions());
        } catch (e) {
            toast.error(errorMessage(e, "Could not load sessions"));
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const save = async () => {
        if (!form.title.trim() || !form.startsAt || !form.fee) return toast.error("Title, date & time and fee are required");
        try {
            setSaving(true);
            await createTrainingSession({
                title: form.title.trim(),
                startsAt: form.startsAt.length === 16 ? `${form.startsAt}:00` : form.startsAt,
                venue: form.venue.trim() || undefined,
                fee: Number(form.fee),
                capacity: Number(form.capacity) || 30,
            });
            toast.success("Training session created. Pilots can book it now.");
            setForm((f) => ({ ...f, startsAt: "", venue: "" }));
            await load();
        } catch (e) {
            toast.error(errorMessage(e, "Could not create session"));
        } finally {
            setSaving(false);
        }
    };

    const input = "w-full rounded-md border border-gray-300 px-3 py-2 text-sm";
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">Pilot training sessions</h2>
                    <button onClick={onClose} className="rounded-md p-1 hover:bg-gray-100" aria-label="Close">
                        <X size={18} />
                    </button>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 rounded-xl border border-gray-200 p-4 md:grid-cols-2">
                    <label className="text-sm md:col-span-2">
                        Title
                        <input className={input} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
                    </label>
                    <label className="text-sm">
                        Date & time
                        <input type="datetime-local" className={input} value={form.startsAt} onChange={(e) => setForm({ ...form, startsAt: e.target.value })} />
                    </label>
                    <label className="text-sm">
                        Venue
                        <input className={input} value={form.venue} placeholder="Chennai Field Centre" onChange={(e) => setForm({ ...form, venue: e.target.value })} />
                    </label>
                    <label className="text-sm">
                        Fee (₹)
                        <input className={input} value={form.fee} onChange={(e) => setForm({ ...form, fee: e.target.value.replace(/[^\d.]/g, "") })} />
                    </label>
                    <label className="text-sm">
                        Seats
                        <input className={input} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: e.target.value.replace(/\D/g, "") })} />
                    </label>
                    <div className="md:col-span-2">
                        <button
                            disabled={saving}
                            onClick={save}
                            className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
                        >
                            <CalendarPlus size={16} /> {saving ? "Saving…" : "Create session"}
                        </button>
                    </div>
                </div>

                <table className="mt-4 min-w-full text-sm">
                    <thead className="bg-gray-50 text-left text-gray-600">
                        <tr>
                            <th className="px-3 py-2 font-medium">Session</th>
                            <th className="px-3 py-2 font-medium">When</th>
                            <th className="px-3 py-2 font-medium">Fee</th>
                            <th className="px-3 py-2 font-medium">Seats left</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                        {sessions.length === 0 && (
                            <tr>
                                <td colSpan={4} className="px-3 py-6 text-center text-gray-500">No sessions yet. Pilots can't book training until you create one.</td>
                            </tr>
                        )}
                        {sessions.map((s) => (
                            <tr key={s.id}>
                                <td className="px-3 py-2">
                                    {s.title}
                                    {s.venue && <span className="block text-xs text-gray-500">{s.venue}</span>}
                                </td>
                                <td className="px-3 py-2">{new Date(s.startsAt).toLocaleString()}</td>
                                <td className="px-3 py-2">₹{s.fee}</td>
                                <td className="px-3 py-2">{s.seatsLeft}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}