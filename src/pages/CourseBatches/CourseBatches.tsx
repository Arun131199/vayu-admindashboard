import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, CalendarPlus, Info, Plus, Users } from "lucide-react";
import { toast } from "sonner";
import BreadCrump from "../../component/BreadCrump/BreadCrump";
import Button from "../../component/Buttons/Button";
import StatusCard from "../../component/Cards/StatusCard";
import ConfirmationPopup from "../../component/Popup/ConfirmationPopup";
import GenerateCourseBatchesModal from "../../component/CourseBatches/GenerateCourseBatchesModal";
import CourseBatchFormModal from "../../component/CourseBatches/CourseBatchFormModal";
import CourseBatchDetailModal from "../../component/CourseBatches/CourseBatchDetailModal";
import { useAuth } from "../../context/AuthContext";
import { getAllCourses, type CourseRow } from "../../service/courseApi";
import {
    deleteCourseBatch,
    getCourseBatchErrorMessage,
    getCourseBatches,
    getUnassignedCourseStudents,
    type CourseBatch,
} from "../../service/courseBatchApi";
import { dayLabel, formatBatchDate } from "../../utils/rpcBatchDate";

type Filter = "upcoming" | "past" | "all";

const filterTabs: { key: Filter; label: string }[] = [
    { key: "upcoming", label: "Upcoming" },
    { key: "past", label: "Past" },
    { key: "all", label: "All" },
];

const selectClass =
    "rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 dark:text-white px-3 py-2 outline-none focus:border-yellow-500";

