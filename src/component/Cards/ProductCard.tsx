import { Pencil, Trash2, PackageOpen, ArchiveRestore } from "lucide-react";
import SkeletonBlock from "../Skeleton/SkeletonBlock";
import useInitialLoading from "../../hooks/useInitialLoading";

type productDataProps = {
    type: string;
    modelName: string;
    price: string;
    stock: number;
    status: string;
    id: number | string;
    imageUrl: string;
};

type productData = {
    data: productDataProps[];
    onClickEdit?: (id: number | string) => void;
    onClickDelete?: (id: number | string) => void;
    /** Opens the product page when the photo or name is clicked. */
    onClickView?: (id: number | string) => void;
    /** "restore": the first button restores instead of editing (archive list). */
    editMode?: "edit" | "restore";
    deleteLabel?: string;
    loading?: boolean;
    skeletonCount?: number;
};

type StatusStyle = {
    bg: string;
    text: string;
    dot: string;
};

const getStatusBadgeStyle = (status: string): StatusStyle => {
    const s = status?.toLowerCase().trim() ?? "";

    if (["active", "available", "in stock"].includes(s)) {
        return {
            bg: "bg-emerald-50 dark:bg-emerald-950/40",
            text: "text-emerald-700 dark:text-emerald-400",
            dot: "bg-emerald-500",
        };
    }
    if (["inactive", "unavailable", "out of stock"].includes(s)) {
        return {
            bg: "bg-red-50 dark:bg-red-950/40",
            text: "text-red-700 dark:text-red-400",
            dot: "bg-red-500",
        };
    }
    return {
        bg: "bg-amber-50 dark:bg-amber-950/40",
        text: "text-amber-700 dark:text-amber-400",
        dot: "bg-amber-500",
    };
};

const getStockStyle = (stock: number) => {
    if (stock <= 0) return "text-red-600 dark:text-red-400";
    if (stock < 10) return "text-amber-600 dark:text-amber-400";
    return "text-gray-900 dark:text-white";
};

