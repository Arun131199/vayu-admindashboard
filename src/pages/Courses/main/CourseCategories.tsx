import { errorText } from "../../../utils/friendlyError";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import {
    ArrowUpDown,
    FolderPlus,
    Layers,
    Pencil,
    Plus,
    Trash2,
    BookOpen,
    X,
} from "lucide-react";
import BreadCrump from "../../../component/BreadCrump/BreadCrump";
import Button from "../../../component/Buttons/Button";
import CourseReorderBoard from "../../../component/dranAndDropBorad/CourseReorderBoard";
import { toast } from "sonner";
import {
    createCourseCategory,
    deleteCourseCategory,
    getAllCourseCategories,
    getCoursesByCategoryId,
    reorderCourseCategories,
    updateCourseCategory,
    type CourseCategoryItem,
    type CourseRow,
} from "../../../service/courseApi";
import { useAuth } from "../../../context/AuthContext";
import { confirmDialog } from "../../../component/Popup/confirmDialog";

export default function CourseCategories() {
    const navigate = useNavigate();
    const { permissions } = useAuth();

    const canWrite = permissions?.includes("COURSE_WRITE");
    const canUpdate = permissions?.includes("COURSE_UPDATE");
    const canDelete = permissions?.includes("COURSE_DELETE");

    const [categories, setCategories] = useState<CourseCategoryItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Selected category & its courses
    const [selectedCategory, setSelectedCategory] =
        useState<CourseCategoryItem | null>(null);
    const [categoryCourses, setCategoryCourses] = useState<CourseRow[]>([]);
    const [coursesLoading, setCoursesLoading] = useState(false);

    const [reordering, setReordering] = useState(false);
    const reorderItems = useMemo(
        () => categories.map((cat) => ({
            id: cat.id,
            courseName: cat.name,
            courseStatus: `${cat.courseCount ?? 0} courses${cat.active === false ? " · inactive" : ""}`,
        })),
        [categories]
    );

    // Create / Edit modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [editingCategory, setEditingCategory] =
        useState<CourseCategoryItem | null>(null);
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [active, setActive] = useState(true);
    const [iconFile, setIconFile] = useState<File | null>(null);
    const [saving, setSaving] = useState(false);

    const loadCategories = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const data = await getAllCourseCategories(false);
            setCategories(data);
        } catch (err) {
            console.error(err);
            setError(errorText(err, "Failed to load course categories"));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadCategories();
    }, [loadCategories]);

    const handleSaveOrder = async (categoryIds: number[]) => {
        try {
            await reorderCourseCategories(categoryIds);
            toast.success("Category order saved");
            await loadCategories();
        } catch (err) {
            console.error(err);
            toast.error(errorText(err, "Failed to save category order"));
        }
    };

    const handleSelectCategory = async (category: CourseCategoryItem) => {
        setSelectedCategory(category);
        setCoursesLoading(true);
        try {
            const list = await getCoursesByCategoryId(category.id);
            setCategoryCourses(list);
        } catch (err) {
            console.error(err);
            setCategoryCourses([]);
        } finally {
            setCoursesLoading(false);
        }
    };

    const openCreateModal = () => {
        setEditingCategory(null);
        setName("");
        setDescription("");
        setActive(true);
        setIconFile(null);
        setModalOpen(true);
    };

    const openEditModal = (category: CourseCategoryItem) => {
        setEditingCategory(category);
        setName(category.name);
        setDescription(category.description ?? "");
        setActive(category.active ?? true);
        setIconFile(null);
        setModalOpen(true);
    };

    const handleSaveCategory = async (e: FormEvent) => {
        e.preventDefault();
        if (!name.trim()) return;

        setSaving(true);
        try {
            const payload = {
                name: name.trim(),
                description: description.trim() || undefined,
                active,
            };

            if (editingCategory) {
                await updateCourseCategory(editingCategory.id, payload, iconFile);
            } else {
                await createCourseCategory(payload, iconFile);
            }

            setModalOpen(false);
            await loadCategories();
            if (selectedCategory && editingCategory?.id === selectedCategory.id) {
                setSelectedCategory({ ...selectedCategory, ...payload });
            }
        } catch (err: any) {
            toast.error(errorText(err, "Failed to save category"));
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteCategory = async (category: CourseCategoryItem) => {
        if (!(await confirmDialog({ title: "Delete?", message: `Delete category "${category.name}"?`, type: "danger", confirmText: "Delete" }))) return;
        try {
            const res = await deleteCourseCategory(category.id);
            if (res?.success === false) {
                toast.error(res.message || "Failed to delete category");
                return;
            }
            if (selectedCategory?.id === category.id) {
                setSelectedCategory(null);
                setCategoryCourses([]);
            }
            await loadCategories();
        } catch (err: any) {
            toast.error(errorText(err, "Failed to delete category"));
        }
    };

    const breadCrumpOptions = [
        {
            id: 1,
            label: "Dashboard",
            onClick: () => navigate("/admin-dashboard/dashboard"),
        },
        {
            id: 2,
            label: "Courses",
            onClick: () => navigate("/admin-dashboard/courses"),
        },
        { id: 3, label: "Course Categories" },
    ];

    return (
        <main className="space-y-6">
            <BreadCrump
                title="Course Categories"
                options={breadCrumpOptions}
                breadCrumpActive
            />

            <section className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-lg font-semibold dark:text-white">
                        Course Categories
                    </p>
                    <p className="text-sm text-gray-500 dark:text-gray-300">
                        Organize courses by category and view courses inside each category
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        buttonText="All Courses"
                        varient="secondary"
                        onClick={() => navigate("/admin-dashboard/courses")}
                    />
                    {canUpdate && (categories.length > 1 || reordering) && (
                        <Button
                            buttonText={reordering ? "Done" : "Reorder"}
                            icon={ArrowUpDown}
                            varient="secondary"
                            onClick={() => {
                                setSelectedCategory(null);
                                setReordering((prev) => !prev);
                            }}
                        />
                    )}
                    {canWrite && (
                        <Button
                            buttonText="Add Category"
                            icon={FolderPlus}
                            varient="primary"
                            onClick={openCreateModal}
                        />
                    )}
                </div>
            </section>

            {error && <p className="text-sm text-red-500">{error}</p>}

            {loading ? (
                <p className="text-sm text-gray-500 dark:text-gray-300">
                    Loading categories...
                </p>
            ) : categories.length === 0 ? (
                <div className="rounded-xl border border-gray-200 bg-white p-8 text-center dark:border-gray-700 dark:bg-gray-900">
                    <p className="font-medium text-gray-700 dark:text-gray-200">
                        No course categories created yet
                    </p>
                    {canWrite && (
                        <div className="mt-4 inline-flex">
                            <Button
                                buttonText="Create First Category"
                                icon={Plus}
                                varient="primary"
                                onClick={openCreateModal}
                            />
                        </div>
                    )}
                </div>
            ) : reordering ? (
                <CourseReorderBoard
                    courses={reorderItems}
                    onSaveOrder={handleSaveOrder}
                    title="Reorder Course Categories"
                    description="Drag categories to arrange their display order in the mobile app."
                    emptyText="No course categories available."
                />
            ) : (
                <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {categories.map((cat) => {
                        const isSelected = selectedCategory?.id === cat.id;
                        return (
                            <article
                                key={cat.id}
                                onClick={() => handleSelectCategory(cat)}
                                className={`cursor-pointer rounded-xl border p-5 transition ${isSelected
                                        ? "border-yellow-500 bg-yellow-50/40 dark:bg-yellow-500/10"
                                        : "border-gray-200 bg-white hover:border-yellow-400 dark:border-gray-700 dark:bg-gray-900"
                                    }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3">
                                        {cat.iconUrl ? (
                                            <img
                                                src={cat.iconUrl}
                                                alt={cat.name}
                                                className="h-11 w-11 rounded-lg object-cover"
                                            />
                                        ) : (
                                            <div className="rounded-lg bg-yellow-100 p-2.5 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-400">
                                                <Layers size={20} />
                                            </div>
                                        )}
                                        <div>
                                            <h3 className="font-semibold text-gray-900 dark:text-white">
                                                {cat.name}
                                            </h3>
                                            <span className="inline-block rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-medium text-gray-700 dark:bg-gray-800 dark:text-gray-300">
                                                {cat.courseCount ?? 0} Courses
                                            </span>
                                        </div>
                                    </div>

                                    <div
                                        className="flex items-center gap-1"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {canUpdate && (
                                            <button
                                                type="button"
                                                onClick={() => openEditModal(cat)}
                                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-blue-600 dark:hover:bg-gray-800"
                                                title="Edit category"
                                            >
                                                <Pencil size={15} />
                                            </button>
                                        )}
                                        {canDelete && (
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteCategory(cat)}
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

            {/* Courses Inside Selected Category */}
            {selectedCategory && (
                <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-6 shadow-sm dark:border-gray-700 dark:bg-gray-900">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4 dark:border-gray-800">
                        <div className="flex items-center gap-2.5">
                            <BookOpen className="text-yellow-600" size={20} />
                            <div>
                                <h2 className="text-lg font-semibold dark:text-white">
                                    Courses in {selectedCategory.name}
                                </h2>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                    {categoryCourses.length} active course(s) in this category
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            {canWrite && (
                                <Button
                                    buttonText="Add Course to Category"
                                    icon={Plus}
                                    varient="primary"
                                    onClick={() =>
                                        navigate("/admin-dashboard/courses/add-course", {
                                            state: {
                                                presetCategoryId: selectedCategory.id,
                                                presetCategoryName: selectedCategory.name,
                                            },
                                        })
                                    }
                                />
                            )}
                            <button
                                type="button"
                                onClick={() => setSelectedCategory(null)}
                                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                                aria-label="Close category courses"
                            >
                                <X size={18} />
                            </button>
                        </div>
                    </div>

                    {coursesLoading ? (
                        <p className="text-sm text-gray-500 dark:text-gray-300">
                            Loading courses...
                        </p>
                    ) : categoryCourses.length === 0 ? (
                        <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                            No active courses found under &ldquo;{selectedCategory.name}&rdquo;.
                        </p>
                    ) : (
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                            {categoryCourses.map((course) => (
                                <article
                                    key={course.id}
                                    onClick={() =>
                                        navigate(`/admin-dashboard/courses/${course.id}`, {
                                            state: course,
                                        })
                                    }
                                    className="cursor-pointer overflow-hidden rounded-xl border border-gray-200 transition hover:border-yellow-500 dark:border-gray-700 dark:bg-gray-800"
                                >
                                    {course.courseImage && (
                                        <img
                                            src={course.courseImage}
                                            alt={course.courseName}
                                            className="h-36 w-full object-cover"
                                        />
                                    )}
                                    <div className="space-y-2 p-4">
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="text-xs font-semibold text-yellow-600 dark:text-yellow-400">
                                                {course.courseCode}
                                            </span>
                                            <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-xs font-semibold text-green-700">
                                                {course.courseStatus}
                                            </span>
                                        </div>
                                        <h3 className="font-semibold text-gray-900 dark:text-white">
                                            {course.courseName}
                                        </h3>
                                        <div className="flex items-center justify-between pt-1 text-sm text-gray-600 dark:text-gray-300">
                                            <span>{course.courseDuration}</span>
                                            <span className="font-semibold text-gray-900 dark:text-white">
                                                ₹{course.coursePrice}
                                            </span>
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </section>
            )}

            {/* Create / Edit Category Modal */}
            {modalOpen && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
                    onMouseDown={(e) => {
                        if (e.target === e.currentTarget && !saving) setModalOpen(false);
                    }}
                >
                    <form
                        onSubmit={handleSaveCategory}
                        className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 shadow-xl dark:bg-gray-900"
                    >
                        <div className="flex items-center justify-between border-b border-gray-100 pb-3 dark:border-gray-800">
                            <h2 className="text-lg font-semibold dark:text-white">
                                {editingCategory ? "Edit Category" : "Add Course Category"}
                            </h2>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                                Category Name *
                            </label>
                            <input
                                type="text"
                                required
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="e.g. Pilot Training"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                                Description
                            </label>
                            <textarea
                                rows={3}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Short description of this course category"
                                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                            />
                        </div>

                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                                Category Icon / Image
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => setIconFile(e.target.files?.[0] ?? null)}
                                className="w-full text-sm text-gray-600 dark:text-gray-300"
                            />
                        </div>

                        <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                            <input
                                type="checkbox"
                                checked={active}
                                onChange={(e) => setActive(e.target.checked)}
                                className="h-4 w-4 rounded accent-yellow-500"
                            />
                            Active Category
                        </label>

                        <div className="flex justify-end gap-2 pt-2">
                            <Button
                                buttonText="Cancel"
                                varient="secondary"
                                onClick={() => setModalOpen(false)}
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