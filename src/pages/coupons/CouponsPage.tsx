import { useCallback, useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import Table from "../../component/Table/Table";
import type { ColumnDef } from "../../component/Table/tableTypes";
import { useAuth } from "../../context/AuthContext";
import { hasPermission } from "../../utils/permissions";
import { reportLoadError } from "../../utils/friendlyError";
import {
    deletePromoCoupon,
    discountLabel,
    listCouponUsage,
    listPromoCoupons,
    rupees,
    TARGET_LABELS,
    type CouponRedemption,
    type PromoCoupon,
} from "../../service/promoCouponApi";
import PromoCouponFormModal from "./PromoCouponFormModal";
import CouponUsageSection from "./CouponUsageSection";

type Tab = "codes" | "usage" | "test";

const when = (v?: string | null) => (v ? new Date(v).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "-");

function CouponCodes() {
    const { permissions } = useAuth();
    const canAdd = hasPermission(permissions, "COUPONS", "WRITE");
    const canEdit = hasPermission(permissions, "COUPONS", "UPDATE");
    const canDelete = hasPermission(permissions, "COUPONS", "DELETE");
    const [rows, setRows] = useState<PromoCoupon[]>([]);
    const [loading, setLoading] = useState(false);
    const [editing, setEditing] = useState<PromoCoupon | null>(null);
    const [formOpen, setFormOpen] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            setRows(await listPromoCoupons());
        } catch (err) {
            reportLoadError(err, "Coupons could not be loaded. Please refresh and try again");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const columns = useMemo<ColumnDef<PromoCoupon>[]>(() => [
        {
            key: "code", header: "Code", accessor: "code", sortable: true,
            cell: (r) => (
                <div>
                    <span className="font-mono font-semibold">{r.code}</span>
                    {r.welcomeOffer && <span className="ml-2 whitespace-nowrap rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Welcome popup</span>}
                    {r.showOnHome && <span className="ml-2 whitespace-nowrap rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800">Home banner</span>}
                    <div className="text-xs text-gray-500">{r.title}</div>
                </div>
            ),
        },
        { key: "discount", header: "Discount", accessor: "discountValue", cell: (r) => <span>{discountLabel(r)}</span> },
        { key: "appliesTo", header: "Works on", accessor: "appliesTo", cell: (r) => <span>{r.appliesTo.map((t) => TARGET_LABELS[t] ?? t).join(", ")}</span> },
        {
            key: "used", header: "Used", accessor: "usedCount", sortable: true,
            cell: (r) => <span>{r.usedCount}{r.usageLimit ? ` / ${r.usageLimit}` : ""}</span>,
        },
        { key: "expiresAt", header: "Ends", accessor: "expiresAt", cell: (r) => <span>{when(r.expiresAt)}</span> },
        {
            key: "active", header: "Status", accessor: "active",
            cell: (r) => {
                const expired = r.expiresAt && new Date(r.expiresAt) < new Date();
                const label = !r.active ? "Off" : expired ? "Expired" : "Active";
                const tone = label === "Active" ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-700";
                return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>{label}</span>;
            },
        },
    ], []);

    // The table shows "Delete Failed" with the server's reason (e.g. a used coupon) when this throws
    const remove = async (row: PromoCoupon) => {
        await deletePromoCoupon(row.id);
        await load();
    };

    return (
        <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-gray-600 dark:text-gray-400">
                    Coupon codes you made in Razorpay. Users apply them at RPC, course, service and product checkout.
                </p>
                {canAdd && (
                    <button type="button" onClick={() => { setEditing(null); setFormOpen(true); }}
                        className="flex items-center gap-2 rounded-lg bg-yellow-500 px-4 py-2 text-sm font-semibold text-white hover:bg-yellow-600">
                        <Plus size={16} aria-hidden /> Add coupon
                    </button>
                )}
            </div>
            <Table
                data={rows}
                columns={columns}
                rowKey={(r) => String(r.id)}
                mode="client"
                loading={loading}
                onRefresh={load}
                showRowActions={canEdit || canDelete}
                tableActionFeatures={{
                    showView: false, showEdit: canEdit, showDelete: canDelete, showExport: false, showImport: false,
                    showArchive: false, showDateFilter: false, showCustomButton: false,
                }}
                onEditRow={(r) => { setEditing(r); setFormOpen(true); }}
                onDeleteRow={remove}
            />
            <PromoCouponFormModal open={formOpen} coupon={editing} onClose={() => setFormOpen(false)} onDone={() => { setFormOpen(false); load(); }} />
        </div>
    );
}

function CouponUsage() {
    const [rows, setRows] = useState<CouponRedemption[]>([]);
    const [loading, setLoading] = useState(false);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            setRows(await listCouponUsage());
        } catch (err) {
            reportLoadError(err, "Coupon usage could not be loaded. Please refresh and try again");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { load(); }, [load]);

    const columns = useMemo<ColumnDef<CouponRedemption>[]>(() => [
        { key: "usedAt", header: "Used on", accessor: "usedAt", sortable: true, cell: (r) => <span>{when(r.usedAt)}</span> },
        { key: "code", header: "Coupon", accessor: "code", sortable: true, cell: (r) => <span className="font-mono font-semibold">{r.code}</span> },
        {
            key: "user", header: "User", accessor: "userName", sortable: true,
            cell: (r) => <div><div>{r.userName ?? (r.userId ? `User #${r.userId}` : "-")}</div><div className="text-xs text-gray-500">{r.userMobile ?? ""}</div></div>,
        },
        {
            key: "target", header: "For", accessor: "target",
            cell: (r) => <div><div>{TARGET_LABELS[r.target] ?? r.target}</div><div className="font-mono text-xs text-gray-500">{r.referenceId ?? ""}</div></div>,
        },
        { key: "original", header: "Price", accessor: "originalAmount", sortable: true, cell: (r) => <span className="line-through text-gray-500">{rupees(r.originalAmount)}</span> },
        { key: "discount", header: "Discount", accessor: "discountAmount", sortable: true, cell: (r) => <span className="text-emerald-700">-{rupees(r.discountAmount)}</span> },
        { key: "final", header: "Paid price", accessor: "finalAmount", sortable: true, cell: (r) => <span className="font-semibold">{rupees(r.finalAmount)}</span> },
    ], []);

    return (
        <Table
            data={rows}
            columns={columns}
            rowKey={(r) => String(r.id)}
            mode="client"
            loading={loading}
            onRefresh={load}
            dateFilterAccessor="usedAt"
            tableActionFeatures={{
                showView: false, showEdit: false, showDelete: false, showExport: false, showImport: false,
                showArchive: false, showCustomButton: false,
            }}
        />
    );
}

/** Coupons: codes staff add (from Razorpay), where they were used, and the mobile-test coupons. */
export default function CouponsPage() {
    const [tab, setTab] = useState<Tab>("codes");
    const tabs: { key: Tab; label: string }[] = [
        { key: "codes", label: "Coupon codes" },
        { key: "usage", label: "Coupon usage" },
        { key: "test", label: "Mobile test coupons" },
    ];
    return (
        <main className="flex flex-col gap-4 p-2">
            <h1 className="text-xl font-semibold dark:text-white">Coupons</h1>
            <div role="tablist" aria-label="Coupon sections" className="flex gap-1 border-b border-gray-200 dark:border-gray-700">
                {tabs.map((t) => (
                    <button key={t.key} role="tab" type="button" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
                        className={`-mb-px border-b-2 px-4 py-2 text-sm font-medium ${tab === t.key
                            ? "border-yellow-500 text-yellow-700 dark:text-yellow-400"
                            : "border-transparent text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"}`}>
                        {t.label}
                    </button>
                ))}
            </div>
            <div role="tabpanel">
                {tab === "codes" && <CouponCodes />}
                {tab === "usage" && <CouponUsage />}
                {tab === "test" && <CouponUsageSection />}
            </div>
        </main>
    );
}
