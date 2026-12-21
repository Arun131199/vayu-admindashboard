import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "sonner";
import { Archive, ArchiveRestore, ArrowLeft, MessageSquare, Pencil, Star, Trash2 } from "lucide-react";
import BreadCrump from "../../../component/BreadCrump/BreadCrump";
import { confirmDialog, type ConfirmOptions } from "../../../component/Popup/confirmDialog";
import { useAuth } from "../../../context/AuthContext";
import { deleteProduct, deleteProductPermanently, getProductById, restoreProduct, type ProductRow } from "../../../service/productApi";
import { getProductCategories } from "../../../service/productCategoryApi";
import { errorText, reportLoadError } from "../../../utils/friendlyError";

const rupees = (v?: number | null) => `₹${Number(v ?? 0).toLocaleString("en-IN")}`;
const day = (v?: string | null) => (v ? new Date(v).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "-");

/** Products → one product (/products/view/:id): everything about it, with edit, archive, restore and delete. */
export default function ProductView() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { permissions } = useAuth();
    const canUpdate = permissions?.includes("PRODUCT_UPDATE");
    const canDelete = permissions?.includes("PRODUCT_DELETE");

    const [product, setProduct] = useState<ProductRow | null>(null);
    const [category, setCategory] = useState("");
    const [loading, setLoading] = useState(true);
    const [busy, setBusy] = useState(false);
    const [picture, setPicture] = useState<string | null>(null);

    const load = useCallback(async () => {
        try {
            const p = await getProductById(Number(id));
            setProduct(p);
            setPicture(p?.mainImage ?? p?.images?.[0] ?? null);
            if (p) {
                const cats = await getProductCategories(true).catch(() => []);
                setCategory(cats.find((c) => c.code === p.category)?.name ?? p.category);
            }
        } catch (e) {
            reportLoadError(e, "The product could not be loaded. Please refresh and try again");
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        load();
    }, [load]);

    /** Asks first, then keeps the popup spinning until the work and the refresh are done. */
    const ask = async (options: ConfirmOptions, work: () => Promise<unknown>, done: string, after?: () => void) => {
        setBusy(true);
        try {
            const ok = await confirmDialog({
                ...options,
                action: async () => {
                    await work();
                    if (!after) await load();
                },
            });
            if (!ok) return;
            toast.success(done);
            after?.();
        } catch (e) {
            toast.error(errorText(e, "Something went wrong"));
        } finally {
            setBusy(false);
        }
    };

    if (loading) {
        return <main className="space-y-4 p-6">{[1, 2, 3, 4].map((i) => <div key={i} className="h-24 rounded-xl bg-gray-100 dark:bg-gray-800 animate-pulse" />)}</main>;
    }
    if (!product) {
        return (
            <main className="py-16 text-center">
                <p className="text-gray-500">Product not found. It may have been deleted.</p>
                <button type="button" onClick={() => navigate("/admin-dashboard/products")} className="mt-4 px-4 py-2 rounded-lg bg-yellow-500 text-white">Back to Products</button>
            </main>
        );
    }

    const p = product;
    const archived = p.active === false;
    const pictures = [p.mainImage, ...(p.images ?? [])].filter((x, i, all): x is string => !!x && all.indexOf(x) === i);
    const hasDiscount = p.discountPrice != null && p.discountPrice > 0 && p.discountPrice < p.price;
    const stockClass = p.stock <= 0 ? "text-red-600" : p.stock < 10 ? "text-amber-600" : "text-green-600";

    const archive = () => ask(
        { title: "Archive?", message: `"${p.productName}" will no longer be visible to customers. You can restore it from the archive.`, type: "warning", confirmText: "Archive" },
        () => deleteProduct(p.id), "Product archived");
    const restore = () => ask(
        { title: "Restore?", message: `Show "${p.productName}" to customers again?`, type: "info", confirmText: "Restore" },
        () => restoreProduct(p.id), "Product restored");
    const deleteForever = () => ask(
        {
            title: "Delete permanently?",
            message: `"${p.productName}" will be deleted for good, with its photos, video and reviews. This cannot be undone.`,
            type: "danger",
            confirmText: "Delete permanently",
        },
        () => deleteProductPermanently(p.id), "Product deleted permanently",
        () => navigate("/admin-dashboard/products", { state: { archived: true } }));

    const Info = ({ label, value }: { label: string; value: React.ReactNode }) => (
        <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">{label}</p>
            <p className="mt-1 font-medium text-gray-900 dark:text-white">{value}</p>
        </div>
    );
    const action = "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold cursor-pointer disabled:opacity-50";

    return (
        <main className="space-y-4">
            <section className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-4">
                    <ArrowLeft className="dark:text-white cursor-pointer" onClick={() => navigate(-1)} />
                    <BreadCrump
                        title={p.productName}
                        subtitles={archived ? "Archived: customers can't see this product" : "Live in the app"}
                        options={[{ id: 1, label: "Products", onClick: () => navigate("/admin-dashboard/products") }, { id: 2, label: "View" }]}
                        breadCrumpActive={true}
                    />
                </div>
                <div className="flex flex-wrap gap-2">
                    {!archived && canUpdate && (
                        <button type="button" disabled={busy} onClick={() => navigate(`/admin-dashboard/products/edit-product/${p.id}`, { state: { product: p } })} className={`${action} bg-yellow-500 text-white hover:bg-yellow-600`}>
                            <Pencil size={16} /> Edit
                        </button>
                    )}
                    {!archived && canDelete && (
                        <button type="button" disabled={busy} onClick={archive} className={`${action} border border-gray-300 text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800`}>
                            <Archive size={16} /> Archive
                        </button>
                    )}
                    {archived && canUpdate && (
                        <button type="button" disabled={busy} onClick={restore} className={`${action} bg-blue-600 text-white hover:bg-blue-700`}>
                            <ArchiveRestore size={16} /> Restore
                        </button>
                    )}
                    {archived && canDelete && (
                        <button type="button" disabled={busy} onClick={deleteForever} className={`${action} bg-red-600 text-white hover:bg-red-700`}>
                            <Trash2 size={16} /> Delete permanently
                        </button>
                    )}
                </div>
            </section>

            <section className="grid gap-4 lg:grid-cols-5">
                <div className="lg:col-span-2 rounded-xl border border-gray-200 bg-white p-4 shadow-xl dark:border-gray-700 dark:bg-gray-900 space-y-3">
                    <div className="aspect-square w-full overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-800">
                        {picture ? <img src={picture} alt={p.productName} className="h-full w-full object-contain" /> : <p className="p-8 text-center text-gray-500">No photo</p>}
                    </div>
                    {pictures.length > 1 && (
                        <div className="flex flex-wrap gap-2">
                            {pictures.map((src) => (
                                <button key={src} type="button" onClick={() => setPicture(src)} className={`h-16 w-16 overflow-hidden rounded-lg border-2 cursor-pointer ${picture === src ? "border-yellow-500" : "border-transparent"}`}>
                                    <img src={src} alt="" className="h-full w-full object-cover" />
                                </button>
                            ))}
                        </div>
                    )}
                    {p.videoUrl && <video src={p.videoUrl} controls preload="metadata" className="w-full rounded-lg bg-black" />}
                </div>

                <div className="lg:col-span-3 space-y-4">
                    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xl dark:border-gray-700 dark:bg-gray-900 space-y-5">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full px-3 py-1 text-xs font-semibold ${archived ? "bg-gray-200 text-gray-700" : "bg-green-100 text-green-700"}`}>{archived ? "Archived" : "Live"}</span>
                            {p.featured && <span className="rounded-full bg-purple-100 px-3 py-1 text-xs font-semibold text-purple-700">Featured</span>}
                            {p.newArrival && <span className="rounded-full bg-blue-100 px-3 py-1 text-xs font-semibold text-blue-700">New arrival till {day(p.newArrivalUntil)}</span>}
                        </div>
                        <div>
                            <p className="flex items-baseline gap-3">
                                <span className="text-3xl font-bold text-amber-600">{rupees(hasDiscount ? p.discountPrice : p.price)}</span>
                                {hasDiscount && <span className="text-lg text-gray-400 line-through">{rupees(p.price)}</span>}
                            </p>
                        </div>
                        <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                            <Info label="Stock" value={<span className={stockClass}>{p.stock}</span>} />
                            <Info label="Sold" value={p.totalSold ?? 0} />
                            <Info label="Category" value={category || "-"} />
                            <Info label="Brand" value={p.brand || "-"} />
                            <Info label="Product ID" value={p.productId || "-"} />
                            <Info label="Odoo product ID" value={p.odooProductId ?? "Not linked"} />
                            <Info label="Rating" value={<span className="inline-flex items-center gap-1"><Star size={15} className="fill-yellow-500 text-yellow-500" />{Number(p.averageRating ?? 0).toFixed(1)} ({p.totalReviews ?? 0})</span>} />
                            <Info label="Added on" value={day(p.createdAt)} />
                        </div>
                        <button type="button" onClick={() => navigate("/admin-dashboard/products/reviews")} className="inline-flex items-center gap-2 text-sm font-semibold text-blue-600 hover:underline cursor-pointer">
                            <MessageSquare size={15} /> Open product reviews
                        </button>
                    </div>

                    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xl dark:border-gray-700 dark:bg-gray-900">
                        <h2 className="mb-2 font-semibold text-gray-900 dark:text-white">Description</h2>
                        <p className="whitespace-pre-line text-sm text-gray-700 dark:text-gray-300">{p.description || "-"}</p>
                    </div>

                    {p.highlights?.length > 0 && (
                        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xl dark:border-gray-700 dark:bg-gray-900">
                            <h2 className="mb-2 font-semibold text-gray-900 dark:text-white">Highlights</h2>
                            <ul className="list-disc space-y-1 pl-5 text-sm text-gray-700 dark:text-gray-300">
                                {p.highlights.map((h, i) => <li key={i}>{h}</li>)}
                            </ul>
                        </div>
                    )}

                    {p.specifications && Object.keys(p.specifications).length > 0 && (
                        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-xl dark:border-gray-700 dark:bg-gray-900">
                            <h2 className="mb-2 font-semibold text-gray-900 dark:text-white">Specifications</h2>
                            <table className="w-full text-sm">
                                <tbody>
                                    {Object.entries(p.specifications).map(([k, v]) => (
                                        <tr key={k} className="border-t border-gray-100 dark:border-gray-800">
                                            <td className="py-2 pr-4 font-medium text-gray-500 dark:text-gray-400">{k}</td>
                                            <td className="py-2 text-gray-900 dark:text-white">{v}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </section>
        </main>
    );
}
