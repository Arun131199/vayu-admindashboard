import { useEffect, useState } from "react";
import { TicketPercent } from "lucide-react";
import { lookupCouponUsage, rupees, TARGET_LABELS, type CouponRedemption } from "../../service/promoCouponApi";

/**
 * Shows the coupon used on a booking or order, with the price before and after it.
 * Shows nothing when no coupon was used.
 */
export default function CouponUsedPanel({ reference, payment }: { reference?: string | null; payment?: string | null }) {
    const [used, setUsed] = useState<CouponRedemption | null>(null);

    useEffect(() => {
        let cancelled = false;
        setUsed(null);
        if (!reference && !payment) return undefined;
        // By booking id first; a service booking made before it was linked is found by its payment id
        lookupCouponUsage(reference, null)
            .then((r) => r ?? (payment ? lookupCouponUsage(null, payment) : null))
            .then((r) => { if (!cancelled) setUsed(r); })
            .catch(() => { /* the details page still works without it */ });
        return () => { cancelled = true; };
    }, [reference, payment]);

    if (!used) return null;

    return (
        <div className="md:col-span-2 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-800 dark:bg-emerald-950/40">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                <TicketPercent size={16} aria-hidden />
                Coupon used: <span className="font-mono">{used.code}</span>
                <span className="font-normal text-emerald-700 dark:text-emerald-400">({TARGET_LABELS[used.target] ?? used.target})</span>
            </div>
            <dl className="mt-2 grid grid-cols-3 gap-3 text-sm">
                <div>
                    <dt className="text-gray-500 dark:text-gray-400">Price</dt>
                    <dd className="text-gray-900 line-through dark:text-gray-200">{rupees(used.originalAmount)}</dd>
                </div>
                <div>
                    <dt className="text-gray-500 dark:text-gray-400">Discount</dt>
                    <dd className="text-emerald-700 dark:text-emerald-400">-{rupees(used.discountAmount)}</dd>
                </div>
                <div>
                    <dt className="text-gray-500 dark:text-gray-400">Offer price</dt>
                    <dd className="font-semibold text-gray-900 dark:text-white">{rupees(used.finalAmount)}</dd>
                </div>
            </dl>
            {used.usedAt && (
                <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">Used on {new Date(used.usedAt).toLocaleString("en-IN")}</p>
            )}
        </div>
    );
}
