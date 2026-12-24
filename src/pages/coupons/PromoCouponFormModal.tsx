import { useEffect, useState } from "react";
import { toast } from "sonner";
import Modal from "../../component/Table/Modal";
import { errorText } from "../../utils/friendlyError";
import {
    createPromoCoupon,
    updatePromoCoupon,
    TARGET_LABELS,
    type CouponTarget,
    type DiscountType,
    type PromoCoupon,
    type PromoCouponInput,
} from "../../service/promoCouponApi";

type Props = {
    open: boolean;
    coupon: PromoCoupon | null; // null: add a new one
    onClose: () => void;
    onDone: () => void;
};

const inputClass =
    "w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 dark:text-white px-3 py-2 outline-none focus:border-yellow-500";
const labelClass = "block text-sm font-medium mb-1 dark:text-gray-200";
const TARGETS: CouponTarget[] = ["RPC", "COURSE", "SERVICE", "PRODUCT"];

type Form = {
    code: string; title: string; description: string; discountType: DiscountType; discountValue: string;
    maxDiscount: string; minAmount: string; appliesTo: CouponTarget[]; welcomeOffer: boolean; newUsersOnly: boolean;
    showOnHome: boolean; active: boolean; startsAt: string; expiresAt: string; usageLimit: string; perUserLimit: string; razorpayRef: string;
};

const EMPTY: Form = {
    code: "", title: "", description: "", discountType: "PERCENT", discountValue: "", maxDiscount: "", minAmount: "",
    appliesTo: ["RPC"], welcomeOffer: false, newUsersOnly: true, showOnHome: false, active: true, startsAt: "", expiresAt: "",
    usageLimit: "", perUserLimit: "1", razorpayRef: "",
};

/** "2026-12-21T10:30:00" -> "2026-12-21T10:30" for a datetime-local box */
const toInput = (v?: string | null) => (v ? v.slice(0, 16) : "");
const toApi = (v: string) => (v ? `${v}:00` : null);
const num = (v: string) => (v.trim() === "" ? null : Number(v));

