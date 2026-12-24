import { useCallback, useEffect, useState } from "react";
import { Camera, RefreshCw, ShieldCheck, Star, UserCheck } from "lucide-react";
import { errorText } from "../../utils/friendlyError";
import { getJobWork, type JobPhoto, type JobWork } from "../../service/pilotApi";

const time = (value: string | null) =>
    value ? new Date(value).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "—";

const distance = (metres: number) => (metres < 1000 ? `${metres} m` : `${(metres / 1000).toFixed(1)} km`);

function Photos({ title, items }: { title: string; items: JobPhoto[] }) {
    return (
        <div>
            <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">{title} ({items.length})</p>
            {items.length === 0 ? (
                <p className="mt-1 text-sm text-gray-500">No photos</p>
            ) : (
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {items.map((p) => p.url ? (
                        <a key={p.id} href={p.url} target="_blank" rel="noopener noreferrer" title={`Taken ${time(p.takenAt)}. Open full size`}>
                            <img src={p.url} alt={`${title}, ${time(p.takenAt)}`} loading="lazy"
                                className="aspect-square w-full rounded-lg border border-gray-200 bg-gray-100 object-cover dark:border-gray-700" />
                        </a>
                    ) : (
                        <span key={p.id} className="flex aspect-square items-center justify-center rounded-lg border border-gray-200 p-2 text-center text-xs text-gray-500 dark:border-gray-700">
                            Photo could not be loaded
                        </span>
                    ))}
                </div>
            )}
        </div>
    );
}

/** Who did a service booking, when, and the before/after photos. showPilot is off on the pilot's own page. */
export default function PilotWorkPanel({ bookingId, showPilot = true }: { bookingId: number; showPilot?: boolean }) {
    const [work, setWork] = useState<JobWork | null>(null);
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            setWork(await getJobWork(bookingId));
        } catch (e) {
            setError(errorText(e, "Could not load the work details"));
        } finally {
            setLoading(false);
        }
    }, [bookingId]);

    useEffect(() => {
        load();
    }, [load]);

    const pilot = work?.pilot;
    return (
        <div className="space-y-4 rounded-lg border border-gray-200 p-4 md:col-span-2 dark:border-gray-700">
            <div className="flex items-center justify-between">
                <p className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white"><Camera size={18} /> Pilot & work proof</p>
                <button type="button" onClick={load} disabled={loading} aria-label="Refresh work details"
                    className="rounded-md p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800">
                    <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
                </button>
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}
            {!work && loading && <p className="text-sm text-gray-500">Loading…</p>}
            {work && !pilot && <p className="text-sm text-gray-500">No pilot has accepted this booking yet.</p>}

            {work && pilot && (
                <>
                    {showPilot && (
                        <div className="flex items-center gap-4 rounded-lg bg-gray-50 p-3 dark:bg-gray-800">
                            {pilot.photo ? (
                                <img src={pilot.photo} alt={pilot.name ?? "Pilot"} className="h-16 w-16 shrink-0 rounded-full object-cover" />
                            ) : (
                                <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-gray-200 text-gray-500 dark:bg-gray-700"><UserCheck size={24} /></span>
                            )}
                            <div className="min-w-0 text-sm text-gray-600 dark:text-gray-400">
                                <p className="truncate text-base font-semibold text-gray-900 dark:text-white">{pilot.name ?? "Pilot"}</p>
                                {pilot.id == null ? (
                                    <p>This pilot deleted their account.</p>
                                ) : (
                                    <>
                                        <p>
                                            {pilot.mobile && <a href={`tel:${pilot.mobile}`} className="hover:underline">{pilot.mobile}</a>}
                                            {pilot.city ? ` · ${pilot.city}` : ""}
                                        </p>
                                        <p className="flex flex-wrap items-center gap-x-2">
                                            <span className="flex items-center gap-1"><Star size={13} className="fill-amber-400 text-amber-400" />{(pilot.rating ?? 0).toFixed(1)} ({pilot.ratingCount ?? 0})</span>
                                            <span>{pilot.completedJobs ?? 0} jobs</span>
                                            {pilot.experienceYears != null && <span>{pilot.experienceYears} years experience</span>}
                                        </p>
                                        {(pilot.droneModel || pilot.droneUin) && (
                                            <p className="flex flex-wrap items-center gap-x-2">
                                                <span>{[pilot.droneModel, pilot.droneUin].filter(Boolean).join(" · ")}</span>
                                                {pilot.droneUinVerified && <span className="flex items-center gap-1 text-green-700 dark:text-green-400"><ShieldCheck size={13} /> UIN verified</span>}
                                            </p>
                                        )}
                                    </>
                                )}
                            </div>
                        </div>
                    )}

                    <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
                        {([["Accepted", work.assignedAt], ["Arrived", work.arrivedAt], ["Started", work.startedAt], ["Completed", work.completedAt]] as const).map(([label, value]) => (
                            <div key={label}>
                                <dt className="text-gray-500">{label}</dt>
                                <dd className="font-medium text-gray-900 dark:text-white">{time(value)}</dd>
                            </div>
                        ))}
                    </dl>
                    {(work.arrivalDistanceM != null || work.arrivalNote) && (
                        <p className={`text-sm ${work.arrivalNote ? "text-amber-700 dark:text-amber-400" : "text-gray-600 dark:text-gray-400"}`}>
                            {work.arrivalDistanceM != null && `Marked arrived ${distance(work.arrivalDistanceM)} from the site. `}
                            {work.arrivalNote && `Reason: ${work.arrivalNote}`}
                        </p>
                    )}
                    {work.startedAt && (
                        <p className="text-sm text-gray-600 dark:text-gray-400">
                            Safety checklist: {work.checklistAt ? `done, ${time(work.checklistAt)}` : "not recorded"}
                        </p>
                    )}
                    <Photos title="Before" items={work.photos.filter((p) => p.stage === "BEFORE")} />
                    <Photos title="After" items={work.photos.filter((p) => p.stage === "AFTER")} />
                </>
            )}
        </div>
    );
}
