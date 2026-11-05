import { useMemo, useState } from "react";
import {
    RefreshCw,
    AlertCircle,
    Search,
    ArrowUpDown,
    ArrowUp,
    ArrowDown,
    Package,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";

type OdooProduct = {
    id: number | string;
    name: string;
    qty_available: number | string;
};

type SortKey = "name" | "id" | "qty_available";
type SortDir = "asc" | "desc";

type Props = {
    odooProducts: OdooProduct[];
    odooStockLoading: boolean;
    odooStockError?: string | null;
    loadOdooStock: () => void;
    pageSize?: number;
};

export default function OdooStockTable({
    odooProducts,
    odooStockLoading,
    odooStockError,
    loadOdooStock,
    pageSize = 10,
}: Props) {
    const [query, setQuery] = useState("");
    const [sortKey, setSortKey] = useState<SortKey>("name");
    const [sortDir, setSortDir] = useState<SortDir>("asc");
    const [page, setPage] = useState(1);

    // ---- Derived: search + sort ----
    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        const list = q
            ? odooProducts.filter(
                (p) =>
                    p.name?.toLowerCase().includes(q) ||
                    String(p.id).toLowerCase().includes(q),
            )
            : odooProducts;

        const sorted = [...list].sort((a, b) => {
            const dir = sortDir === "asc" ? 1 : -1;
            if (sortKey === "qty_available") {
                return (Number(a.qty_available) - Number(b.qty_available)) * dir;
            }
            if (sortKey === "id") {
                return String(a.id).localeCompare(String(b.id), undefined, {
                    numeric: true,
                }) * dir;
            }
            return String(a.name).localeCompare(String(b.name)) * dir;
        });

        return sorted;
    }, [odooProducts, query, sortKey, sortDir]);

    // ---- Derived: pagination ----
    const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
    const currentPage = Math.min(page, totalPages);
    const paginated = useMemo(
        () => filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize),
        [filtered, currentPage, pageSize],
    );

    // ---- Derived: summary stats ----
    const stats = useMemo(() => {
        let low = 0;
        let out = 0;
        let total = 0;
        for (const p of odooProducts) {
            const q = Number(p.qty_available) || 0;
            total += q;
            if (q <= 0) out++;
            else if (q < 10) low++;
        }
        return { low, out, total };
    }, [odooProducts]);

    const toggleSort = (key: SortKey) => {
        if (sortKey === key) {
            setSortDir((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortKey(key);
            setSortDir("asc");
        }
        setPage(1);
    };

    const SortIcon = ({ column }: { column: SortKey }) => {
        if (sortKey !== column)
            return <ArrowUpDown className="h-3.5 w-3.5 opacity-40" />;
        return sortDir === "asc" ? (
            <ArrowUp className="h-3.5 w-3.5" />
        ) : (
            <ArrowDown className="h-3.5 w-3.5" />
        );
    };

    const showEmptyState = !odooStockLoading && filtered.length === 0;
    const showInitialLoading = odooStockLoading && odooProducts.length === 0;

    return (
        <section className="space-y-5">
            {/* Header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                        Odoo Live Stock
                    </h2>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                        Current inventory fetched directly from Odoo
                    </p>
                </div>

                <button
                    type="button"
                    onClick={loadOdooStock}
                    disabled={odooStockLoading}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm transition-colors hover:bg-gray-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:hover:bg-gray-800 dark:focus-visible:ring-offset-gray-900"
                >
                    <RefreshCw
                        className={`h-4 w-4 ${odooStockLoading ? "animate-spin" : ""}`}
                        strokeWidth={2.25}
                    />
                    {odooStockLoading ? "Refreshing..." : "Refresh Stock"}
                </button>
            </div>

            {/* Error banner */}
            {odooStockError && (
                <div
                    role="alert"
                    className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400"
                >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2.25} />
                    <span>{odooStockError}</span>
                </div>
            )}

            {/* Summary stat chips */}
            {!showInitialLoading && odooProducts.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    <StatCard label="Total SKUs" value={odooProducts.length} />
                    <StatCard label="Units on Hand" value={stats.total.toLocaleString()} />
                    <StatCard label="Low Stock" value={stats.low} tone="amber" />
                    <StatCard label="Out of Stock" value={stats.out} tone="red" />
                </div>
            )}

            {/* Search bar */}
            {!showInitialLoading && odooProducts.length > 0 && (
                <div className="relative">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => {
                            setQuery(e.target.value);
                            setPage(1);
                        }}
                        placeholder="Search by product name or ID..."
                        className="w-full rounded-lg border border-gray-200 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 placeholder-gray-400 shadow-sm transition-colors focus:border-amber-500 focus:outline-none focus:ring-2 focus:ring-amber-500/20 dark:border-gray-700 dark:bg-gray-900 dark:text-white dark:placeholder-gray-500"
                    />
                </div>
            )}

            {/* Body */}
            {showInitialLoading ? (
                <TableSkeleton rows={6} />
            ) : odooProducts.length === 0 ? (
                <EmptyState
                    title="No stock data available"
                    message="Try refreshing to fetch the latest inventory from Odoo."
                />
            ) : showEmptyState ? (
                <EmptyState
                    title="No matching products"
                    message={`No results for "${query}". Try a different search term.`}
                />
            ) : (
                <>
                    <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b border-gray-200 bg-gray-50/80 text-xs uppercase tracking-wider text-gray-500 dark:border-gray-800 dark:bg-gray-800/60 dark:text-gray-400">
                                    <tr>
                                        <SortableTh
                                            label="Odoo Product"
                                            active={sortKey === "name"}
                                            onClick={() => toggleSort("name")}
                                            icon={<SortIcon column="name" />}
                                        />
                                        <SortableTh
                                            label="Product ID"
                                            active={sortKey === "id"}
                                            onClick={() => toggleSort("id")}
                                            icon={<SortIcon column="id" />}
                                            className="w-40"
                                        />
                                        <SortableTh
                                            label="On Hand"
                                            active={sortKey === "qty_available"}
                                            onClick={() => toggleSort("qty_available")}
                                            icon={<SortIcon column="qty_available" />}
                                            className="w-32 text-right"
                                            align="right"
                                        />
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                    {paginated.map((product) => {
                                        const qty = Number(product.qty_available) || 0;
                                        const tone = getStockTone(qty);

                                        return (
                                            <tr
                                                key={product.id}
                                                className="transition-colors hover:bg-gray-50/70 dark:hover:bg-gray-800/40"
                                            >
                                                <td className="px-4 py-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400">
                                                            <Package className="h-4 w-4" />
                                                        </div>
                                                        <span className="font-medium text-gray-900 dark:text-white">
                                                            {product.name || "—"}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <span className="inline-flex rounded-md bg-gray-100 px-2 py-1 font-mono text-xs text-gray-600 dark:bg-gray-800 dark:text-gray-400">
                                                        #{product.id}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3 text-right">
                                                    <span
                                                        className={`inline-flex min-w-12 items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums ${tone.badge}`}
                                                    >
                                                        <span
                                                            className={`h-1.5 w-1.5 rounded-full ${tone.dot}`}
                                                        />
                                                        {qty}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Pagination + footer */}
                    <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                            Showing{" "}
                            <span className="font-medium text-gray-700 dark:text-gray-300">
                                {(currentPage - 1) * pageSize + 1}–
                                {Math.min(currentPage * pageSize, filtered.length)}
                            </span>{" "}
                            of{" "}
                            <span className="font-medium text-gray-700 dark:text-gray-300">
                                {filtered.length}
                            </span>{" "}
                            products
                        </p>

                        {totalPages > 1 && (
                            <div className="flex items-center gap-1">
                                <button
                                    type="button"
                                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                    aria-label="Previous page"
                                >
                                    <ChevronLeft className="h-4 w-4" />
                                </button>
                                <span className="px-2 text-xs font-medium text-gray-600 dark:text-gray-300">
                                    Page {currentPage} of {totalPages}
                                </span>
                                <button
                                    type="button"
                                    onClick={() =>
                                        setPage((p) => Math.min(totalPages, p + 1))
                                    }
                                    disabled={currentPage === totalPages}
                                    className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-gray-200 text-gray-600 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
                                    aria-label="Next page"
                                >
                                    <ChevronRight className="h-4 w-4" />
                                </button>
                            </div>
                        )}
                    </div>
                </>
            )}
        </section>
    );
}

/* -------------------- Helpers -------------------- */

function getStockTone(qty: number) {
    if (qty <= 0)
        return {
            badge:
                "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400",
            dot: "bg-red-500",
        };
    if (qty < 10)
        return {
            badge:
                "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
            dot: "bg-amber-500",
        };
    return {
        badge:
            "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
        dot: "bg-emerald-500",
    };
}

function SortableTh({
    label,
    active,
    onClick,
    icon,
    className = "",
    align = "left",
}: {
    label: string;
    active: boolean;
    onClick: () => void;
    icon: React.ReactNode;
    className?: string;
    align?: "left" | "right";
}) {
    return (
        <th scope="col" className={`px-4 py-3 font-medium ${className}`}>
            <button
                type="button"
                onClick={onClick}
                className={`inline-flex items-center gap-1.5 transition-colors hover:text-gray-900 dark:hover:text-white ${active ? "text-gray-900 dark:text-white" : ""
                    } ${align === "right" ? "ml-auto" : ""}`}
            >
                {label}
                {icon}
            </button>
        </th>
    );
}

function StatCard({
    label,
    value,
    tone = "default",
}: {
    label: string;
    value: number | string;
    tone?: "default" | "amber" | "red";
}) {
    const toneClasses = {
        default: "text-gray-900 dark:text-white",
        amber: "text-amber-600 dark:text-amber-400",
        red: "text-red-600 dark:text-red-400",
    }[tone];

    return (
        <div className="rounded-lg border border-gray-200 bg-white p-3 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                {label}
            </p>
            <p className={`mt-1 text-xl font-bold tabular-nums ${toneClasses}`}>
                {value}
            </p>
        </div>
    );
}

function EmptyState({ title, message }: { title: string; message: string }) {
    return (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-gray-200 bg-gray-50/50 px-6 py-14 text-center dark:border-gray-800 dark:bg-gray-900/40">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                <Package className="h-7 w-7 text-gray-400" />
            </div>
            <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                {title}
            </h3>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{message}</p>
        </div>
    );
}

function TableSkeleton({ rows = 6 }: { rows?: number }) {
    return (
        <div
            className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900"
            aria-busy="true"
            aria-live="polite"
        >
            <div className="h-11 border-b border-gray-200 bg-gray-50/80 dark:border-gray-800 dark:bg-gray-800/60" />
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {Array.from({ length: rows }).map((_, i) => (
                    <div key={i} className="flex items-center gap-4 px-4 py-3.5">
                        <div className="h-8 w-8 animate-pulse rounded-lg bg-gray-200 dark:bg-gray-800" />
                        <div className="h-4 flex-1 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                        <div className="h-6 w-16 animate-pulse rounded bg-gray-200 dark:bg-gray-800" />
                        <div className="h-6 w-14 animate-pulse rounded-full bg-gray-200 dark:bg-gray-800" />
                    </div>
                ))}
            </div>
        </div>
    );
}