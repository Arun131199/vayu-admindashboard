import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Trash2, X } from "lucide-react";
import { errorText } from "../../utils/friendlyError";
import { confirmDialog } from "../../component/Popup/confirmDialog";
import { deleteBonusRule, getBonusRules, saveBonusRule, type BonusRule } from "../../service/pilotApi";

const inr = (n: number) => `₹${Number(n).toLocaleString("en-IN")}`;

export default function PilotBonusModal({ onClose }: { onClose: () => void }) {
    const [rules, setRules] = useState<BonusRule[] | null>(null);
    const [jobs, setJobs] = useState("");
    const [amount, setAmount] = useState("");
    const [busy, setBusy] = useState(false);

    const load = useCallback(async () => {
        try {
            setRules(await getBonusRules());
        } catch (e) {
            toast.error(errorText(e, "Could not load bonus targets"));
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const save = async () => {
        const j = Number(jobs);
        const a = Number(amount);
        if (!Number.isInteger(j) || j < 1 || !(a > 0)) {
            toast.error("Enter the number of jobs and the bonus amount");
            return;
        }
        setBusy(true);
        try {
            await saveBonusRule(j, a);
            setJobs("");
            setAmount("");
            toast.success("Bonus target saved");
            await load();
        } catch (e) {
            toast.error(errorText(e, "Could not save the bonus target"));
        } finally {
            setBusy(false);
        }
    };

    const remove = async (r: BonusRule) => {
        const ok = await confirmDialog({
            title: "Remove this bonus target?",
            message: `${r.jobs} jobs in a week for ${inr(r.amount)}. Bonuses that pilots already earned are still paid.`,
            type: "warning",
            confirmText: "Remove",
        });
        if (!ok) return;
        try {
            await deleteBonusRule(r.id);
            await load();
        } catch (e) {
            toast.error(errorText(e, "Could not remove the bonus target"));
        }
    };

    const input = "mt-1 w-full rounded-md border border-gray-300 px-3 py-2 text-sm";

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4" onClick={onClose}>
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-start justify-between">
                    <div>
                        <h2 className="text-lg font-semibold">Weekly bonus</h2>
                        <p className="text-sm text-gray-500">Jobs completed from Monday to Sunday. Paid with the weekly payout.</p>
                    </div>
                    <button onClick={onClose} className="rounded-md p-1 hover:bg-gray-100" aria-label="Close">
                        <X size={18} />
                    </button>
                </div>

                <ul className="mt-4 divide-y divide-gray-100 rounded-xl border border-gray-200">
                    {rules === null && <li className="p-4 text-sm text-gray-500">Loading…</li>}
                    {rules?.length === 0 && <li className="p-4 text-sm text-gray-500">No bonus targets. Pilots see no bonus in their app.</li>}
                    {rules?.map((r) => (
                        <li key={r.id} className="flex items-center justify-between px-4 py-3 text-sm">
                            <span>
                                <b>{r.jobs}</b> jobs in a week
                            </span>
                            <span className="flex items-center gap-3">
                                <b className="text-emerald-700">+{inr(r.amount)}</b>
                                <button onClick={() => remove(r)} className="rounded-md p-1.5 text-red-600 hover:bg-red-50" aria-label={`Remove ${r.jobs} jobs target`}>
                                    <Trash2 size={16} />
                                </button>
                            </span>
                        </li>
                    ))}
                </ul>

                {(rules?.length ?? 0) > 1 && (
                    <p className="mt-2 text-xs text-gray-500">
                        Bonuses add up: a pilot who reaches all targets gets {inr(rules!.reduce((n, r) => n + Number(r.amount), 0))} that week.
                    </p>
                )}

                <form
                    className="mt-4 flex items-end gap-3"
                    onSubmit={(e) => {
                        e.preventDefault();
                        save();
                    }}
                >
                    <label className="flex-1 text-xs font-medium text-gray-600">
                        Jobs in a week
                        <input className={input} type="number" min={1} value={jobs} onChange={(e) => setJobs(e.target.value)} placeholder="10" />
                    </label>
                    <label className="flex-1 text-xs font-medium text-gray-600">
                        Bonus (₹)
                        <input className={input} type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="200" />
                    </label>
                    <button disabled={busy} className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:opacity-50">
                        {busy ? "Saving…" : "Save"}
                    </button>
                </form>
                <p className="mt-2 text-xs text-gray-500">To change an amount, save the same number of jobs again.</p>
            </div>
        </div>
    );
}
