import { useEffect, useState } from "react";
import { ArrowLeft, ImagePlus, Pencil, Plus, Trash2, Tags } from "lucide-react";
import { useNavigate } from "react-router-dom";
import BreadCrump from "../../../component/BreadCrump/BreadCrump";
import { useAuth } from "../../../context/AuthContext";
import { CATEGORY_ICONS, iconFor } from "./categoryIcons";
import {
    apiError,
    createProductCategory,
    deleteProductCategory,
    getProductCategories,
    updateProductCategory,
    type ProductCategory,
} from "../../../service/productCategoryApi";
import { confirmDialog } from "../../../component/Popup/confirmDialog";

type FormState = { id: number | null; name: string; description: string; icon: string; displayOrder: string; active: boolean };
const EMPTY: FormState = { id: null, name: "", description: "", icon: "pricetags-outline", displayOrder: "", active: true };

/** Products → Categories page (/products/categories) */
export default function ProductCategories() {
    const navigate = useNavigate();
    const { permissions } = useAuth();
    const canWrite = permissions?.includes("PRODUCT_WRITE");
    const canUpdate = permissions?.includes("PRODUCT_UPDATE");
    const canDelete = permissions?.includes("PRODUCT_DELETE");

    const [items, setItems] = useState<ProductCategory[]>([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [form, setForm] = useState<FormState>(EMPTY);
    const [image, setImage] = useState<{ file: File; preview: string } | null>(null);
    const [currentImage, setCurrentImage] = useState<string | null>(null);
    const [showForm, setShowForm] = useState(false);

    const load = async () => {
        setLoading(true);
        try {
            setItems(await getProductCategories(true));
        } catch (e) {
            setError(apiError(e, "Could not load categories"));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const startNew = () => {
        setForm({ ...EMPTY, displayOrder: String(items.length + 1) });
        setImage(null);
        setCurrentImage(null);
        setShowForm(true);
        setError(null);
    };

    const startEdit = (c: ProductCategory) => {
        setForm({
            id: c.id,
            name: c.name,
            description: c.description ?? "",
            icon: c.icon ?? "pricetags-outline",
            displayOrder: c.displayOrder != null ? String(c.displayOrder) : "",
            active: c.active,
        });
        setImage(null);
        setCurrentImage(c.imageUrl);
        setShowForm(true);
        setError(null);
    };

    const save = async () => {
        if (form.name.trim().length < 2) {
            setError("Enter a category name");
            return;
        }
        setSaving(true);
        setError(null);
        const body = {
            name: form.name.trim(),
            description: form.description.trim() || undefined,
            icon: form.icon,
            displayOrder: form.displayOrder ? Number(form.displayOrder) : undefined,
            active: form.active,
            // icon select pannittu image remove panna
            removeImage: !image && !currentImage,
        };
        try {
            if (form.id) await updateProductCategory(form.id, body, image?.file);
            else await createProductCategory(body, image?.file);
            setShowForm(false);
            await load();
        } catch (e) {
            setError(apiError(e, "Could not save category"));
        } finally {
            setSaving(false);
        }
    };

    const toggleActive = async (c: ProductCategory) => {
        try {
            await updateProductCategory(c.id, {
                name: c.name,
                description: c.description ?? undefined,
                icon: c.icon ?? undefined,
                displayOrder: c.displayOrder ?? undefined,
                active: !c.active,
            });
            await load();
        } catch (e) {
            setError(apiError(e, "Could not update category"));
        }
    };

    const remove = async (c: ProductCategory) => {
        if (c.productCount > 0) {
            setError(`${c.productCount} product(s) use "${c.name}". Move them to another category or turn it off instead.`);
            return;
        }
        if (!(await confirmDialog({ title: "Delete?", message: `Delete category "${c.name}"?`, type: "danger", confirmText: "Delete" }))) return;
        try {
            await deleteProductCategory(c.id);
            await load();
        } catch (e) {
            setError(apiError(e, "Could not delete category"));
        }
    };

    const breadCrumpOption = [
        { id: 1, label: "Products", onClick: () => navigate("/products") },
        { id: 2, label: "Categories", onClick: () => navigate(0) },
    ];

    return (
        <main className="space-y-4">
            <section className="flex space-x-4 items-center">
                <ArrowLeft className="dark:text-white cursor-pointer" onClick={() => navigate(-1)} />
                <BreadCrump
                    title="Product Categories"
                    subtitles="Create categories for the mobile app Store and the product form"
                    options={breadCrumpOption}
                    breadCrumpActive={true}
                />
            </section>
            <div className="w-full overflow-hidden flex flex-col rounded-xl bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-700 shadow-xl">
                {/* header */}
                <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg bg-yellow-100 text-yellow-700 flex items-center justify-center">
                            <Tags size={20} />
                        </div>
                        <div>
                            <p className="font-semibold text-gray-900 dark:text-white">All categories</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">Visible categories show as tabs in the mobile app Store</p>
                        </div>
                    </div>
                    {canWrite && !showForm && (
                        <button
                            type="button"
                            onClick={startNew}
                            className="flex items-center gap-2 rounded-lg bg-yellow-500 hover:bg-yellow-600 text-white text-sm font-semibold px-3 py-2"
                        >
                            <Plus size={16} /> New Category
                        </button>
                    )}
                </div>

                <div className="overflow-y-auto p-5 space-y-4">
                    {error && <p className="text-sm text-red-600 bg-red-50 dark:bg-red-900/20 rounded-lg px-3 py-2">{error}</p>}

                    {/* create / edit form */}
                    {showForm && (
                        <div className="rounded-xl border border-yellow-300 bg-yellow-50/60 dark:bg-yellow-900/10 p-4 space-y-3">
                            <p className="font-semibold text-gray-900 dark:text-white">{form.id ? "Edit category" : "New category"}</p>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <label className="md:col-span-2 text-sm text-gray-700 dark:text-gray-200">
                                    Name *
                                    <input
                                        value={form.name}
                                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                                        placeholder="e.g. Agri Drones"
                                        className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 dark:text-white px-3 py-2 outline-none focus:border-yellow-500"
                                    />
                                </label>
                                <label className="text-sm text-gray-700 dark:text-gray-200">
                                    Display order
                                    <input
                                        type="number"
                                        value={form.displayOrder}
                                        onChange={(e) => setForm({ ...form, displayOrder: e.target.value })}
                                        placeholder="1"
                                        className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 dark:text-white px-3 py-2 outline-none focus:border-yellow-500"
                                    />
                                </label>
                            </div>
                            <label className="block text-sm text-gray-700 dark:text-gray-200">
                                Description
                                <textarea
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                    rows={2}
                                    placeholder="Short line shown under the category (optional)"
                                    className="mt-1 w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 dark:text-white px-3 py-2 outline-none focus:border-yellow-500"
                                />
                            </label>
                            {/* icon picker */}
                            <div>
                                <p className="text-sm text-gray-700 dark:text-gray-200 mb-2">
                                    Icon <span className="text-xs text-gray-400">(mobile Store sidebar la indha icon varum)</span>
                                </p>
                                <div className="grid grid-cols-6 sm:grid-cols-8 md:grid-cols-11 gap-2">
                                    {CATEGORY_ICONS.map(({ key, label, Icon }) => {
                                        const active = form.icon === key && !image && !currentImage;
                                        return (
                                            <button
                                                key={key}
                                                type="button"
                                                title={label}
                                                onClick={() => {
                                                    setForm({ ...form, icon: key });
                                                    setImage(null);
                                                    setCurrentImage(null); // icon select panna image remove
                                                }}
                                                className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-[10px] transition ${active
                                                        ? "border-yellow-500 bg-yellow-100 text-yellow-700"
                                                        : "border-gray-200 dark:border-gray-700 text-gray-500 dark:text-gray-300 hover:border-yellow-400"
                                                    }`}
                                            >
                                                <Icon size={20} />
                                                <span className="truncate w-full text-center">{label}</span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-4">
                                <label className="flex items-center gap-2 cursor-pointer rounded-lg border border-dashed border-gray-400 px-3 py-2 text-sm text-gray-700 dark:text-gray-200">
                                    <ImagePlus size={16} />
                                    {image || currentImage ? "Change image" : "Or upload your own image"}
                                    <input
                                        type="file"
                                        accept="image/*"
                                        className="hidden"
                                        onChange={(e) => {
                                            const file = e.target.files?.[0];
                                            setImage(file ? { file, preview: URL.createObjectURL(file) } : null);
                                        }}
                                    />
                                </label>
                                {(image?.preview || currentImage) && (
                                    <div className="flex items-center gap-2">
                                        <img src={image?.preview || currentImage || ""} alt="" className="h-12 w-12 rounded-lg object-cover border" />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setImage(null);
                                                setCurrentImage(null);
                                            }}
                                            className="text-xs text-red-600 hover:underline"
                                        >
                                            Remove image (use icon)
                                        </button>
                                    </div>
                                )}
                                <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={form.active}
                                        onChange={(e) => setForm({ ...form, active: e.target.checked })}
                                        className="w-4 h-4 accent-yellow-500"
                                    />
                                    Show in mobile Store
                                </label>
                            </div>
                            <div className="flex justify-end gap-2">
                                <button
                                    type="button"
                                    onClick={() => setShowForm(false)}
                                    className="rounded-lg border border-gray-300 dark:border-gray-600 px-4 py-2 text-sm dark:text-white"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={save}
                                    className="rounded-lg bg-yellow-500 hover:bg-yellow-600 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2"
                                >
                                    {saving ? "Saving..." : form.id ? "Update" : "Create"}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* list */}
                    {loading ? (
                        <p className="text-sm text-gray-500 text-center py-6">Loading…</p>
                    ) : items.length === 0 ? (
                        <p className="text-sm text-gray-500 text-center py-6">No categories yet. Create your first one.</p>
                    ) : (
                        <div className="divide-y divide-gray-200 dark:divide-gray-700 rounded-xl border border-gray-200 dark:border-gray-700">
                            {items.map((c) => (
                                <div key={c.id} className="flex items-center gap-3 px-4 py-3">
                                    {c.imageUrl ? (
                                        <img src={c.imageUrl} alt="" className="h-10 w-10 rounded-lg object-cover border" />
                                    ) : (
                                        <div className="h-10 w-10 rounded-lg bg-yellow-50 dark:bg-gray-800 flex items-center justify-center font-bold text-yellow-700">
                                            {(() => {
                                                const RowIcon = iconFor(c.icon);
                                                return RowIcon ? <RowIcon size={20} /> : c.name.charAt(0).toUpperCase();
                                            })()}
                                        </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-gray-900 dark:text-white truncate">
                                            {c.name}
                                            <span className="ml-2 text-[11px] font-mono text-gray-400">{c.code}</span>
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {c.productCount} product{c.productCount === 1 ? "" : "s"} · order {c.displayOrder ?? "-"}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        disabled={!canUpdate}
                                        onClick={() => toggleActive(c)}
                                        className={`text-xs font-semibold rounded-full px-3 py-1 ${c.active ? "bg-green-100 text-green-700" : "bg-gray-200 text-gray-600"
                                            } disabled:cursor-not-allowed`}
                                        title={c.active ? "Visible in app — click to hide" : "Hidden — click to show"}
                                    >
                                        {c.active ? "Visible" : "Hidden"}
                                    </button>
                                    {canUpdate && (
                                        <button type="button" onClick={() => startEdit(c)} className="p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300">
                                            <Pencil size={16} />
                                        </button>
                                    )}
                                    {canDelete && (
                                        <button type="button" onClick={() => remove(c)} className="p-2 rounded-lg hover:bg-red-50 text-red-600">
                                            <Trash2 size={16} />
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </main>
    );
}