export default function CourseBatches() {
    const { permissions } = useAuth();
    const canWrite = permissions?.includes("COURSE_ENROLLMENT_WRITE");
    const canUpdate = permissions?.includes("COURSE_ENROLLMENT_UPDATE");
    const canDelete = permissions?.includes("COURSE_ENROLLMENT_DELETE");

    const [courses, setCourses] = useState<CourseRow[]>([]);
    const [courseId, setCourseId] = useState<number | null>(null);
    const [batches, setBatches] = useState<CourseBatch[]>([]);
    const [unassignedCount, setUnassignedCount] = useState(0);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [filter, setFilter] = useState<Filter>("upcoming");

    const [generateOpen, setGenerateOpen] = useState(false);
    const [formOpen, setFormOpen] = useState(false);
    const [editBatch, setEditBatch] = useState<CourseBatch | null>(null);
    const [detailId, setDetailId] = useState<number | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<CourseBatch | null>(null);
    const [deleting, setDeleting] = useState(false);

    const breadCrumpOptions = useMemo(() => [{ id: 1, label: "Course Batches" }], []);

    const selectedCourse = useMemo(
        () => courses.find((c) => c.id === courseId) ?? null,
        [courses, courseId]
    );

    // Courses for the dropdown
    useEffect(() => {
        let cancelled = false;
        (async () => {
            try {
                const list = await getAllCourses();
                if (cancelled) return;
                setCourses(list);
                setCourseId((current) => current ?? (list.length > 0 ? list[0].id : null));
            } catch (err) {
                console.error(err);
                if (!cancelled) setError(getCourseBatchErrorMessage(err, "Failed to load courses"));
            }
        })();
        return () => {
            cancelled = true;
        };
    }, []);

    const loadBatches = useCallback(async () => {
        if (courseId === null) {
            setBatches([]);
            setUnassignedCount(0);
            return;
        }
        setLoading(true);
        setError(null);
        try {
            const data = await getCourseBatches(courseId);
            setBatches(data);
            if (canUpdate) {
                const unassigned = await getUnassignedCourseStudents(courseId);
                setUnassignedCount(unassigned.length);
            }
        } catch (err) {
            console.error(err);
            setError(getCourseBatchErrorMessage(err, "Failed to load batches"));
        } finally {
            setLoading(false);
        }
    }, [courseId, canUpdate]);

    useEffect(() => {
        loadBatches();
    }, [loadBatches]);

    const upcoming = useMemo(() => batches.filter((b) => !b.past), [batches]);

    const statusData = useMemo(() => {
        const totalSeats = upcoming.reduce((sum, b) => sum + b.maxStudents, 0);
        const booked = upcoming.reduce((sum, b) => sum + b.bookedStudents, 0);
        return [
            { id: 1, title: "Upcoming Batches", value: String(upcoming.length), icon: CalendarClock },
            { id: 2, title: "Total Seats", value: String(totalSeats), icon: Info },
            { id: 3, title: "Booked", value: String(booked), icon: Users },
            { id: 4, title: "Seats Available", value: String(totalSeats - booked), icon: CalendarPlus },
        ];
    }, [upcoming]);

    const visible = useMemo(() => {
        if (filter === "upcoming") return batches.filter((b) => !b.past);
        if (filter === "past") return batches.filter((b) => b.past).reverse();
        return batches;
    }, [batches, filter]);

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await deleteCourseBatch(deleteTarget.id);
            toast.success("Batch deleted");
            setDeleteTarget(null);
            await loadBatches();
        } catch (err) {
            console.error(err);
            toast.error(getCourseBatchErrorMessage(err, "Unable to delete batch"));
        } finally {
            setDeleting(false);
        }
    };

    const openCreate = () => {
        setEditBatch(null);
        setFormOpen(true);
    };

    const openEdit = (batch: CourseBatch) => {
        setEditBatch(batch);
        setFormOpen(true);
    };

    const statusBadge = (batch: CourseBatch) => {
        if (batch.past) {
            return <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">Completed</span>;
        }
        if (batch.status === "FULL") {
            return <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-600">Full</span>;
        }
        return <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-600">Available</span>;
    };

    return (
        <main className="space-y-4">
            <section className="flex items-center justify-between flex-wrap gap-3">
                <BreadCrump
                    breadCrumpActive={false}
                    options={breadCrumpOptions}
                    title="Course Batches"
                    subtitles="Create batches for a course and manage seats. Students pick a batch in the app, then pay."
                />
                {canWrite && (
                    <div className="flex items-center gap-3">
                        <Button
                            buttonText="Generate Batches"
                            icon={CalendarPlus}
                            varient="primary"
                            onClick={() => setGenerateOpen(true)}
                        />
                        <Button buttonText="Add Batch" icon={Plus} onClick={openCreate} />
                    </div>
                )}
            </section>

            <section className="flex items-center gap-3 flex-wrap">
                <label className="text-sm font-medium dark:text-gray-200" htmlFor="course-batch-course">
                    Course
                </label>
                <select
                    id="course-batch-course"
                    className={`${selectClass} min-w-64`}
                    value={courseId ?? ""}
                    onChange={(e) => setCourseId(e.target.value ? Number(e.target.value) : null)}
                >
                    {courses.length === 0 && <option value="">No courses</option>}
                    {courses.map((c) => (
                        <option key={c.id} value={c.id}>
                            {c.courseName}
                        </option>
                    ))}
                </select>
            </section>

            {error && <p className="text-red-500">{error}</p>}

            {unassignedCount > 0 && (
                <div className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-gray-800 dark:border-amber-600 p-3 text-sm text-amber-800 dark:text-amber-300">
                    {unassignedCount} paid student(s) of this course do not have a batch yet. Open any upcoming batch
                    and add them from the "Paid students waiting for a batch" list.
                </div>
            )}

            <section>
                <StatusCard data={statusData} gridcount={4} loading={loading && batches.length === 0} />
            </section>

            <section className="rounded-md bg-white dark:bg-gray-900 shadow-xl p-4 space-y-4">
                <div className="flex items-center gap-2">
                    {filterTabs.map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setFilter(tab.key)}
                            className={`px-4 py-1.5 rounded-lg text-sm font-medium cursor-pointer border ${filter === tab.key
                                ? "bg-yellow-500 text-gray-900 border-yellow-500"
                                : "bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-300 border-gray-300 dark:border-gray-700"
                                }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left dark:text-gray-200">
                        <thead className="bg-gray-50 dark:bg-gray-800">
                            <tr>
                                <th className="px-3 py-3">Batch</th>
                                <th className="px-3 py-3">Start date</th>
                                <th className="px-3 py-3">Day</th>
                                <th className="px-3 py-3 min-w-40">Seats (Booked / Total)</th>
                                <th className="px-3 py-3">Available</th>
                                <th className="px-3 py-3">Status</th>
                                <th className="px-3 py-3">Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading && batches.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="px-3 py-6 text-center text-gray-500">Loading...</td>
                                </tr>
                            )}
                            {!loading && visible.length === 0 && (
                                <tr>
                                    <td colSpan={7} className="px-3 py-6 text-center text-gray-500">
                                        No batches found for this course.
                                        {canWrite ? " Use \"Generate Batches\" to create them." : ""}
                                    </td>
                                </tr>
                            )}
                            {visible.map((batch) => {
                                const percent = batch.maxStudents > 0
                                    ? Math.min(100, Math.round((batch.bookedStudents / batch.maxStudents) * 100))
                                    : 0;
                                return (
                                    <tr key={batch.id} className="border-t border-gray-200 dark:border-gray-700">
                                        <td className="px-3 py-3 font-semibold">{batch.batchName}</td>
                                        <td className="px-3 py-3">{formatBatchDate(batch.startDate)}</td>
                                        <td className="px-3 py-3">{dayLabel(batch.batchDay)}</td>
                                        <td className="px-3 py-3">
                                            <div className="flex items-center gap-3">
                                                <div className="w-24 bg-gray-200 rounded-full h-2">
                                                    <div className="bg-yellow-500 h-2 rounded-full" style={{ width: `${percent}%` }} />
                                                </div>
                                                <span>{batch.bookedStudents} / {batch.maxStudents}</span>
                                            </div>
                                        </td>
                                        <td className="px-3 py-3">{batch.availableSeats}</td>
                                        <td className="px-3 py-3">{statusBadge(batch)}</td>
                                        <td className="px-3 py-3">
                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setDetailId(batch.id)}
                                                    className="px-3 py-1 rounded-lg border border-gray-300 dark:border-gray-700 cursor-pointer"
                                                >
                                                    View
                                                </button>
                                                {canUpdate && !batch.past && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openEdit(batch)}
                                                        className="px-3 py-1 rounded-lg border border-yellow-500 text-yellow-600 cursor-pointer"
                                                    >
                                                        Edit Seats
                                                    </button>
                                                )}
                                                {canDelete && batch.bookedStudents === 0 && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setDeleteTarget(batch)}
                                                        className="px-3 py-1 rounded-lg border border-red-400 text-red-500 cursor-pointer"
                                                    >
                                                        Delete
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </section>

            <GenerateCourseBatchesModal
                open={generateOpen}
                courseId={courseId}
                courseName={selectedCourse?.courseName ?? ""}
                onClose={() => setGenerateOpen(false)}
                onDone={loadBatches}
            />

            <CourseBatchFormModal
                open={formOpen}
                courseId={courseId}
                courseName={selectedCourse?.courseName ?? ""}
                batch={editBatch}
                onClose={() => setFormOpen(false)}
                onDone={loadBatches}
            />

            <CourseBatchDetailModal
                open={detailId !== null}
                batchId={detailId}
                courseId={courseId}
                canManage={Boolean(canUpdate)}
                allBatches={batches}
                onClose={() => setDetailId(null)}
                onChanged={loadBatches}
            />

            <ConfirmationPopup
                open={deleteTarget !== null}
                type="danger"
                title="Delete batch?"
                message={
                    deleteTarget
                        ? `Delete the ${deleteTarget.batchName} batch starting on ${formatBatchDate(deleteTarget.startDate)}? Students can no longer pick this date.`
                        : ""
                }
                confirmButtonText="Delete"
                loading={deleting}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
            />
        </main>
    );
}