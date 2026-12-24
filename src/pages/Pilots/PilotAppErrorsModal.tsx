import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { errorText } from "../../utils/friendlyError";
import { getPilotAppErrors, type AppErrorGroup } from "../../service/pilotApi";

export default function PilotAppErrorsModal({ onClose }: { onClose: () => void }) {
    const [errors, setErrors] = useState<AppErrorGroup[] | null>(null);
    const [failed, setFailed] = useState<string | null>(null);

    useEffect(() => {
        getPilotAppErrors()
            .then(setErrors)
            .catch((e) => setFailed(errorText(e, "Could not load app errors")));
    }, []);

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
            <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start justify-between">
                    <div>
                        <h2 className="text-lg font-semibold">Pilot app errors</h2>
                        <p className="text-sm text-gray-500">Crashes on pilots' phones in the last 90 days.</p>
                    </div>
                    <button onClick={onClose} className="rounded-md p-1 hover:bg-gray-100" aria-label="Close">
                        <X size={18} />
                    </button>
                </div>

                {failed && <p className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{failed}</p>}
                {!failed && errors === null && <p className="mt-4 text-sm text-gray-500">Loading…</p>}
                {errors?.length === 0 && <p className="mt-4 rounded-lg bg-green-50 p-4 text-sm text-green-800">No errors reported.</p>}

                <div className="mt-4 space-y-3">
                    {errors?.map((e) => (
                        <div key={e.id} className="rounded-xl border border-gray-200 p-4 text-sm">
                            <div className="flex items-start justify-between gap-3">
                                <p className="min-w-0 break-words font-medium">{e.message}</p>
                                <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${e.fatal ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>
                                    {e.fatal ? "App closed" : "Screen error"}
                                </span>
                            </div>
                            <p className="mt-1 text-xs text-gray-500">
                                {e.count} {e.count === 1 ? "time" : "times"} · last {new Date(e.lastAt).toLocaleString()} · screen {e.screen || "unknown"}
                            </p>
                            <p className="mt-1 break-words text-xs text-gray-500">
                                Pilots: {e.pilots.join(", ") || "—"} · App {e.appVersions.join(", ") || "—"} · {e.devices.join("; ") || "—"}
                            </p>
                            {e.stack && (
                                <details className="mt-2">
                                    <summary className="cursor-pointer text-xs text-emerald-700">Details for the developer</summary>
                                    <pre className="mt-2 max-h-60 overflow-auto rounded-lg bg-gray-50 p-3 text-xs">{e.stack}</pre>
                                </details>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
