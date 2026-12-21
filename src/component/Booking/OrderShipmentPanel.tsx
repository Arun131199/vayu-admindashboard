import { useEffect, useState } from "react";
import { Truck, Save, X } from "lucide-react";
import { toast } from "sonner";
import { errorText } from "../../utils/friendlyError";
import { useAuth } from "../../context/AuthContext";
import { clearOrderShipment, saveOrderShipment, type OrderRow } from "../../service/orderApi";
import { confirmDialog } from "../Popup/confirmDialog";

const COURIERS = ["DTDC", "Delhivery", "Blue Dart", "India Post", "Professional Courier", "ST Courier", "Ekart", "Xpressbees", "Shiprocket", "Own delivery"];
const CLOSED = ["CANCELLED", "REFUNDED", "RETURNED"];

/** Courier name and tracking ID of a store order. The customer sees them in the app's Track Order. */
export default function OrderShipmentPanel({ order, onChange }: { order: OrderRow; onChange: (order: OrderRow) => void }) {
    const { permissions } = useAuth();
    const canEdit = !!permissions?.includes("ORDER_UPDATE");
    const [courierName, setCourier] = useState(order.courierName ?? "");
    const [trackingNumber, setNumber] = useState(order.trackingNumber ?? "");
    const [trackingUrl, setUrl] = useState(order.trackingUrl ?? "");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        setCourier(order.courierName ?? "");
        setNumber(order.trackingNumber ?? "");
        setUrl(order.trackingUrl ?? "");
    }, [order.courierName, order.trackingNumber, order.trackingUrl]);

    const closed = CLOSED.includes(order.orderStatus);
    if (closed && !order.trackingNumber) return null;

    const dirty =
        courierName.trim() !== (order.courierName ?? "") ||
        trackingNumber.trim() !== (order.trackingNumber ?? "") ||
        trackingUrl.trim() !== (order.trackingUrl ?? "");

    const save = async () => {
        if (!courierName.trim() || !trackingNumber.trim()) {
            toast.error("Please enter the courier name and tracking ID");
            return;
        }
        setBusy(true);
        try {
            const updated = await saveOrderShipment(order.id, {
                courierName: courierName.trim(),
                trackingNumber: trackingNumber.trim(),
                trackingUrl: trackingUrl.trim() || undefined,
            });
            onChange(updated);
            toast.success("Tracking ID saved. The customer can see it in the app.");
        } catch (e) {
            toast.error(errorText(e, "Could not save the tracking ID"));
        } finally {
            setBusy(false);
        }
    };

    const remove = async () => {
        if (!(await confirmDialog({ title: "Remove?", message: "Remove the tracking ID from this order?", type: "danger", confirmText: "Remove" }))) return;
        setBusy(true);
        try {
            onChange(await clearOrderShipment(order.id));
            toast.success("Tracking ID removed");
        } catch (e) {
            toast.error(errorText(e, "Could not remove the tracking ID"));
        } finally {
            setBusy(false);
        }
    };

    const input =
        "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 disabled:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:disabled:bg-gray-800/60";

    return (
        <div className="md:col-span-2 space-y-3 rounded-lg border border-yellow-200 bg-yellow-50/60 p-4 dark:border-yellow-900 dark:bg-yellow-950/20">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
                    <Truck size={18} className="text-yellow-600" /> Shipment & Tracking
                </p>
                {order.shipmentUpdatedAt && order.trackingNumber && (
                    <span className="text-xs text-gray-500">Updated {new Date(order.shipmentUpdatedAt).toLocaleString("en-IN")}</span>
                )}
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <label className="space-y-1 text-sm">
                    <span className="font-medium text-gray-600 dark:text-gray-400">Courier *</span>
                    <input list="courier-list" className={input} value={courierName} onChange={(e) => setCourier(e.target.value)} placeholder="e.g. DTDC" maxLength={100} disabled={!canEdit || busy || closed} />
                    <datalist id="courier-list">
                        {COURIERS.map((c) => <option key={c} value={c} />)}
                    </datalist>
                </label>
                <label className="space-y-1 text-sm">
                    <span className="font-medium text-gray-600 dark:text-gray-400">Tracking ID *</span>
                    <input className={input} value={trackingNumber} onChange={(e) => setNumber(e.target.value)} placeholder="e.g. D12345678" maxLength={100} disabled={!canEdit || busy || closed} />
                </label>
                <label className="space-y-1 text-sm">
                    <span className="font-medium text-gray-600 dark:text-gray-400">Tracking link (optional)</span>
                    <input className={input} value={trackingUrl} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." maxLength={500} disabled={!canEdit || busy || closed} />
                </label>
            </div>

            {canEdit && !closed && (
                <div className="flex flex-wrap items-center gap-3">
                    <button
                        type="button"
                        onClick={save}
                        disabled={busy || !dirty}
                        className="inline-flex items-center gap-2 rounded-md bg-yellow-500 px-4 py-2 text-sm font-semibold text-white hover:bg-yellow-600 disabled:opacity-50"
                    >
                        <Save size={16} /> {busy ? "Saving..." : order.trackingNumber ? "Update tracking" : "Save tracking"}
                    </button>
                    {order.trackingNumber && (
                        <button
                            type="button"
                            onClick={remove}
                            disabled={busy}
                            className="inline-flex items-center gap-2 rounded-md border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 disabled:opacity-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                        >
                            <X size={16} /> Remove
                        </button>
                    )}
                    <p className="text-xs text-gray-500">The customer gets a notification and sees this in Track Order.</p>
                </div>
            )}
        </div>
    );
}
