import { errorText } from "../../utils/friendlyError";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { CheckCircle2, Landmark, XCircle } from "lucide-react";
import {
    getPilotPayoutAccount,
    reviewPilotPayoutAccount,
    type AdminPayoutAccount,
    type PayoutAccountStatus,
} from "../../service/pilotApi";
import { confirmDialog, promptDialog } from "../../component/Popup/confirmDialog";

const statusClass: Record<PayoutAccountStatus, string> = {
    PENDING_REVIEW: "bg-amber-100 text-amber-800",
    VERIFIED: "bg-green-100 text-green-700",
    REJECTED: "bg-red-100 text-red-700",
};

function errorMessage(e: unknown, fallback: string) {
    const err = e as { response?: { data?: { message?: string } } };
    return errorText(err, fallback);
}

export default function PilotPayoutAccountCard({ pilotId }: { pilotId: number }) {
    const [acc, setAcc] = useState<AdminPayoutAccount | null>(null);
    const [loading, setLoading] = useState(true);
    const [working, setWorking] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            setAcc(await getPilotPayoutAccount(pilotId));
        } catch (e) {
            toast.error(errorMessage(e, "Could not load payout account"));
        } finally {
            setLoading(false);
        }
    }, [pilotId]);

    useEffect(() => {
        load();
    }, [load]);

    const review = async (status: "VERIFIED" | "REJECTED") => {
        let note: string | undefined;
        if (status === "REJECTED") {
            note = (await promptDialog({ title: "Ask pilot to fix payout details", message: "What should the pilot fix? The pilot will see this.", type: "danger", confirmText: "Send to pilot", required: true })) ?? undefined;
            if (!note?.trim()) return;
        } else if (!(await confirmDialog({ title: "Verify payout details?", message: "Weekly payouts will be sent to this account.", type: "success", confirmText: "Verify" }))) {
            return;
        }
        setWorking(true);
        try {
            setAcc(await reviewPilotPayoutAccount(pilotId, status, note));
            toast.success(status === "VERIFIED" ? "Payout account verified" : "Pilot asked to update details");
        } catch (e) {
            toast.error(errorMessage(e, "Could not update payout account"));
        } finally {
            setWorking(false);
        }
    };

    const btn = "flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium disabled:opacity-50";

    return (
        <section className="mt-5 rounded-xl border border-gray-200 p-4">
            <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <Landmark size={16} /> Payout account
                </h3>
                {acc && <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${statusClass[acc.status]}`}>{acc.status.replace("_", " ")}</span>}
            </div>

            {loading ? (
                <p className="mt-3 text-sm text-gray-500">Loading…</p>
            ) : !acc ? (
                <p className="mt-3 text-sm text-gray-500">Pilot has not added bank / UPI details yet.</p>
            ) : (
                <>
                    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                        <dt className="text-gray-500">Method</dt>
                        <dd className="font-medium">{acc.method === "UPI" ? "UPI" : "Bank account"}</dd>
                        <dt className="text-gray-500">Account holder</dt>
                        <dd className="font-medium">{acc.accountHolderName || "—"}</dd>
                        {acc.method === "BANK" ? (
                            <>
                                <dt className="text-gray-500">Account number</dt>
                                <dd className="font-mono">{acc.accountNumber}</dd>
                                <dt className="text-gray-500">IFSC</dt>
                                <dd className="font-mono">{acc.ifsc}</dd>
                            </>
                        ) : (
                            <>
                                <dt className="text-gray-500">UPI ID</dt>
                                <dd className="font-mono">{acc.upiId}</dd>
                            </>
                        )}
                        <dt className="text-gray-500">PAN</dt>
                        <dd className="font-mono">{acc.pan}</dd>
                        <dt className="text-gray-500">Razorpay linked</dt>
                        <dd>{acc.linkedToRazorpay ? "Yes" : "Not yet"}</dd>
                    </dl>
                    {acc.note && <p className="mt-2 text-xs text-gray-600">Note: {acc.note}</p>}
                    <p className="mt-2 text-xs text-gray-500">
                        Check the holder name matches the pilot's Aadhaar name before verifying.
                    </p>
                    <div className="mt-3 flex gap-2">
                        <button
                            disabled={working || acc.status === "VERIFIED"}
                            onClick={() => review("VERIFIED")}
                            className={`${btn} bg-green-600 text-white hover:bg-green-700`}
                        >
                            <CheckCircle2 size={14} /> Verify
                        </button>
                        <button disabled={working} onClick={() => review("REJECTED")} className={`${btn} bg-red-50 text-red-700 hover:bg-red-100`}>
                            <XCircle size={14} /> Reject
                        </button>
                    </div>
                </>
            )}
        </section>
    );
}