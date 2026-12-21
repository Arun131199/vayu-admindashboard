import { reportLoadError } from "../../../utils/friendlyError";
import {
    BookmarkCheck,
    Calculator,
    ChartBarStacked,
    Pencil,
    Plus,
    Toolbox,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import BreadCrump from "../../../component/BreadCrump/BreadCrump";
import Button from "../../../component/Buttons/Button";
import Table from "../../../component/Table/Table";
import UniverselButton from "../../../component/Table/TableAction/UniverselButton";
import type { ColumnDef, TableQuery } from "../../../component/Table/tableTypes";
import {
    defaultTableActionFeatures,
    type TableActionFeatures,
} from "../../../utils/tableDataProps";
import GridCard from "../../../component/Cards/GridCard";
import StatusCard from "../../../component/Cards/StatusCard";
import { Layers3 } from "lucide-react";
import GenerateCourseBatchesModal from "./GenerateCourseBatchesModal";

import {
    getAllCourseCategories,
    getAllCourses,
    getArchivedCourses,
    deleteCourse,
    archiveCourse,
    restoreCourse,
    getCourseStats,
    importCourses,
    exportCourses,
    type CourseCategoryItem,
    type CourseRow,
    type CourseStats,
    reorderCourses,
} from "../../../service/courseApi";
import { useAuth } from "../../../context/AuthContext";
import CourseReorderBoard from "../../../component/dranAndDropBorad/CourseReorderBoard";
import { confirmDialog } from "../../../component/Popup/confirmDialog";

export default function CoursesMain() {
    const navigate = useNavigate();
    const { permissions } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const viewFormParams = searchParams.get("view") || "Grid View";
    const [chooseView, setChooseView] = useState(viewFormParams);
    const [dataMode, setDataMode] = useState<"live" | "archived">("live");

    const [categories, setCategories] = useState<CourseCategoryItem[]>([]);
    const [selectedCategoryFilter, setSelectedCategoryFilter] =
        useState<string>("ALL");

    const [batchModalCourse, setBatchModalCourse] = useState<{
        id: number;
        name: string;
    } | null>(null);

    const canWrite = permissions?.includes("COURSE_WRITE");
    const canUpdate = permissions?.includes("COURSE_UPDATE");
    const canDelete = permissions?.includes("COURSE_DELETE");

    const breadcrumpOptions = useMemo(
        () => [
            {
                id: 1,
                label: "Dashboard",
                onClick: () => navigate("/admin-dashboard/dashboard"),
            },
            { id: 2, label: "Courses" },
        ],
        [navigate]
    );

    const [allCourses, setAllCourses] = useState<CourseRow[]>([]);
    const [rows, setRows] = useState<CourseRow[]>([]);
    const [total, setTotal] = useState(0);
    const [loading, setLoading] = useState(false);
    const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const [stats, setStats] = useState<CourseStats>({
        totalCourses: 0,
        activeCourses: 0,
        comingSoonCourses: 0,
        totalEnrollments: 0,
    });
    const [statsLoading, setStatsLoading] = useState(false);

    const statusData = useMemo(
        () => [
            {
                id: 1,
                title: "Total Courses",
                value: String(stats.totalCourses),
                icon: Calculator,
            },
            {
                id: 2,
                title: "Active Courses",
                value: String(stats.activeCourses),
                icon: Toolbox,
            },
            {
                id: 3,
                title: "Coming Soon",
                value: String(stats.comingSoonCourses),
                icon: BookmarkCheck,
            },
            {
                id: 4,
                title: "Total Enrollments",
                value: String(stats.totalEnrollments),
                icon: ChartBarStacked,
            },
        ],
        [stats]
    );

    const loadCategories = useCallback(async () => {
        try {
            const list = await getAllCourseCategories(false);
            setCategories(list);
        } catch (err) {
            reportLoadError(err, "Categories could not be loaded. Please refresh and try again");
        }
    }, []);

    const loadStats = useCallback(async () => {
        setStatsLoading(true);
        try {
            const data = await getCourseStats();
            setStats(data);
        } catch (err) {
            reportLoadError(err, "The summary counts could not be loaded. Please refresh and try again");
        } finally {
            setStatsLoading(false);
        }
    }, []);

    const loadCourses = useCallback(async (mode: "live" | "archived") => {
        setLoading(true);
        setError(null);
        try {
            const data =
                mode === "live" ? await getAllCourses() : await getArchivedCourses();
            setAllCourses(data);
        } catch (err) {
            console.error(err);
            setError(
                mode === "live"
                    ? "Failed to load courses"
                    : "Failed to load archived courses"
            );
        } finally {
            setLoading(false);
            setHasLoadedOnce(true);
        }
    }, []);

    useEffect(() => {
        setHasLoadedOnce(false);
        loadCourses(dataMode);
        if (dataMode === "live") {
            loadStats();
            loadCategories();
        }
    }, [dataMode, loadCourses, loadStats, loadCategories]);

    const displayedCourses = useMemo(() => {
        if (selectedCategoryFilter === "ALL") return allCourses;
        return allCourses.filter(
            (c) =>
                c.courseCategory?.toLowerCase() === selectedCategoryFilter.toLowerCase()
        );
    }, [allCourses, selectedCategoryFilter]);

    const liveColumns = useMemo<ColumnDef<CourseRow>[]>(
        () => [
            {
                key: "courseId",
                header: "Course ID",
                sortable: true,
                accessor: "courseId",
                widthClassName: "w-32",
            },
            {
                key: "courseName",
                header: "Course Name",
                sortable: true,
                accessor: "courseName",
                widthClassName: "min-w-[220px]",
            },
            {
                key: "courseCategory",
                header: "Category",
                sortable: true,
                accessor: "courseCategory",
                widthClassName: "min-w-[160px]",
            },
            {
                key: "courseDuration",
                header: "Duration",
                sortable: true,
                accessor: "courseDuration",
            },
            {
                key: "coursePrice",
                header: "Price",
                sortable: true,
                accessor: "coursePrice",
                cell: (row) => <span>₹{row.coursePrice}</span>,
            },
            {
                key: "enrolledCount",
                header: "Enrolled",
                sortable: true,
                accessor: "enrolledCount",
                cell: (row) => (
                    <span>
                        {row.enrolledCount}/{row.maxStudents}
                    </span>
                ),
            },
            {
                key: "courseStatus",
                header: "Status",
                sortable: true,
                accessor: "courseStatus",
                widthClassName: "w-36",
                cell: (row) => {
                    const color =
                        row.courseStatus === "ACTIVE"
                            ? "bg-green-300 text-green-700"
                            : row.courseStatus === "COMING_SOON"
                                ? "bg-yellow-200 text-yellow-700"
                                : "bg-red-200 text-red-700";
                    return (
                        <span
                            className={`inline-flex min-w-24 items-center justify-center rounded-full px-3 py-1 text-xs font-semibold ${color}`}
                        >
                            {row.courseStatus}
                        </span>
                    );
                },
            },
            {
                key: "createdAt",
                header: "Created At",
                sortable: true,
                accessor: "createdAt",
                widthClassName: "min-w-[160px]",
            },
        ],
        []
    );

    const archivedColumns = useMemo<ColumnDef<CourseRow>[]>(
        () => [
            {
                key: "courseId",
                header: "Course ID",
                sortable: true,
                accessor: "courseId",
                widthClassName: "w-32",
            },
            {
                key: "courseName",
                header: "Course Name",
                sortable: true,
                accessor: "courseName",
                widthClassName: "min-w-[220px]",
            },
            {
                key: "courseCategory",
                header: "Category",
                sortable: true,
                accessor: "courseCategory",
                widthClassName: "min-w-[160px]",
            },
            {
                key: "updatedAt",
                header: "Archived On",
                sortable: true,
                accessor: "createdAt",
                widthClassName: "min-w-[160px]",
            },
        ],
        []
    );

    const columns = dataMode === "live" ? liveColumns : archivedColumns;

    const tableActionFeatures: TableActionFeatures = useMemo(
        () => ({
            ...defaultTableActionFeatures,
            showDateFilter: dataMode === "live",
            showEdit: dataMode === "live" && canUpdate,
            showDelete: dataMode === "live" && canDelete,
            showCustomButton: dataMode === "live",
        }),
        [dataMode, canUpdate, canDelete]
    );

    const matchesQuery = useCallback(
        (rowsToFilter: CourseRow[], query: TableQuery) => {
            let next = [...rowsToFilter];

            if (query.search.trim()) {
                const needle = query.search.toLowerCase();
                next = next.filter((row) =>
                    Object.values(row).some((value) =>
                        String(value).toLowerCase().includes(needle)
                    )
                );
            }

            if (query.dateFrom || query.dateTo) {
                next = next.filter((row) => {
                    const rowDate = row.createdAt?.slice(0, 10) ?? "";
                    if (!rowDate) return false;
                    const matchesFrom = !query.dateFrom || rowDate >= query.dateFrom;
                    const matchesTo = !query.dateTo || rowDate <= query.dateTo;
                    return matchesFrom && matchesTo;
                });
            }

            if (query.sortKey) {
                const dir = query.sortDir === "desc" ? -1 : 1;
                next.sort((a, b) => {
                    const sortKey = query.sortKey as keyof CourseRow;
                    const av = String(a[sortKey] ?? "");
                    const bv = String(b[sortKey] ?? "");
                    return (
                        av.localeCompare(bv, undefined, {
                            numeric: true,
                            sensitivity: "base",
                        }) * dir
                    );
                });
            }

            return next;
        },
        []
    );

    const fetchCourses = useCallback(
        (query: TableQuery) => {
            setLoading(true);
            try {
                const filtered = matchesQuery(displayedCourses, query);
                const totalCount = filtered.length;
                const start = (query.page - 1) * query.pageSize;
                const end = start + query.pageSize;
                setRows(filtered.slice(start, end));
                setTotal(totalCount);
            } finally {
                setLoading(false);
            }
        },
        [displayedCourses, matchesQuery]
    );

    const handleDelete = useCallback(
        async (row: CourseRow) => {
            await deleteCourse(row.id);
            await loadCourses("live");
            await loadStats();
        },
        [loadCourses, loadStats]
    );

    const handleArchiveSelected = useCallback(
        async (selectedRows: CourseRow[]) => {
            for (const row of selectedRows) {
                await archiveCourse(row.id);
            }
            await loadCourses("live");
            await loadStats();
        },
        [loadCourses, loadStats]
    );

    const handleImportFile = useCallback(
        async (file: File) => {
            const result = await importCourses(file);
            await loadCourses("live");
            await loadStats();
        return result;
        },
        [loadCourses, loadStats]
    );

    const handleExportFile = useCallback(
        async (format: string, selectedIds: string[]) => {
            const exportType = format.toUpperCase() as "EXCEL" | "PDF" | "CSV";
            const courseIds =
                selectedIds.length > 0
                    ? rows
                        .filter((r) => selectedIds.includes(String(r.id)))
                        .map((r) => r.courseId)
                    : undefined;
            await exportCourses(exportType, courseIds);
        },
        [rows]
    );

    const handleRestore = useCallback(
        async (row: CourseRow) => {
            if (!(await confirmDialog({ title: "Restore?", message: `Restore "${row.courseName}" back to live courses?`, type: "info", confirmText: "Restore" }))) return;
            await restoreCourse(row.id);
            await loadCourses("archived");
        },
        [loadCourses]
    );

    const saveCourseOrder = useCallback(
        async (courseIds: number[]) => {
            try {
                await reorderCourses(courseIds);
                await loadCourses("live");
            } catch (error) {
                console.error("Course reorder failed:", error);
                throw error;
            }
        },
        [loadCourses]
    );

    return (
        <main className="space-y-4">
            <section>
                <BreadCrump
                    title="Courses"
                    options={breadcrumpOptions}
                    breadCrumpActive
                />
            </section>
            <section className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <p className="text-lg font-semibold dark:text-white">
                        {dataMode === "live" ? "Course Management" : "Archived Courses"}
                    </p>
                    <p className="text-md font-semibold text-gray-500 dark:text-gray-300">
                        {dataMode === "live"
                            ? "Manage training programs and enrollments"
                            : "Courses hidden from customers — restore anytime"}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {dataMode === "live" && canWrite && (
                        <Button
                            buttonText="Add New Courses"
                            icon={Plus}
                            varient="primary"
                            onClick={() => navigate("add-course")}
                        />
                    )}
                    {dataMode === "archived" && (
                        <Button
                            buttonText="Back to Courses"
                            varient="secondary"
                            onClick={() => setDataMode("live")}
                        />
                    )}
                </div>
            </section>

            {error && <p className="text-red-500">{error}</p>}

            {dataMode === "live" && categories.length > 0 && (
                <section className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setSelectedCategoryFilter("ALL")}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${selectedCategoryFilter === "ALL"
                                ? "bg-yellow-500 text-black"
                                : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200"
                            }`}
                    >
                        All Categories ({allCourses.length})
                    </button>
                    {categories.map((cat) => (
                        <button
                            key={cat.id}
                            type="button"
                            onClick={() => setSelectedCategoryFilter(cat.name)}
                            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${selectedCategoryFilter.toLowerCase() === cat.name.toLowerCase()
                                    ? "bg-yellow-500 text-black"
                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200"
                                }`}
                        >
                            {cat.name}
                        </button>
                    ))}
                </section>
            )}

            <section aria-label={`Courses ${chooseView}`} className="space-y-4">
                <div className="flex flex-wrap gap-2">
                    {["Grid View", "Table View", "Reorder View"].map((view) => (
                        <button
                            key={view}
                            type="button"
                            onClick={() => {
                                setChooseView(view);
                                setSearchParams({ view });
                            }}
                            className={`rounded-lg px-4 py-2 text-sm font-medium transition ${chooseView === view
                                    ? "bg-yellow-500 text-black"
                                    : "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-white"
                                }`}
                        >
                            {view}
                        </button>
                    ))}
                </div>
                {dataMode === "live" && chooseView === "Reorder View" ? (
                    <CourseReorderBoard
                        courses={displayedCourses}
                        onSaveOrder={saveCourseOrder}
                    />
                ) : dataMode === "live" && chooseView === "Grid View" ? (
                    <div className="space-y-5">
                        <div>
                            <StatusCard
                                data={statusData}
                                gridcount={4}
                                loading={statsLoading}
                            />
                        </div>
                        <GridCard
                            data={displayedCourses}
                            loading={loading && !hasLoadedOnce}
                            onClickEdit={
                                canUpdate
                                    ? (course) =>
                                        navigate(`edit-course/${course.id}`, { state: course })
                                    : undefined
                            }
                        />
                    </div>
                ) : dataMode === "live" ? (
                    <Table<CourseRow>
                        mode="server"
                        data={rows}
                        columns={columns}
                        rowKey={(row) => String(row.id)}
                        dateFilterAccessor="createdAt"
                        loading={loading && !hasLoadedOnce}
                        totalCount={total}
                        onServerQueryChange={fetchCourses}
                        tableActionFeatures={tableActionFeatures}
                        onViewRow={(row) =>
                            navigate(`/admin-dashboard/courses/${row.id}`, { state: row })
                        }
                        onEditRow={
                            canUpdate
                                ? (row) => navigate(`edit-course/${row.id}`, { state: row })
                                : undefined
                        }
                        onDeleteRow={canDelete ? handleDelete : undefined}
                        onArchiveSelected={handleArchiveSelected}
                        onShowArchive={() => setDataMode("archived")}
                        onImportFile={handleImportFile}
                        onExportFile={handleExportFile}
                        onRefresh={() => {
                            loadCourses("live");
                            loadStats();
                            loadCategories();
                        }}
                        showRowActions={true}
                        renderRowActions={(row) => (
                            <div className="flex items-center gap-2">
                                {canUpdate && (
                                    <UniverselButton
                                        icon={Pencil}
                                        onClick={() =>
                                            navigate(`edit-course/${row.id}`, { state: row })
                                        }
                                        label="Edit"
                                        showTooltip={false}
                                    />
                                )}
                                {canWrite && (
                                    <Button
                                        buttonText="Generate Batches"
                                        icon={Layers3}
                                        varient="primary"
                                        onClick={() =>
                                            setBatchModalCourse({
                                                id: row.id,
                                                name: row.courseName,
                                            })
                                        }
                                    />
                                )}
                            </div>
                        )}
                    />
                ) : (
                    <Table<CourseRow>
                        mode="server"
                        data={rows}
                        columns={columns}
                        rowKey={(row) => String(row.id)}
                        loading={loading && !hasLoadedOnce}
                        totalCount={total}
                        onServerQueryChange={fetchCourses}
                        tableActionFeatures={tableActionFeatures}
                        onRefresh={() => loadCourses("archived")}
                        showRowActions
                        renderRowActions={(row) => (
                            <div className="flex items-center gap-2">
                                {canUpdate && (
                                    <Button
                                        buttonText="Restore"
                                        varient="primary"
                                        onClick={() => handleRestore(row)}
                                    />
                                )}
                            </div>
                        )}
                    />
                )}
            </section>

            {batchModalCourse && (
                <GenerateCourseBatchesModal
                    courseId={batchModalCourse.id}
                    courseName={batchModalCourse.name}
                    onClose={() => setBatchModalCourse(null)}
                    onSuccess={() => {
                        setBatchModalCourse(null);
                    }}
                />
            )}
        </main>
    );
}