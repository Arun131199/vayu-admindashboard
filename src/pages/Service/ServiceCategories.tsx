import { errorText } from "../../utils/friendlyError";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, FolderPlus, Pencil, Trash2, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import BreadCrump from "../../component/BreadCrump/BreadCrump";
import Button from "../../component/Buttons/Button";
import Table from "../../component/Table/Table";
import type { ColumnDef } from "../../component/Table/tableTypes";
import {
    createServiceCategory,
    deleteServiceCategory,
    getAllServiceCategoriesAdmin,
    updateServiceCategory,
    type ServiceCategoryRow,
} from "../../service/serviceApi";
import { hasPermission } from "../../utils/permissions";

export default function ServiceCategories() {
    const navigate = useNavigate();
    const { permissions } = useAuth();
    const canWrite = hasPermission(permissions, "SERVICE", "WRITE");
    const canUpdate = hasPermission(permissions, "SERVICE", "UPDATE");
    const canDelete = hasPermission(permissions, "SERVICE", "DELETE");
    const [categories, setCategories] = useState<ServiceCategoryRow[]>([]);
    const [loading, setLoading] = useState(false);

    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [image, setImage] = useState<File | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [editing, setEditing] = useState<ServiceCategoryRow | null>(null);
    const [editName, setEditName] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editImage, setEditImage] = useState<File | null>(null);
    const [saving, setSaving] = useState(false);
    const [editError, setEditError] = useState<string | null>(null);

    const breadCrumpOptions = useMemo(
        () => [
            { id: 1, label: "Services" },
            { id: 2, label: "Categories" },
        ],
        []
    );

    const loadCategories = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const list = await getAllServiceCategoriesAdmin();
            setCategories(list);
        } catch (err) {
            console.error(err);
            setError(errorText(err, "Failed to load service categories"));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadCategories();
    }, [loadCategories]);

    const handleCreateCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) {
            setError("Category name is required");
            return;
        }

        setSubmitting(true);
        setError(null);
        try {
            await createServiceCategory(
                { name: name.trim(), description: description.trim() || undefined },
                image
            );
            setName("");
            setDescription("");
            setImage(null);
            await loadCategories();
        } catch (err: any) {
            setError(errorText(err, "Failed to create category"));
        } finally {
            setSubmitting(false);
        }
    };

    const openEdit = (row: ServiceCategoryRow) => {
        setEditing(row);
        setEditName(row.name);
        setEditDescription(row.description ?? "");
        setEditImage(null);
        setEditError(null);
    };

    const handleSaveEdit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editing || saving) return;
        if (editName.trim().length < 2) {
            setEditError("Category name must have at least 2 letters");
            return;
        }

        setSaving(true);
        setEditError(null);
        try {
            await updateServiceCategory(
                editing.id,
                { name: editName.trim(), description: editDescription.trim() },
                editImage
            );
            setEditing(null);
            await loadCategories();
        } catch (err) {
            setEditError(errorText(err, "Failed to update category"));
        } finally {
            setSaving(false);
        }
    };

    const handleToggleActive = async (row: ServiceCategoryRow) => {
        await updateServiceCategory(row.id, { active: !row.active });
        await loadCategories();
    };

    const handleDeleteRow = async (row: ServiceCategoryRow) => {
        await deleteServiceCategory(row.id);
        await loadCategories();
    };

    const columns = useMemo<ColumnDef<ServiceCategoryRow>[]>(
        () => [
            { key: "id", header: "ID", sortable: true, accessor: "id", widthClassName: "w-20" },
            {
                key: "name",
                header: "Category Name",
                sortable: true,
                accessor: "name",
                widthClassName: "min-w-[180px]",
            },
            {
                key: "description",
                header: "Description",
                accessor: "description",
                widthClassName: "min-w-[220px]",
                cell: (row) => (
                    <span className="text-xs text-gray-600 dark:text-gray-300">
                        {row.description || "-"}
                    </span>
                ),
            },
            {
                key: "serviceCount",
                header: "Services",
                sortable: true,
                accessor: "serviceCount",
                widthClassName: "w-28",
            },
            {
                key: "active",
                header: "Status",
                sortable: true,
                accessor: "active",
                widthClassName: "w-32",
                cell: (row) => (
                    <span
                        className={[
                            "inline-flex items-center justify-center rounded-full px-3 py-1 text-xs font-semibold",
                            row.active
                                ? "bg-green-100 text-green-700"
                                : "bg-red-100 text-red-700",
                        ].join(" ")}
                    >
                        {row.active ? "Active" : "Inactive"}
                    </span>
                ),
            },
        ],
        []
    );

    return (
        <main className="flex flex-col space-y-4">
            <section className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <button
                        type="button"
                        onClick={() => navigate(-1)}
                        className="rounded-lg bg-gray-50 shadow-xl border border-gray-200 p-2 hover:bg-gray-50 dark:text-white cursor-pointer"
                    >
                        <ArrowLeft size={18} />
                    </button>
                    <BreadCrump
                        breadCrumpActive={false}
                        options={breadCrumpOptions}
                        title="Service Categories"
                        subtitles="Create categories first, then add services under each category"
                    />
                </div>
                {canWrite && <Button
                    buttonText="Add Service"
                    varient="primary"
                    onClick={() => navigate("../../service/add-service")}
                />}
            </section>

            {/* Create Category Form */}
            {canWrite && <form
                onSubmit={handleCreateCategory}
                className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-gray-700 dark:bg-gray-900 space-y-4"
            >
                <div className="flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
                    <FolderPlus size={18} />
                    <span>Create Service Category</span>
                </div>

                {error && <p className="text-sm text-red-500">{error}</p>}

                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Category name (e.g. Agriculture, Mapping)"
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                        required
                    />
                    <input
                        type="text"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Short description (optional)"
                        className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                    <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) => setImage(e.target.files?.[0] ?? null)}
                        className="text-sm dark:text-gray-300"
                    />
                </div>

                <Button
                    buttonText={submitting ? "Creating..." : "Create Category"}
                    varient="primary"
                    type="submit"
                />
            </form>}

            {/* Categories Table */}
            <section className="">
                <Table<ServiceCategoryRow>
                    mode="client"
                    data={categories}
                    columns={columns}
                    rowKey={(row: any) => String(row.id)}
                    dateFilterAccessor="createdAt"
                    loading={loading}
                    onRefresh={loadCategories}
                    onDeleteRow={canDelete ? handleDeleteRow : undefined}
                    showRowActions
                    tableActionFeatures={{
                        showImport: false,
                        showExport: false,
                        showArchive: false,
                    }}
                    renderRowActions={(row: any) => (
                        <div className="flex items-center gap-2">
                            {canUpdate && <button
                                type="button"
                                onClick={() => openEdit(row)}
                                className="rounded-lg p-1.5 text-gray-600 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                                title="Edit Category"
                                aria-label={`Edit ${row.name}`}
                            >
                                <Pencil size={15} />
                            </button>}
                            {canUpdate && <button
                                type="button"
                                onClick={() => handleToggleActive(row)}
                                className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                                {row.active ? "Deactivate" : "Activate"}
                            </button>}
                            {canDelete && <button
                                type="button"
                                onClick={() => handleDeleteRow(row)}
                                className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                                title="Delete Category"
                            >
                                <Trash2 size={15} />
                            </button>}
                        </div>
                    )}
                />
            </section>

            {/* Edit Category Modal */}
            {editing && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget && !saving) setEditing(null);
                    }}
                >
                    <form
                        onSubmit={handleSaveEdit}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="edit-service-category"
                        className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900"
                    >
                        <div className="flex items-center justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
                            <h2 id="edit-service-category" className="text-lg font-semibold dark:text-white">
                                Edit Category
                            </h2>
                            <button
                                type="button"
                                onClick={() => setEditing(null)}
                                disabled={saving}
                                aria-label="Close"
                                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {editError && <p role="alert" className="text-sm text-red-500">{editError}</p>}

                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                            Category Name *
                            <input
                                type="text"
                                required
                                maxLength={100}
                                value={editName}
                                onChange={(e) => setEditName(e.target.value)}
                                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                            />
                        </label>

                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-200">
                            Description
                            <textarea
                                rows={3}
                                maxLength={200}
                                value={editDescription}
                                onChange={(e) => setEditDescription(e.target.value)}
                                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm font-normal dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                            />
                        </label>

                        <div className="flex items-end gap-3">
                            {editing.imageUrl && !editImage && (
                                <img
                                    src={editing.imageUrl}
                                    alt="Current category"
                                    className="h-14 w-14 shrink-0 rounded-lg object-cover"
                                />
                            )}
                            <label className="block min-w-0 text-sm font-medium text-gray-700 dark:text-gray-200">
                                Change Image (optional)
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/webp"
                                    onChange={(e) => setEditImage(e.target.files?.[0] ?? null)}
                                    className="mt-1 w-full text-sm font-normal text-gray-600 dark:text-gray-300"
                                />
                            </label>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button
                                buttonText="Cancel"
                                varient="secondary"
                                onClick={() => !saving && setEditing(null)}
                            />
                            <Button
                                buttonText={saving ? "Saving..." : "Save"}
                                varient="primary"
                                type="submit"
                            />
                        </div>
                    </form>
                </div>
            )}
        </main>
    );
}