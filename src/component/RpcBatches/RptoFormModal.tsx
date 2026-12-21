import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Loader2, MapPin } from "lucide-react";
import Modal from "../Table/Modal";
import { errorText } from "../../utils/friendlyError";
import { createRpto, findMapLocation, rupees, updateRpto, type Rpto } from "../../service/rptoApi";

type Props = {
    open: boolean;
    rpto: Rpto | null; // null: add a new one
    onClose: () => void;
    onDone: () => void;
};

const inputClass =
    "w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 dark:text-white px-3 py-2 outline-none focus:border-yellow-500";
const labelClass = "block text-sm font-medium mb-1 dark:text-gray-200";

const EMPTY = {
    name: "", approvalNumber: "", phone: "", address: "", city: "", state: "Tamil Nadu", postalCode: "",
    mapUrl: "", fee: "41300", allowInitial: false, initialAmount: "2000", active: true,
};

export default function RptoFormModal({ open, rpto, onClose, onDone }: Props) {
    const [form, setForm] = useState(EMPTY);
    const [image, setImage] = useState<File | null>(null);
    const [removeImage, setRemoveImage] = useState(false);
    const [saving, setSaving] = useState(false);
    const [place, setPlace] = useState<{ latitude: number; longitude: number } | null>(null);
    const [finding, setFinding] = useState(false);
    const [mapError, setMapError] = useState("");
    const lookup = useRef(0); // the newest search; answers of older ones are ignored
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

    useEffect(() => {
        // A link still being looked up belongs to the form that was closed
        clearTimeout(timer.current);
        lookup.current += 1;
        if (!open) return;
        setImage(null);
        setRemoveImage(false);
        setMapError("");
        setFinding(false);
        setPlace(rpto?.latitude != null && rpto.longitude != null ? { latitude: rpto.latitude, longitude: rpto.longitude } : null);
        setForm(rpto ? {
            name: rpto.name,
            approvalNumber: rpto.approvalNumber ?? "",
            phone: rpto.phone ?? "",
            address: rpto.address ?? "",
            city: rpto.city ?? "",
            state: rpto.state ?? "",
            postalCode: rpto.postalCode ?? "",
            mapUrl: rpto.mapUrl ?? "",
            fee: String(rpto.fee),
            allowInitial: rpto.initialAmount != null,
            initialAmount: String(rpto.initialAmount ?? 2000),
            active: rpto.active,
        } : EMPTY);
    }, [open, rpto]);

    const preview = useMemo(() => (image ? URL.createObjectURL(image) : null), [image]);
    useEffect(() => () => {
        if (preview) URL.revokeObjectURL(preview);
    }, [preview]);

    const set = <K extends keyof typeof EMPTY>(key: K, value: (typeof EMPTY)[K]) => setForm((f) => ({ ...f, [key]: value }));

    const changeMapUrl = (value: string) => {
        set("mapUrl", value);
        setPlace(null);
        setMapError("");
        clearTimeout(timer.current);
        const id = ++lookup.current;
        const url = value.trim();
        setFinding(!!url);
        if (!url) return;
        timer.current = setTimeout(async () => {
            try {
                const found = await findMapLocation(url);
                if (id === lookup.current) setPlace(found);
            } catch (err) {
                if (id === lookup.current) setMapError(errorText(err, "Could not find the place in this link"));
            } finally {
                if (id === lookup.current) setFinding(false);
            }
        }, 500);
    };
    const fee = Number(form.fee);
    const initial = Number(form.initialAmount);
    const shownImage = preview ?? (removeImage ? null : rpto?.imageUrl);

    const save = async () => {
        if (!form.name.trim() || !form.address.trim() || !form.city.trim()) {
            toast.error("Please enter the name, address and city");
            return;
        }
        if (!(fee > 0)) {
            toast.error("Please enter the full course fee");
            return;
        }
        if (form.allowInitial && !(initial >= 1 && initial < fee)) {
            toast.error("Initial payment must be at least ₹1 and less than the full fee");
            return;
        }
        if (form.mapUrl.trim() && !place) {
            toast.error(finding ? "Please wait, finding the place on the map" : mapError || "Please check the Google Maps link");
            return;
        }
        setSaving(true);
        try {
            const body = {
                name: form.name.trim(),
                approvalNumber: form.approvalNumber.trim() || null,
                phone: form.phone.trim() || null,
                address: form.address.trim(),
                city: form.city.trim(),
                state: form.state.trim() || null,
                postalCode: form.postalCode.trim() || null,
                mapUrl: form.mapUrl.trim() || null,
                latitude: place?.latitude ?? null,
                longitude: place?.longitude ?? null,
                fee,
                initialAmount: form.allowInitial ? initial : null,
                active: form.active,
                removeImage: removeImage && !image,
            };
            if (rpto) await updateRpto(rpto.id, body, image);
            else await createRpto(body, image);
            toast.success(rpto ? "RPTO updated" : "RPTO added");
            onDone();
            onClose();
        } catch (err) {
            toast.error(errorText(err, "Unable to save the RPTO"));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal open={open} title={rpto ? "Edit RPTO" : "Add RPTO"} onClose={onClose} size="md">
            <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <label className="md:col-span-2">
                        <span className={labelClass}>RPTO name *</span>
                        <input className={inputClass} maxLength={150} value={form.name} onChange={(e) => set("name", e.target.value)} />
                    </label>
                    <label>
                        <span className={labelClass}>DGCA approval number</span>
                        <input className={inputClass} maxLength={100} value={form.approvalNumber} onChange={(e) => set("approvalNumber", e.target.value)} />
                    </label>
                    <label>
                        <span className={labelClass}>Phone</span>
                        <input className={inputClass} type="tel" maxLength={20} value={form.phone} onChange={(e) => set("phone", e.target.value)} />
                    </label>
                    <label className="md:col-span-2">
                        <span className={labelClass}>Address *</span>
                        <textarea className={inputClass} rows={2} maxLength={500} value={form.address} onChange={(e) => set("address", e.target.value)} />
                    </label>
                    <label>
                        <span className={labelClass}>City *</span>
                        <input className={inputClass} maxLength={100} value={form.city} onChange={(e) => set("city", e.target.value)} />
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                        <label>
                            <span className={labelClass}>State</span>
                            <input className={inputClass} maxLength={100} value={form.state} onChange={(e) => set("state", e.target.value)} />
                        </label>
                        <label>
                            <span className={labelClass}>Pincode</span>
                            <input className={inputClass} maxLength={10} value={form.postalCode} onChange={(e) => set("postalCode", e.target.value)} />
                        </label>
                    </div>
                    <div className="md:col-span-2 space-y-2">
                        <label className="block">
                            <span className={labelClass}>Google Maps link</span>
                            <input
                                className={inputClass}
                                type="url"
                                value={form.mapUrl}
                                onChange={(e) => changeMapUrl(e.target.value)}
                                placeholder="https://maps.app.goo.gl/..."
                            />
                        </label>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            In Google Maps, open the place, tap Share and copy the link. The app uses it to show the nearest RPTO first.
                        </p>
                        {finding && (
                            <p className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                                <Loader2 size={16} className="animate-spin" /> Finding the place...
                            </p>
                        )}
                        {mapError && <p className="text-sm text-red-600">{mapError}</p>}
                        {place && (
                            <>
                                <iframe
                                    title="RPTO location"
                                    src={`https://www.google.com/maps?q=${place.latitude},${place.longitude}&z=16&output=embed`}
                                    className="h-56 w-full rounded-lg border border-gray-200 dark:border-gray-700"
                                    loading="lazy"
                                />
                                <p className="flex items-center gap-1 text-xs font-medium text-green-600">
                                    <MapPin size={14} /> Check that the pin is on your RPTO.
                                </p>
                            </>
                        )}
                    </div>
                </div>

                <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 space-y-3 dark:border-gray-700 dark:bg-gray-800">
                    <label className="block">
                        <span className={labelClass}>Full course fee (₹) *</span>
                        <input className={inputClass} type="number" min={1} value={form.fee} onChange={(e) => set("fee", e.target.value)} />
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer text-sm font-medium dark:text-gray-200">
                        <input type="checkbox" checked={form.allowInitial} onChange={(e) => set("allowInitial", e.target.checked)} />
                        Also allow a small initial payment
                    </label>
                    {form.allowInitial && (
                        <label className="block">
                            <span className={labelClass}>Initial payment amount (₹) *</span>
                            <input className={inputClass} type="number" min={1} value={form.initialAmount} onChange={(e) => set("initialAmount", e.target.value)} />
                        </label>
                    )}
                    <p className="text-xs text-gray-600 dark:text-gray-400">
                        {form.allowInitial && initial >= 1 && initial < fee
                            ? `In the app: pay ${rupees(initial)} now and ${rupees(fee - initial)} later, or ${rupees(fee)} in full. The seat is confirmed either way.`
                            : "In the app: full payment only."}
                    </p>
                </div>

                <div className="flex items-center gap-4">
                    {shownImage && <img src={shownImage} alt="" className="h-16 w-24 rounded-lg object-cover border border-gray-200 dark:border-gray-700" />}
                    <label className="flex-1">
                        <span className={labelClass}>Photo</span>
                        <input
                            type="file"
                            accept="image/*"
                            className="text-sm dark:text-gray-200"
                            onChange={(e) => setImage(e.target.files?.[0] ?? null)}
                        />
                    </label>
                    {rpto?.imageUrl && !image && !removeImage && (
                        <button type="button" onClick={() => setRemoveImage(true)} className="text-sm text-red-600 hover:underline cursor-pointer">
                            Remove photo
                        </button>
                    )}
                </div>

                <label className="flex items-center gap-2 cursor-pointer text-sm dark:text-gray-200">
                    <input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} />
                    Show in the app
                </label>

                <div className="flex justify-end gap-3 pt-2">
                    <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 dark:text-white cursor-pointer">
                        Cancel
                    </button>
                    <button type="button" onClick={save} disabled={saving} className="px-4 py-2 rounded-lg bg-yellow-500 text-gray-900 font-semibold cursor-pointer disabled:opacity-50">
                        {saving ? "Saving..." : rpto ? "Update" : "Add RPTO"}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
