import { useCallback, useEffect, useState } from "react";
import { CalendarClock, MapPin, Phone, Plus, School } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import BreadCrump from "../../component/BreadCrump/BreadCrump";
import Button from "../../component/Buttons/Button";
import RptoFormModal from "../../component/RpcBatches/RptoFormModal";
import { confirmDialog } from "../../component/Popup/confirmDialog";
import { useAuth } from "../../context/AuthContext";
import { deleteRpto, getRptos, rupees, setRptoActive, type Rpto } from "../../service/rptoApi";
import { errorText, reportLoadError } from "../../utils/friendlyError";

/** RPTOs (/rptos): the training centres customers choose from when they book the RPC course. */
export default function Rptos() {
    const navigate = useNavigate();
    const { permissions } = useAuth();
    const canWrite = permissions?.includes("RPC_WRITE");
    const canUpdate = permissions?.includes("RPC_UPDATE");
    const canDelete = permissions?.includes("RPC_DELETE");

    const [items, setItems] = useState<Rpto[]>([]);
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState<number | null>(null);
    const [formOpen, setFormOpen] = useState(false);
    const [editing, setEditing] = useState<Rpto | null>(null);

    const load = useCallback(async () => {
        try {
            setItems(await getRptos());
        } catch (e) {
            reportLoadError(e, "RPTOs could not be loaded. Please refresh and try again");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const openForm = (rpto: Rpto | null) => {
        setEditing(rpto);
        setFormOpen(true);
    };

    const run = async (id: number, work: () => Promise<unknown>, done: string) => {
        setBusy(id);
        try {
            await work();
            toast.success(done);
            await load();
        } catch (e) {
            toast.error(errorText(e, "Something went wrong"));
        } finally {
            setBusy(null);
        }
    };

    const toggle = async (r: Rpto) => {
        if (r.active && !(await confirmDialog({
            title: "Hide this RPTO?",
            message: `Customers can't book at ${r.name} any more. Students who already paid keep their batch.${r.mainRpto ? "\n\nOld app versions only show this RPTO, so they will have no batches to book." : ""}`,
            type: "warning",
            confirmText: "Hide",
        }))) return;
        await run(r.id, () => setRptoActive(r.id, !r.active), r.active ? "RPTO hidden from the app" : "RPTO is now in the app");
    };

    const remove = async (r: Rpto) => {
        if (!(await confirmDialog({ title: "Delete RPTO?", message: `Delete ${r.name}? This can't be undone.`, type: "danger", confirmText: "Delete" }))) return;
        await run(r.id, () => deleteRpto(r.id), "RPTO deleted");
    };

    const action = "px-3 py-1 rounded-lg border text-sm cursor-pointer disabled:opacity-50";

    return (
        <main className="space-y-4">
            <section className="flex items-center justify-between flex-wrap gap-3">
                <BreadCrump
                    breadCrumpActive={false}
                    options={[{ id: 1, label: "RPTOs" }]}
                    title="RPTOs"
                    subtitles="Training centres customers choose in the app, with their fee and initial payment"
                />
                <div className="flex items-center gap-3">
                    <Button buttonText="RPC Batches" icon={CalendarClock} varient="secondary" onClick={() => navigate("/admin-dashboard/rpc_batches")} />
                    {canWrite && <Button buttonText="Add RPTO" icon={Plus} varient="primary" onClick={() => openForm(null)} />}
                </div>
            </section>

            {loading ? (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {[1, 2, 3].map((i) => <div key={i} className="h-56 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />)}
                </div>
            ) : items.length === 0 ? (
                <p className="py-12 text-center text-gray-500">No RPTOs yet.</p>
            ) : (
                <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {items.map((r) => (
                        <article key={r.id} className={`flex flex-col rounded-xl border border-gray-200 bg-white shadow-xl overflow-hidden dark:border-gray-700 dark:bg-gray-900 ${r.active ? "" : "opacity-70"}`}>
                            {r.imageUrl ? (
                                <img src={r.imageUrl} alt="" className="h-32 w-full object-cover" />
                            ) : (
                                <div className="h-32 w-full flex items-center justify-center bg-yellow-50 text-yellow-600 dark:bg-gray-800"><School size={40} /></div>
                            )}
                            <div className="flex flex-1 flex-col gap-3 p-4">
                                <div className="flex items-start justify-between gap-2">
                                    <div>
                                        <h2 className="font-semibold text-gray-900 dark:text-white">{r.name}</h2>
                                        {r.approvalNumber && <p className="text-xs text-gray-500 dark:text-gray-400">DGCA: {r.approvalNumber}</p>}
                                    </div>
                                    <div className="flex flex-wrap justify-end gap-1">
                                        {r.mainRpto && <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-700">Main</span>}
                                        <span className={`rounded-full px-2 py-0.5 text-xs ${r.active ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-700"}`}>
                                            {r.active ? "In the app" : "Hidden"}
                                        </span>
                                    </div>
                                </div>
                                {r.address ? (
                                    <p className="flex gap-2 text-sm text-gray-600 dark:text-gray-300">
                                        <MapPin size={16} className="mt-0.5 shrink-0 text-yellow-500" />
                                        {[r.address, r.city, r.postalCode].filter(Boolean).join(", ")}
                                    </p>
                                ) : (
                                    <p className="text-sm text-amber-600">Address is not added yet. Please edit this RPTO.</p>
                                )}
                                {r.latitude == null && r.address && <p className="text-xs text-amber-600">No map link, so the app can't show the distance.</p>}
                                {r.phone && <p className="flex gap-2 text-sm text-gray-600 dark:text-gray-300"><Phone size={16} className="mt-0.5 shrink-0 text-yellow-500" />{r.phone}</p>}
                                <div className="grid grid-cols-2 gap-2 rounded-lg bg-gray-50 p-3 text-sm dark:bg-gray-800">
                                    <div>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Full fee</p>
                                        <p className="font-semibold dark:text-white">{rupees(r.fee)}</p>
                                    </div>
                                    <div>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">Initial payment</p>
                                        <p className="font-semibold dark:text-white">{r.initialAmount != null ? rupees(r.initialAmount) : "Not allowed"}</p>
                                    </div>
                                </div>
                                <div className="mt-auto flex flex-wrap gap-2">
                                    <button type="button" onClick={() => navigate(`/admin-dashboard/rpc_batches?rpto=${r.id}`)} className={`${action} border-gray-300 dark:border-gray-700 dark:text-gray-200`}>Batches</button>
                                    {canUpdate && <button type="button" onClick={() => openForm(r)} className={`${action} border-yellow-500 text-yellow-600`}>Edit</button>}
                                    {canUpdate && <button type="button" disabled={busy === r.id} onClick={() => toggle(r)} className={`${action} border-gray-300 text-gray-600 dark:border-gray-700 dark:text-gray-300`}>{r.active ? "Hide" : "Show in app"}</button>}
                                    {canDelete && !r.mainRpto && <button type="button" disabled={busy === r.id} onClick={() => remove(r)} className={`${action} border-red-400 text-red-500`}>Delete</button>}
                                </div>
                            </div>
                        </article>
                    ))}
                </div>
            )}

            <RptoFormModal open={formOpen} rpto={editing} onClose={() => setFormOpen(false)} onDone={load} />
        </main>
    );
}
