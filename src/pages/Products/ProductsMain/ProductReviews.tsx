import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Eye, EyeOff, MessageSquareReply, Play, Search, Star, Trash2, X, BadgeCheck, MessageSquare } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import BreadCrump from "../../../component/BreadCrump/BreadCrump";
import { useAuth } from "../../../context/AuthContext";
import { errorText, reportLoadError } from "../../../utils/friendlyError";
import {
    deleteProductReview,
    getAllProductReviews,
    replyToReview,
    setReviewVisible,
    type ProductReviewRow,
    type ReviewMedia,
} from "../../../service/productReviewApi";
import { confirmDialog } from "../../../component/Popup/confirmDialog";

type Filter = "ALL" | "UNREPLIED" | "REPLIED" | "HIDDEN";

// Cloudinary gives the first frame of a video as a picture
const videoPoster = (url: string) =>
    url.includes("/video/upload/") ? url.replace("/video/upload/", "/video/upload/so_0,w_300,c_limit/").replace(/\.\w+$/, ".jpg") : "";

/** Products → Reviews (/products/reviews): every customer review, with reply, hide and delete. */
export default function ProductReviews() {
    const navigate = useNavigate();
    const { permissions } = useAuth();
    const canUpdate = !!permissions?.includes("PRODUCT_UPDATE");
    const canDelete = !!permissions?.includes("PRODUCT_DELETE");

    const [items, setItems] = useState<ProductReviewRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<Filter>("ALL");
    const [search, setSearch] = useState("");
    const [drafts, setDrafts] = useState<Record<number, string>>({});
    const [editing, setEditing] = useState<number | null>(null);
    const [busy, setBusy] = useState<number | null>(null);
    const [viewer, setViewer] = useState<ReviewMedia | null>(null);

    const load = useCallback(async () => {
        setLoading(true);
        try {
            setItems(await getAllProductReviews());
        } catch (e) {
            reportLoadError(e, "Reviews could not be loaded. Please refresh and try again");
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const replace = (r: ProductReviewRow) => setItems((cur) => cur.map((x) => (x.id === r.id ? r : x)));

    const counts = useMemo(
        () => ({
            ALL: items.length,
            UNREPLIED: items.filter((r) => !r.adminReply).length,
            REPLIED: items.filter((r) => !!r.adminReply).length,
            HIDDEN: items.filter((r) => !r.visible).length,
        }),
        [items]
    );

    const shown = useMemo(() => {
        const q = search.trim().toLowerCase();
        return items.filter((r) => {
            if (filter === "UNREPLIED" && r.adminReply) return false;
            if (filter === "REPLIED" && !r.adminReply) return false;
            if (filter === "HIDDEN" && r.visible) return false;
            if (!q) return true;
            return [r.productName, r.userName, r.userEmail, r.review].some((v) => v?.toLowerCase().includes(q));
        });
    }, [items, filter, search]);

    const avg = items.length ? items.reduce((s, r) => s + r.rating, 0) / items.length : 0;

    const sendReply = async (r: ProductReviewRow) => {
        const text = (drafts[r.id] ?? "").trim();
        if (!text) {
            toast.error("Please write a reply");
            return;
        }
        setBusy(r.id);
        try {
            replace(await replyToReview(r.id, text));
            setEditing(null);
            toast.success(r.adminReply ? "Reply updated" : "Reply sent. The customer gets a notification.");
        } catch (e) {
            toast.error(errorText(e, "Could not save the reply"));
        } finally {
            setBusy(null);
        }
    };

    const removeReply = async (r: ProductReviewRow) => {
        if (!(await confirmDialog({ title: "Remove?", message: "Remove your reply from this review?", type: "danger", confirmText: "Remove" }))) return;
        setBusy(r.id);
        try {
            replace(await replyToReview(r.id, ""));
            toast.success("Reply removed");
        } catch (e) {
            toast.error(errorText(e, "Could not remove the reply"));
        } finally {
            setBusy(null);
        }
    };

    const toggleVisible = async (r: ProductReviewRow) => {
        setBusy(r.id);
        try {
            replace(await setReviewVisible(r.id, !r.visible));
            toast.success(r.visible ? "Review hidden from the app" : "Review shown in the app");
        } catch (e) {
            toast.error(errorText(e, "Could not change the review"));
        } finally {
            setBusy(null);
        }
    };

    const remove = async (r: ProductReviewRow) => {
        if (!(await confirmDialog({ title: "Delete?", message: `Delete ${r.userName}'s review of ${r.productName}? This can't be undone. Hiding keeps it.`, type: "danger", confirmText: "Delete" }))) return;
        setBusy(r.id);
        try {
            await deleteProductReview(r.id);
            setItems((cur) => cur.filter((x) => x.id !== r.id));
            toast.success("Review deleted");
        } catch (e) {
            toast.error(errorText(e, "Could not delete the review"));
        } finally {
            setBusy(null);
        }
    };

    const startEdit = (r: ProductReviewRow) => {
        setDrafts((d) => ({ ...d, [r.id]: r.adminReply ?? "" }));
        setEditing(r.id);
    };

    const tabs: { key: Filter; label: string }[] = [
        { key: "ALL", label: "All" },
        { key: "UNREPLIED", label: "Not replied" },
        { key: "REPLIED", label: "Replied" },
        { key: "HIDDEN", label: "Hidden" },
    ];

    return (
        <main className="space-y-4">
            <section className="flex space-x-4 items-center">
                <ArrowLeft className="dark:text-white cursor-pointer" onClick={() => navigate(-1)} />
                <BreadCrump
                    title="Product Reviews"
                    subtitles="Reviews from customers who bought the product. Reply, hide or delete."
                    options={[
                        { id: 1, label: "Products", onClick: () => navigate("..") },
                        { id: 2, label: "Reviews" },
                    ]}
                    breadCrumpActive={true}
                />
            </section>

            <div className="w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-xl dark:border-gray-700 dark:bg-gray-900">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4 dark:border-gray-700">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-yellow-100 text-yellow-700">
                            <MessageSquare size={20} />
                        </div>
                        <div>
                            <p className="font-semibold text-gray-900 dark:text-white">
                                {items.length} reviews
                                {items.length > 0 && (
                                    <span className="ml-2 inline-flex items-center gap-1 text-sm font-medium text-yellow-600">
                                        <Star size={14} className="fill-yellow-500 text-yellow-500" /> {avg.toFixed(1)} average
                                    </span>
                                )}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{counts.UNREPLIED} waiting for a reply</p>
                        </div>
                    </div>
                    <div className="relative">
                        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search product, customer, text"
                            className="w-72 rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-yellow-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        />
                    </div>
                </div>

                <div className="flex flex-wrap gap-2 border-b border-gray-200 px-5 py-3 dark:border-gray-700">
                    {tabs.map((t) => (
                        <button
                            key={t.key}
                            type="button"
                            onClick={() => setFilter(t.key)}
                            className={`rounded-full px-3 py-1 text-sm font-medium transition ${filter === t.key
                                ? "bg-yellow-500 text-white"
                                : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-300"
                                }`}
                        >
                            {t.label} ({counts[t.key]})
                        </button>
                    ))}
                </div>

                <div className="divide-y divide-gray-200 dark:divide-gray-800">
                    {loading ? (
                        Array.from({ length: 4 }).map((_, i) => (
                            <div key={i} className="m-5 h-24 animate-pulse rounded-lg bg-gray-100 dark:bg-gray-800" />
                        ))
                    ) : shown.length === 0 ? (
                        <p className="py-12 text-center text-sm text-gray-500">No reviews here</p>
                    ) : (
                        shown.map((r) => {
                            const isEditing = editing === r.id || (!r.adminReply && canUpdate);
                            return (
                                <div key={r.id} className={`space-y-3 px-5 py-4 ${r.visible ? "" : "bg-gray-50 opacity-80 dark:bg-gray-800/40"}`}>
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="flex items-center gap-3">
                                            {r.productImage ? (
                                                <img src={r.productImage} alt="" className="h-12 w-12 rounded-lg border border-gray-200 object-cover dark:border-gray-700" />
                                            ) : (
                                                <div className="h-12 w-12 rounded-lg bg-gray-100 dark:bg-gray-800" />
                                            )}
                                            <div>
                                                <p className="font-semibold text-gray-900 dark:text-white">{r.productName}</p>
                                                <p className="flex flex-wrap items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                                                    {r.userName}
                                                    {r.userEmail && <span className="text-xs">({r.userEmail})</span>}
                                                    {r.verified && (
                                                        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 text-xs font-semibold text-green-700">
                                                            <BadgeCheck size={12} /> Verified buyer
                                                        </span>
                                                    )}
                                                    {!r.visible && (
                                                        <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700">Hidden</span>
                                                    )}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <div className="flex justify-end gap-0.5">
                                                {[1, 2, 3, 4, 5].map((s) => (
                                                    <Star key={s} size={16} className={s <= r.rating ? "fill-yellow-500 text-yellow-500" : "text-gray-300"} />
                                                ))}
                                            </div>
                                            <p className="mt-1 text-xs text-gray-500">{r.createdAt ? new Date(r.createdAt).toLocaleString("en-IN") : ""}</p>
                                        </div>
                                    </div>

                                    {r.review && <p className="whitespace-pre-line text-sm text-gray-800 dark:text-gray-200">{r.review}</p>}

                                    {r.media?.length > 0 && (
                                        <div className="flex flex-wrap gap-2">
                                            {r.media.map((m, i) => (
                                                <button
                                                    key={`${m.url}-${i}`}
                                                    type="button"
                                                    onClick={() => setViewer(m)}
                                                    className="relative h-20 w-20 overflow-hidden rounded-lg border border-gray-200 bg-gray-900 dark:border-gray-700"
                                                    title={m.mediaType === "VIDEO" ? "Play video" : "Open photo"}
                                                >
                                                    {m.mediaType === "VIDEO" ? (
                                                        <>
                                                            {videoPoster(m.url) && <img src={videoPoster(m.url)} alt="" className="h-full w-full object-cover opacity-80" />}
                                                            <span className="absolute inset-0 flex items-center justify-center">
                                                                <Play size={22} className="fill-white text-white" />
                                                            </span>
                                                        </>
                                                    ) : (
                                                        <img src={m.url} alt="" className="h-full w-full object-cover" />
                                                    )}
                                                </button>
                                            ))}
                                        </div>
                                    )}

                                    {r.adminReply && editing !== r.id && (
                                        <div className="rounded-lg border-l-4 border-yellow-500 bg-yellow-50 p-3 dark:bg-yellow-950/20">
                                            <div className="mb-1 flex items-center justify-between gap-2">
                                                <p className="text-xs font-semibold text-yellow-700">
                                                    Your reply{r.adminRepliedAt ? ` · ${new Date(r.adminRepliedAt).toLocaleString("en-IN")}` : ""}
                                                </p>
                                                {canUpdate && (
                                                    <div className="flex gap-3 text-xs">
                                                        <button type="button" className="text-blue-600 hover:underline" onClick={() => startEdit(r)}>Edit</button>
                                                        <button type="button" className="text-red-600 hover:underline" onClick={() => removeReply(r)} disabled={busy === r.id}>Remove</button>
                                                    </div>
                                                )}
                                            </div>
                                            <p className="whitespace-pre-line text-sm text-gray-800 dark:text-gray-200">{r.adminReply}</p>
                                        </div>
                                    )}

                                    {canUpdate && isEditing && (
                                        <div className="space-y-2">
                                            <textarea
                                                rows={2}
                                                maxLength={2000}
                                                value={drafts[r.id] ?? ""}
                                                onChange={(e) => setDrafts((d) => ({ ...d, [r.id]: e.target.value }))}
                                                placeholder={`Reply to ${r.userName}. The reply shows under the review in the app.`}
                                                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm outline-none focus:border-yellow-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                                            />
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => sendReply(r)}
                                                    disabled={busy === r.id || !(drafts[r.id] ?? "").trim()}
                                                    className="inline-flex items-center gap-2 rounded-md bg-yellow-500 px-3 py-1.5 text-sm font-semibold text-white hover:bg-yellow-600 disabled:opacity-50"
                                                >
                                                    <MessageSquareReply size={16} /> {busy === r.id ? "Saving..." : r.adminReply ? "Update reply" : "Send reply"}
                                                </button>
                                                {editing === r.id && (
                                                    <button type="button" onClick={() => setEditing(null)} className="rounded-md px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800">
                                                        Cancel
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {(canUpdate || canDelete) && (
                                        <div className="flex gap-4 text-sm">
                                            {canUpdate && (
                                                <button type="button" onClick={() => toggleVisible(r)} disabled={busy === r.id} className="inline-flex items-center gap-1 text-gray-600 hover:text-gray-900 disabled:opacity-50 dark:text-gray-400 dark:hover:text-white">
                                                    {r.visible ? <><EyeOff size={15} /> Hide from app</> : <><Eye size={15} /> Show in app</>}
                                                </button>
                                            )}
                                            {canDelete && (
                                                <button type="button" onClick={() => remove(r)} disabled={busy === r.id} className="inline-flex items-center gap-1 text-red-600 hover:text-red-700 disabled:opacity-50">
                                                    <Trash2 size={15} /> Delete
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}
                </div>
            </div>

            {viewer && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-6" onClick={() => setViewer(null)}>
                    <button type="button" className="absolute right-6 top-6 rounded-full bg-white/15 p-2 text-white hover:bg-white/25" onClick={() => setViewer(null)}>
                        <X size={22} />
                    </button>
                    <div onClick={(e) => e.stopPropagation()} className="max-h-full max-w-4xl">
                        {viewer.mediaType === "VIDEO" ? (
                            <video src={viewer.url} controls autoPlay className="max-h-[80vh] max-w-full rounded-lg" />
                        ) : (
                            <img src={viewer.url} alt="" className="max-h-[80vh] max-w-full rounded-lg" />
                        )}
                    </div>
                </div>
            )}
        </main>
    );
}