export default function PromoCouponFormModal({ open, coupon, onClose, onDone }: Props) {
    const [form, setForm] = useState<Form>(EMPTY);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (!open) return;
        setError("");
        setForm(coupon ? {
            code: coupon.code, title: coupon.title, description: coupon.description ?? "",
            discountType: coupon.discountType, discountValue: String(coupon.discountValue ?? ""),
            maxDiscount: coupon.maxDiscount != null ? String(coupon.maxDiscount) : "",
            minAmount: coupon.minAmount != null ? String(coupon.minAmount) : "",
            appliesTo: coupon.appliesTo ?? [], welcomeOffer: coupon.welcomeOffer, newUsersOnly: coupon.newUsersOnly,
            showOnHome: coupon.showOnHome ?? false, active: coupon.active, startsAt: toInput(coupon.startsAt), expiresAt: toInput(coupon.expiresAt),
            usageLimit: coupon.usageLimit != null ? String(coupon.usageLimit) : "",
            perUserLimit: String(coupon.perUserLimit ?? 1), razorpayRef: coupon.razorpayRef ?? "",
        } : EMPTY);
    }, [open, coupon]);

    const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm((f) => ({ ...f, [key]: value }));
    const toggleTarget = (t: CouponTarget) =>
        set("appliesTo", form.appliesTo.includes(t) ? form.appliesTo.filter((x) => x !== t) : [...form.appliesTo, t]);

    const save = async (e: React.FormEvent) => {
        e.preventDefault();
        setError("");
        const value = Number(form.discountValue);
        if (!form.code.trim() || !form.title.trim()) return setError("Code and title are needed");
        if (!(value > 0)) return setError("Discount must be more than 0");
        if (form.discountType === "PERCENT" && value > 100) return setError("Percent discount can't be more than 100");
        if (form.appliesTo.length === 0) return setError("Pick where the coupon works");

        const body: PromoCouponInput = {
            code: form.code.trim().toUpperCase(),
            title: form.title.trim(),
            description: form.description.trim() || null,
            discountType: form.discountType,
            discountValue: value,
            maxDiscount: form.discountType === "PERCENT" ? num(form.maxDiscount) : null,
            minAmount: num(form.minAmount),
            appliesTo: form.appliesTo,
            welcomeOffer: form.welcomeOffer,
            newUsersOnly: form.newUsersOnly,
            showOnHome: form.showOnHome,
            active: form.active,
            startsAt: toApi(form.startsAt),
            expiresAt: toApi(form.expiresAt),
            usageLimit: num(form.usageLimit),
            perUserLimit: num(form.perUserLimit) ?? 1,
            razorpayRef: form.razorpayRef.trim() || null,
        };
        setSaving(true);
        try {
            if (coupon) await updatePromoCoupon(coupon.id, body);
            else await createPromoCoupon(body);
            toast.success(coupon ? "Coupon updated" : "Coupon added");
            onDone();
        } catch (err) {
            setError(errorText(err, "Could not save the coupon"));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal open={open} title={coupon ? `Edit coupon ${coupon.code}` : "Add coupon"} onClose={saving ? () => { } : onClose} size="lg">
            <form onSubmit={save} className="space-y-4">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    Add the same code you made in Razorpay. The app works out the offer price from the discount you set here.
                </p>
                <div className="grid gap-4 md:grid-cols-2">
                    <label>
                        <span className={labelClass}>Coupon code *</span>
                        <input className={`${inputClass} font-mono uppercase`} maxLength={40} value={form.code}
                            onChange={(e) => set("code", e.target.value.replace(/\s/g, ""))} placeholder="RPC50" required />
                    </label>
                    <label>
                        <span className={labelClass}>Razorpay offer / coupon ID</span>
                        <input className={inputClass} maxLength={80} value={form.razorpayRef} onChange={(e) => set("razorpayRef", e.target.value)} placeholder="For your reference" />
                    </label>
                    <label className="md:col-span-2">
                        <span className={labelClass}>Title (shown in the app) *</span>
                        <input className={inputClass} maxLength={120} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="50% off on RPC training" required />
                    </label>
                    <label className="md:col-span-2">
                        <span className={labelClass}>Description</span>
                        <textarea className={inputClass} rows={2} maxLength={500} value={form.description} onChange={(e) => set("description", e.target.value)} />
                    </label>

                    <fieldset>
                        <legend className={labelClass}>Discount *</legend>
                        <div className="flex gap-2">
                            <select className={`${inputClass} w-36`} value={form.discountType} onChange={(e) => set("discountType", e.target.value as DiscountType)} aria-label="Discount type">
                                <option value="PERCENT">Percent %</option>
                                <option value="FLAT">Flat ₹</option>
                            </select>
                            <input className={inputClass} type="number" min={1} max={form.discountType === "PERCENT" ? 100 : undefined} step="any"
                                value={form.discountValue} onChange={(e) => set("discountValue", e.target.value)} aria-label="Discount value" required />
                        </div>
                    </fieldset>
                    {form.discountType === "PERCENT" ? (
                        <label>
                            <span className={labelClass}>Max discount ₹ (optional)</span>
                            <input className={inputClass} type="number" min={1} value={form.maxDiscount} onChange={(e) => set("maxDiscount", e.target.value)} />
                        </label>
                    ) : <div />}

                    <fieldset className="md:col-span-2">
                        <legend className={labelClass}>Works on *</legend>
                        <div className="flex flex-wrap gap-2">
                            {TARGETS.map((t) => {
                                const on = form.appliesTo.includes(t);
                                return (
                                    <button key={t} type="button" onClick={() => toggleTarget(t)} aria-pressed={on}
                                        className={`rounded-full border px-4 py-1.5 text-sm font-medium ${on
                                            ? "border-yellow-500 bg-yellow-50 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300"
                                            : "border-gray-300 text-gray-600 dark:border-gray-700 dark:text-gray-300"}`}>
                                        {TARGET_LABELS[t]}
                                    </button>
                                );
                            })}
                        </div>
                    </fieldset>

                    <label>
                        <span className={labelClass}>Minimum price ₹ (optional)</span>
                        <input className={inputClass} type="number" min={0} value={form.minAmount} onChange={(e) => set("minAmount", e.target.value)} />
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                        <label>
                            <span className={labelClass}>Total uses</span>
                            <input className={inputClass} type="number" min={1} value={form.usageLimit} onChange={(e) => set("usageLimit", e.target.value)} placeholder="No limit" />
                        </label>
                        <label>
                            <span className={labelClass}>Uses per user</span>
                            <input className={inputClass} type="number" min={1} value={form.perUserLimit} onChange={(e) => set("perUserLimit", e.target.value)} />
                        </label>
                    </div>
                    <label>
                        <span className={labelClass}>Starts</span>
                        <input className={inputClass} type="datetime-local" value={form.startsAt} onChange={(e) => set("startsAt", e.target.value)} />
                    </label>
                    <label>
                        <span className={labelClass}>Ends</span>
                        <input className={inputClass} type="datetime-local" value={form.expiresAt} onChange={(e) => set("expiresAt", e.target.value)} />
                    </label>
                </div>

                <div className="space-y-2 rounded-lg border border-gray-200 p-3 dark:border-gray-700">
                    <label className="flex items-start gap-2 text-sm dark:text-gray-200">
                        <input type="checkbox" className="mt-1" checked={form.welcomeOffer} onChange={(e) => set("welcomeOffer", e.target.checked)} />
                        <span><b>Show in the app's welcome popup.</b> Users see it once and tap Claim to copy the code. Only one coupon can be the welcome offer; turning this on turns it off for the others.</span>
                    </label>
                    {form.welcomeOffer && (
                        <label className="ml-6 flex items-start gap-2 text-sm dark:text-gray-200">
                            <input type="checkbox" className="mt-1" checked={form.newUsersOnly} onChange={(e) => set("newUsersOnly", e.target.checked)} />
                            <span>Only users who sign up from now on (untick to show it to existing users too)</span>
                        </label>
                    )}
                    <label className="flex items-start gap-2 text-sm dark:text-gray-200">
                        <input type="checkbox" className="mt-1" checked={form.showOnHome} onChange={(e) => set("showOnHome", e.target.checked)} />
                        <span><b>Show on the app's Home screen.</b> Everyone sees this code in the offer banner, so keep it off for private coupons. The banner uses the title above, counts down to the end date, and goes away by itself when the coupon ends or is fully used.</span>
                    </label>
                    {form.showOnHome && !form.expiresAt && (
                        <p className="ml-6 text-xs text-gray-600 dark:text-gray-400">No end date is set, so the banner shows without a countdown.</p>
                    )}
                    <label className="flex items-center gap-2 text-sm dark:text-gray-200">
                        <input type="checkbox" checked={form.active} onChange={(e) => set("active", e.target.checked)} />
                        Active (users can apply it)
                    </label>
                </div>

                {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
                <div className="flex justify-end gap-2">
                    <button type="button" onClick={onClose} disabled={saving} className="rounded-lg border border-gray-300 px-4 py-2 text-sm dark:border-gray-700 dark:text-gray-200">Cancel</button>
                    <button type="submit" disabled={saving} className="rounded-lg bg-yellow-500 px-4 py-2 text-sm font-semibold text-white hover:bg-yellow-600 disabled:opacity-60">
                        {saving ? "Saving..." : coupon ? "Save" : "Add coupon"}
                    </button>
                </div>
            </form>
        </Modal>
    );
}
