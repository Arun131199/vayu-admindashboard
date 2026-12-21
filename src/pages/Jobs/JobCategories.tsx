import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ArrowUpDown, FolderPlus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Button from "../../component/Buttons/Button";
import CourseReorderBoard from "../../component/dranAndDropBorad/CourseReorderBoard";
import Modal from "../../component/Table/Modal";
import { useAuth } from "../../context/AuthContext";
import {
    createJobCategory,
    deleteJobCategory,
    getJobCategories,
    reorderJobCategories,
    updateJobCategory,
    type JobCategory,
    type JobCategoryInput,
} from "../../service/jobCategoryApi";
import { getErrorMessage } from "../../utils/examApi";
import { hasPermission } from "../../utils/permissions";
import { DEFAULT_JOB_CATEGORY_ICON, JOB_CATEGORY_ICONS } from "./jobCategoryIcons";
import { confirmDialog } from "../../component/Popup/confirmDialog";

const INPUT_CLASS =
    "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white";

const EMPTY_FORM = { name: "", description: "", icon: DEFAULT_JOB_CATEGORY_ICON.key, active: true };

export default function JobCategories() {
    const { permissions } = useAuth();
    const canWrite = hasPermission(permissions, "JOB", "WRITE");
    const canUpdate = hasPermission(permissions, "JOB", "UPDATE");
    const canDelete = hasPermission(permissions, "JOB", "DELETE");

    const [categories, setCategories] = useState<JobCategory[]>([]);
    const [loading, setLoading] = useState(true);
    const [reordering, setReordering] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState(EMPTY_FORM);
    const [saving, setSaving] = useState(false);

    const loadCategories = useCallback(
        () => getJobCategories()
            .then((list) => setCategories(list ?? []))
            .catch((err) => toast.error(getErrorMessage(err)))
            .finally(() => setLoading(false)),
        []
    );

    useEffect(() => {
        void loadCategories();
    }, [loadCategories]);

    const reorderItems = useMemo(
        () => categories.map((cat) => ({
            id: cat.id,
            courseName: cat.name,
            courseStatus: `${cat.openJobCount} open jobs${cat.active ? "" : " · hidden"}`,
        })),
        [categories]
    );

    const openCreate = () => {
        setEditingId(null);
        setForm(EMPTY_FORM);
        setModalOpen(true);
    };

    const openEdit = (cat: JobCategory) => {
        setEditingId(cat.id);
        setForm({
            name: cat.name,
            description: cat.description ?? "",
            icon: cat.icon ?? DEFAULT_JOB_CATEGORY_ICON.key,
            active: cat.active,
        });
        setModalOpen(true);
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        if (!form.name.trim()) return;
        const payload: JobCategoryInput = {
            name: form.name.trim(),
            description: form.description.trim() || null,
            icon: form.icon,
            active: form.active,
        };
        setSaving(true);
        try {
            if (editingId !== null) await updateJobCategory(editingId, payload);
            else await createJobCategory(payload);
            toast.success(editingId !== null ? "Category updated" : "Category added");
            setModalOpen(false);
            await loadCategories();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (cat: JobCategory) => {
        if (!(await confirmDialog({ title: "Delete?", message: `Delete category "${cat.name}"?`, type: "danger", confirmText: "Delete" }))) return;
        try {
            await deleteJobCategory(cat.id);
            toast.success("Category deleted");
            await loadCategories();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const handleSaveOrder = async (categoryIds: number[]) => {
        try {
            setCategories((await reorderJobCategories(categoryIds)) ?? []);
            toast.success("Category order saved");
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    return (
        <main className="space-y-6">
            <section className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold dark:text-white">Job Categories</h1>
                    <p className="text-sm text-gray-500 dark:text-gray-300">
                        Shown on the customer app&apos;s Jobs page. Customers open a category to see its jobs.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    {canUpdate && (categories.length > 1 || reordering) && (
                        <Button
                            buttonText={reordering ? "Done" : "Reorder"}
                            icon={ArrowUpDown}
                            varient="secondary"
                            onClick={() => setReordering((prev) => !prev)}
                        />
                    )}
                    {canWrite && (
                        <Button buttonText="Add Category" icon={FolderPlus} varient="primary" onClick={openCreate} />
                    )}
                </div>
            </section>

            {loading ? (
                <p className="text-sm text-gray-500 dark:text-gray-300">Loading categories...</p>
            ) : categories.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-300">
                    No job categories yet. Add one, such as Internship or Job. Until then the app shows all jobs in one list.
                </div>
            ) : reordering ? (
                <CourseReorderBoard
                    courses={reorderItems}
                    onSaveOrder={handleSaveOrder}
                    title="Reorder Job Categories"
                    description="Drag categories to arrange their display order in the mobile app."
                />
            ) : (
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {categories.map((cat) => {
                        const { Icon } = JOB_CATEGORY_ICONS.find((i) => i.key === cat.icon) ?? DEFAULT_JOB_CATEGORY_ICON;
                        return (
                            <article
                                key={cat.id}
                                className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-900"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        <div className="rounded-lg bg-yellow-100 p-2.5 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-400">
                                            <Icon size={20} />
                                        </div>
                                        <div>
                                            <h3 className="font-semibold text-gray-900 dark:text-white">{cat.name}</h3>
                                            <p className="text-xs text-gray-500 dark:text-gray-300">
                                                {cat.openJobCount} open job{cat.openJobCount === 1 ? "" : "s"}
                                                {!cat.active && " · Hidden in app"}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-1">
                                        {canUpdate && (
                                            <button
                                                type="button"
                                                onClick={() => openEdit(cat)}
                                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-gray-800"
                                                title="Edit category"
                                            >
                                                <Pencil size={15} />
                                            </button>
                                        )}
                                        {canDelete && (
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(cat)}
                                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-red-600 dark:hover:bg-gray-800"
                                                title="Delete category"
                                            >
                                                <Trash2 size={15} />
                                            </button>
                                        )}
                                    </div>
                                </div>
                                {cat.description && (
                                    <p className="mt-3 line-clamp-2 text-sm text-gray-500 dark:text-gray-300">
                                        {cat.description}
                                    </p>
                                )}
                            </article>
                        );
                    })}
                </section>
            )}

            <Modal
                open={modalOpen}
                title={editingId !== null ? "Edit Job Category" : "Add Job Category"}
                onClose={() => setModalOpen(false)}
                size="md"
            >
                <form onSubmit={handleSave} className="space-y-4">
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                        Category Name *
                        <input
                            required
                            maxLength={120}
                            value={form.name}
                            onChange={(e) => setForm({ ...form, name: e.target.value })}
                            placeholder="e.g. Internship"
                            className={`mt-1 ${INPUT_CLASS}`}
                        />
                    </label>
                    <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                        Description
                        <textarea
                            rows={2}
                            maxLength={300}
                            value={form.description}
                            onChange={(e) => setForm({ ...form, description: e.target.value })}
                            placeholder="Short text shown under the name in the app"
                            className={`mt-1 ${INPUT_CLASS}`}
                        />
                    </label>
                    <div>
                        <p className="mb-1 text-sm font-medium text-gray-700 dark:text-gray-200">Icon</p>
                        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                            {JOB_CATEGORY_ICONS.map(({ key, label, Icon }) => (
                                <button
                                    key={key}
                                    type="button"
                                    aria-pressed={form.icon === key}
                                    onClick={() => setForm({ ...form, icon: key })}
                                    className={`flex flex-col items-center gap-1 rounded-lg border p-2 text-xs ${form.icon === key
                                        ? "border-yellow-500 bg-yellow-100 text-yellow-700"
                                        : "border-gray-200 text-gray-500 hover:border-yellow-400 dark:border-gray-700 dark:text-gray-300"
                                        }`}
                                >
                                    <Icon size={20} />
                                    <span className="w-full truncate text-center">{label}</span>
                                </button>
                            ))}
                        </div>
                    </div>
                    <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                        <input
                            type="checkbox"
                            checked={form.active}
                            onChange={(e) => setForm({ ...form, active: e.target.checked })}
                            className="h-4 w-4 rounded accent-yellow-500"
                        />
                        Show in app (off hides this category and its jobs)
                    </label>
                    <div className="flex justify-end gap-2">
                        <Button buttonText="Cancel" varient="secondary" onClick={() => setModalOpen(false)} />
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-lg bg-yellow-500 px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
                        >
                            {saving ? "Saving..." : "Save"}
                        </button>
                    </div>
                </form>
            </Modal>
        </main>
    );
}