export default function ProductCard({
    data,
    onClickEdit,
    onClickDelete,
    onClickView,
    editMode = "edit",
    deleteLabel = "Delete",
    loading = false,
    skeletonCount = 6,
}: productData) {
    const initialLoading = useInitialLoading();
    const showSkeleton = loading || initialLoading;

    // ---------- Skeleton ----------
    if (showSkeleton) {
        return (
            <main className="w-full" aria-busy="true" aria-live="polite">
                <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {Array.from({ length: skeletonCount }).map((_, index) => (
                        <div
                            key={`product-card-skeleton-${index}`}
                            className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm overflow-hidden"
                        >
                            <SkeletonBlock className="h-52 w-full rounded-none" />
                            <div className="p-5">
                                <SkeletonBlock className="h-3 w-20 mb-2" />
                                <SkeletonBlock className="h-5 w-40 mb-5" />
                                <div className="flex items-end justify-between mb-5">
                                    <div className="space-y-2">
                                        <SkeletonBlock className="h-3 w-14" />
                                        <SkeletonBlock className="h-6 w-24" />
                                    </div>
                                    <div className="space-y-2">
                                        <SkeletonBlock className="h-3 w-14" />
                                        <SkeletonBlock className="h-6 w-12" />
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <SkeletonBlock className="h-11 flex-1 rounded-lg" />
                                    <SkeletonBlock className="h-11 w-11 rounded-lg" />
                                </div>
                            </div>
                        </div>
                    ))}
                </section>
            </main>
        );
    }

    // ---------- Empty state ----------
    if (!data || data.length === 0) {
        return (
            <main className="w-full">
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-gray-200 dark:border-gray-800 bg-gray-50/50 dark:bg-gray-900/40 py-16 px-6 text-center">
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 dark:bg-gray-800">
                        <PackageOpen className="h-7 w-7 text-gray-400" />
                    </div>
                    <h3 className="text-base font-semibold text-gray-900 dark:text-white">
                        No products found
                    </h3>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                        Products you add will appear here.
                    </p>
                </div>
            </main>
        );
    }

    // ---------- Grid ----------
    return (
        <main className="w-full">
            <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.map((item) => {
                    const statusStyle = getStatusBadgeStyle(item.status);
                    const stockStyle = getStockStyle(item.stock);

                    return (
                        <article
                            key={item.id}
                            className="group flex flex-col bg-white dark:bg-gray-900 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm hover:shadow-lg hover:-translate-y-0.5 focus-within:shadow-lg focus-within:-translate-y-0.5 transition-all duration-300 ease-out overflow-hidden"
                        >
                            {/* Image */}
                            <div
                                className={`relative overflow-hidden bg-gray-100 dark:bg-slate-800 h-52 ${onClickView ? "cursor-pointer" : ""}`}
                                onClick={onClickView ? () => onClickView(item.id) : undefined}
                            >
                                <img
                                    src={item.imageUrl}
                                    alt={item.modelName}
                                    loading="lazy"
                                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                                />

                                {/* Status badge */}
                                <div
                                    className={`absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 backdrop-blur-sm ring-1 ring-inset ring-black/5 ${statusStyle.bg} ${statusStyle.text}`}
                                >
                                    <span className={`h-1.5 w-1.5 rounded-full ${statusStyle.dot}`} />
                                    <span className="text-xs font-semibold tracking-wide">
                                        {item.status}
                                    </span>
                                </div>
                            </div>

                            {/* Body */}
                            <div className="flex flex-col flex-1 p-5">
                                <p className="text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                    {item.type}
                                </p>
                                <h3
                                    className={`mt-1 text-lg font-bold text-gray-900 dark:text-white line-clamp-1 ${onClickView ? "cursor-pointer hover:text-amber-600" : ""}`}
                                    title={item.modelName}
                                    onClick={onClickView ? () => onClickView(item.id) : undefined}
                                >
                                    {item.modelName}
                                </h3>

                                {/* Price & Stock */}
                                <div className="mt-4 flex items-end justify-between border-t border-gray-100 dark:border-gray-800 pt-4">
                                    <div>
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                            Price
                                        </p>
                                        <p className="mt-0.5 text-xl font-bold text-amber-600 dark:text-amber-400">
                                            {item.price}
                                        </p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                                            Stock
                                        </p>
                                        <p className={`mt-0.5 text-lg font-bold tabular-nums ${stockStyle}`}>
                                            {item.stock}
                                        </p>
                                    </div>
                                </div>

                                {/* Actions */}
                                <div className="mt-5 flex items-center gap-2.5">
                                    <button
                                        type="button"
                                        onClick={
                                            onClickEdit ? () => onClickEdit(item.id) : undefined
                                        }
                                        disabled={!onClickEdit}
                                        aria-label={`${editMode === "restore" ? "Restore" : "Edit"} ${item.modelName}`}
                                        className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-2.5 text-sm font-semibold text-gray-700 dark:text-gray-200 transition-colors hover:border-amber-500 hover:bg-amber-50 hover:text-amber-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:hover:border-amber-400 dark:hover:bg-amber-950/30 dark:hover:text-amber-400 dark:focus-visible:ring-offset-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        {editMode === "restore" ? <ArchiveRestore size={16} strokeWidth={2.25} /> : <Pencil size={16} strokeWidth={2.25} />}
                                        <span>{editMode === "restore" ? "Restore" : "Edit"}</span>
                                    </button>

                                    <button
                                        type="button"
                                        onClick={
                                            onClickDelete
                                                ? () => onClickDelete(item.id)
                                                : undefined
                                        }
                                        disabled={!onClickDelete}
                                        aria-label={`${deleteLabel} ${item.modelName}`}
                                        title={deleteLabel}
                                        className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-red-50 text-red-600 transition-colors hover:bg-red-600 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500 focus-visible:ring-offset-2 dark:bg-red-950/40 dark:text-red-400 dark:hover:bg-red-600 dark:hover:text-white dark:focus-visible:ring-offset-gray-900 disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <Trash2 size={18} strokeWidth={2.25} />
                                    </button>
                                </div>
                            </div>
                        </article>
                    );
                })}
            </section>
        </main>
    );
}