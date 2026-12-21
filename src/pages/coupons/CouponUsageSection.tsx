import { errorText } from "../../utils/friendlyError";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RefreshCw, TicketPercent } from "lucide-react";
import type { ColumnDef } from "../../component/Table/tableTypes";
import { defaultTableActionFeatures, type TableActionFeatures } from "../../utils/tableDataProps";
import Table from "../../component/Table/Table";
import api from "../../service/api";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { hasPermission } from "../../utils/permissions";
import { confirmDialog } from "../../component/Popup/confirmDialog";


export interface CouponUsageRow {
    code: string;
    discountPercent: number;
    issuedCount: number;
    usedCount: number;
    activeCount: number;
    maxUserLimit: number;
    remainingQuota: number;
}

export default function CouponUsageSection() {
    const { permissions } = useAuth();
    const canUpdate = hasPermission(permissions, "COUPONS", "UPDATE");
    const [rows, setRows] = useState<CouponUsageRow[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    // Archiving only hides a coupon code from this report; the coupon itself keeps working.
    const [viewMode, setViewMode] = useState<"live" | "archived">("live");

    const loadUsageStats = useCallback(async () => {
        setLoading(true);
        setError("");
        try {
            const res = await api.get("/v1/coupons/admin/usage", {
                params: { archived: viewMode === "archived" },
            });
            const list = res?.data?.data;
            setRows(Array.isArray(list) ? list : []);
        } catch (err: any) {
            setError(
                errorText(err, "Unable to load coupon usage stats")
            );
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [viewMode]);

    const handleArchiveSelected = async (selected: CouponUsageRow[]) => {
        await api.patch("/v1/coupons/admin/usage/archive", { codes: selected.map((r) => r.code) });
        await loadUsageStats();
    };

    const handleRestore = async (row: CouponUsageRow) => {
        if (!(await confirmDialog({ title: "Show again?", message: `Show "${row.code}" in the coupon usage report again?`, type: "info", confirmText: "Show" }))) return;
        try {
            await api.patch(`/v1/coupons/admin/usage/${encodeURIComponent(row.code)}/restore`);
            toast.success(`Coupon "${row.code}" restored`);
            await loadUsageStats();
        } catch {
            toast.error("Failed to restore coupon code");
        }
    };

    useEffect(() => {
        void loadUsageStats();
    }, [loadUsageStats]);

    const columns = useMemo<ColumnDef<CouponUsageRow>[]>(
        () => [
            {
                key: "code",
                header: "Coupon Code",
                sortable: true,
                accessor: (r) => r.code,
                widthClassName: "w-44",
                cell: (r) => (
                    <span className="inline-flex items-center gap-1.5 rounded-md border border-yellow-200 bg-yellow-50 px-2.5 py-1 font-mono text-xs font-bold text-yellow-800">
                        <TicketPercent size={14} />
                        {r.code}
                    </span>
                ),
            },
            {
                key: "discountPercent",
                header: "Discount",
                sortable: true,
                accessor: (r) => `${r.discountPercent}%`,
                widthClassName: "w-32",
                cell: (r) => (
                    <span className="font-semibold text-gray-900 dark:text-white">
                        {r.discountPercent}%
                    </span>
                ),
            },
            {
                key: "usedCount",
                header: "Used Count",
                sortable: true,
                accessor: (r) => r.usedCount,
                widthClassName: "w-32",
                cell: (r) => (
                    <span className="font-bold text-green-600 dark:text-green-400">
                        {r.usedCount}
                    </span>
                ),
            },
            {
                key: "issuedCount",
                header: "Issued / Limit",
                sortable: true,
                accessor: (r) => `${r.issuedCount} / ${r.maxUserLimit}`,
                widthClassName: "w-36",
                cell: (r) => (
                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                        {r.issuedCount} / {r.maxUserLimit}
                    </span>
                ),
            },
            {
                key: "activeCount",
                header: "Unused (Active)",
                sortable: true,
                accessor: (r) => r.activeCount,
                widthClassName: "w-36",
                cell: (r) => (
                    <span className="font-medium text-blue-600 dark:text-blue-400">
                        {r.activeCount}
                    </span>
                ),
            },
            {
                key: "remainingQuota",
                header: "Quota Left",
                sortable: true,
                accessor: (r) => r.remainingQuota,
                widthClassName: "w-32",
                cell: (r) => (
                    <span className="font-medium text-gray-700 dark:text-gray-300">
                        {r.remainingQuota}
                    </span>
                ),
            },
        ],
        []
    );

    const tableFeatures: TableActionFeatures = {
        ...defaultTableActionFeatures,
        showDateFilter: false,
        showEdit: false,
        showDelete: false,
        showArchive: viewMode === "live" && canUpdate,
        showExport: false,
        showImport: false,
    };

    return (
        <section className="">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3 dark:border-gray-800">
                <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                        {viewMode === "live" ? "Coupon Usage" : "Archived Coupons"}
                    </h2>
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        {viewMode === "live"
                            ? "Coupon usage count and user quota summary"
                            : "Hidden from the usage report — the coupons still work"}
                    </p>
                </div>

                {viewMode === "archived" && (
                    <button
                        type="button"
                        onClick={() => setViewMode("live")}
                        className="rounded-lg bg-gray-500 px-3.5 py-2 text-xs font-semibold text-white hover:bg-gray-600"
                    >
                        ← Back to Coupons
                    </button>
                )}

                <button
                    type="button"
                    onClick={() => void loadUsageStats()}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 cursor-pointer"
                >
                    <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                    <span>{loading ? "Refreshing..." : "Refresh"}</span>
                </button>
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
                    {error}
                </div>
            )}

            <Table<CouponUsageRow>
                key={viewMode}
                data={rows}
                columns={columns}
                rowKey={(row: CouponUsageRow) => row.code}
                mode="client"
                loading={loading}
                tableActionFeatures={tableFeatures}
                showRowActions={viewMode === "archived" && canUpdate}
                onRefresh={() => void loadUsageStats()}
                onArchiveSelected={viewMode === "live" && canUpdate ? handleArchiveSelected : undefined}
                onShowArchive={() => setViewMode("archived")}
                renderRowActions={viewMode === "archived" && canUpdate ? (row) => (
                    <button
                        type="button"
                        onClick={() => handleRestore(row)}
                        className="rounded-md bg-green-600 px-3 py-1 text-xs font-semibold text-white hover:bg-green-700"
                    >
                        Restore
                    </button>
                ) : undefined}
            />
        </section>
    );
}