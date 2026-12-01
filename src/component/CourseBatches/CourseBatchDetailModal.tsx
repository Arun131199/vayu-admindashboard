import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import Modal from "../Table/Modal";
import ConfirmationPopup from "../Popup/ConfirmationPopup";
import AnimatedLoadingSkeleton from "../Skeleton/AnimatedLoadingSkeleton";
import {
    assignStudentToCourseBatch,
    getCourseBatchDetail,
    getCourseBatchErrorMessage,
    getUnassignedCourseStudents,
    removeStudentFromCourseBatch,
    searchAssignableCourseStudents,
    type CourseBatch,
    type CourseBatchDetail,
    type CourseBatchStudent,
} from "../../service/courseBatchApi";
import { dayLabel, formatBatchDate } from "../../utils/rpcBatchDate";

type Props = {
    open: boolean;
    batchId: number | null;
    courseId: number | null;
    // batches of the same course, used for "Move to"
    allBatches: CourseBatch[];
    canManage: boolean; // add / move / remove students (COURSE_ENROLLMENT_UPDATE)
    onClose: () => void;
    onChanged: () => void;
};

const selectClass =
    "rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 dark:text-white px-3 py-2 outline-none focus:border-yellow-500";
const inputClass =
    "w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 dark:text-white px-3 py-2 outline-none focus:border-yellow-500";

type Confirmation = {
    title: string;
    message: string;
    confirmButtonText: string;
    type: "warning" | "danger";
    onConfirm: () => void;
};

const paymentBadge = (student: CourseBatchStudent) => {
    if (student.paymentStatus === "SUCCESS") {
        return <span className="px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-600">Paid</span>;
    }
    if (student.onHold) {
        return <span className="px-2 py-0.5 rounded-full text-xs bg-yellow-100 text-yellow-700">Seat on hold (unpaid)</span>;
    }
    return <span className="px-2 py-0.5 rounded-full text-xs bg-gray-100 text-gray-600">Not paid</span>;
};

export default function CourseBatchDetailModal({
    open,
    batchId,
    courseId,
    allBatches,
    canManage,
    onClose,
    onChanged,
}: Props) {
    const [detail, setDetail] = useState<CourseBatchDetail | null>(null);
    const [paidWaiting, setPaidWaiting] = useState<CourseBatchStudent[]>([]);
    const [searchText, setSearchText] = useState("");
    const [searchResults, setSearchResults] = useState<CourseBatchStudent[]>([]);
    const [searching, setSearching] = useState(false);
    const [loading, setLoading] = useState(false);
    const [working, setWorking] = useState(false);
    const [confirmation, setConfirmation] = useState<Confirmation | null>(null);

    const load = useCallback(async () => {
        if (batchId === null) return;
        setLoading(true);
        try {
            const [d, waiting] = await Promise.all([
                getCourseBatchDetail(batchId),
                canManage && courseId !== null
                    ? getUnassignedCourseStudents(courseId)
                    : Promise.resolve([] as CourseBatchStudent[]),
            ]);
            setDetail(d);
            setPaidWaiting(waiting);
        } catch (err) {
            console.error(err);
            toast.error(getCourseBatchErrorMessage(err, "Unable to load batch details"));
        } finally {
            setLoading(false);
        }
    }, [batchId, courseId, canManage]);

    useEffect(() => {
        if (open) {
            setDetail(null);
            setSearchText("");
            setSearchResults([]);
            load();
        }
    }, [open, load]);

    // Search students (without a batch) while typing
    useEffect(() => {
        const q = searchText.trim();
        if (!open || !canManage || courseId === null || q.length < 2) {
            setSearchResults([]);
            return;
        }

        let cancelled = false;
        const timer = setTimeout(async () => {
            setSearching(true);
            try {
                const results = await searchAssignableCourseStudents(courseId, q);
                if (!cancelled) setSearchResults(results);
            } catch (err) {
                console.error(err);
                if (!cancelled) toast.error(getCourseBatchErrorMessage(err, "Unable to search students"));
            } finally {
                if (!cancelled) setSearching(false);
            }
        }, 350);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [searchText, open, canManage, courseId]);

    const batch = detail?.batch ?? null;
    const students = detail?.students ?? [];
    const canEditBatch = canManage && batch !== null && !batch.past;
    const canAddHere = canEditBatch && (batch?.availableSeats ?? 0) > 0;

    // Other upcoming batches of this course with free seats, used for "Move to"
    const moveTargets = useMemo(
        () => allBatches.filter((b) => b.id !== batchId && !b.past && b.availableSeats > 0),
        [allBatches, batchId]
    );

    // Students shown under the search box: search results, or the paid students still waiting
    const candidates = searchText.trim().length >= 2 ? searchResults : paidWaiting;

    const runAssign = async (targetBatchId: number, student: CourseBatchStudent) => {
        setWorking(true);
        try {
            await assignStudentToCourseBatch(targetBatchId, student.enrollmentDbId);
            toast.success(`${student.fullName} added`);
            setSearchText("");
            setSearchResults([]);
            onChanged();
            await load();
        } catch (err) {
            console.error(err);
            toast.error(getCourseBatchErrorMessage(err, "Unable to add student"));
        } finally {
            setWorking(false);
        }
    };

    const handleAdd = async (student: CourseBatchStudent) => {
        if (!batch) return;
        if (student.paymentStatus !== "SUCCESS") {
            setConfirmation({
                title: "Add unpaid student?",
                message: `${student.fullName} has not paid online. Add to this batch anyway?`,
                confirmButtonText: "Add student",
                type: "warning",
                onConfirm: () => {
                    setConfirmation(null);
                    void runAssign(batch.id, student);
                },
            });
            return;
        }
        await runAssign(batch.id, student);
    };

    const handleMove = (student: CourseBatchStudent, targetId: string) => {
        if (!targetId) return;
        const target = moveTargets.find((b) => String(b.id) === targetId);
        if (!target) return;
        setConfirmation({
            title: "Move student to another batch?",
            message: `Move ${student.fullName} to ${target.batchName} (${formatBatchDate(target.startDate)})?`,
            confirmButtonText: "Move student",
            type: "warning",
            onConfirm: () => {
                setConfirmation(null);
                void runAssign(target.id, student);
            },
        });
    };

    const handleRemove = (student: CourseBatchStudent) => {
        if (!batch) return;
        setConfirmation({
            title: "Remove student from batch?",
            message: `Remove ${student.fullName} from the ${formatBatchDate(batch.startDate)} batch? Their seat will be freed.`,
            confirmButtonText: "Remove student",
            type: "danger",
            onConfirm: () => {
                setConfirmation(null);
                void (async () => {
                    setWorking(true);
                    try {
                        await removeStudentFromCourseBatch(batch.id, student.enrollmentDbId);
                        toast.success(`${student.fullName} removed`);
                        onChanged();
                        await load();
                    } catch (err) {
                        console.error(err);
                        toast.error(getCourseBatchErrorMessage(err, "Unable to remove student"));
                    } finally {
                        setWorking(false);
                    }
                })();
            },
        });
    };

    return (
        <>
            <Modal open={open} title="Batch Details" onClose={onClose} size="lg">
                {loading && !detail ? (
                    <AnimatedLoadingSkeleton />
                ) : !batch ? (
                    <p className="text-gray-500 dark:text-gray-400">Batch not found.</p>
                ) : (
                    <div className="space-y-5">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 dark:text-white">
                                <p className="text-gray-500 dark:text-gray-400">Course / Batch</p>
                                <p className="font-semibold">{batch.courseName}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">{batch.batchName}</p>
                            </div>
                            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 dark:text-white">
                                <p className="text-gray-500 dark:text-gray-400">Start date</p>
                                <p className="font-semibold">
                                    {formatBatchDate(batch.startDate)} ({dayLabel(batch.batchDay)})
                                </p>
                            </div>
                            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 dark:text-white">
                                <p className="text-gray-500 dark:text-gray-400">Seats</p>
                                <p className="font-semibold">
                                    {batch.bookedStudents} / {batch.maxStudents}
                                </p>
                            </div>
                            <div className="rounded-lg border border-gray-200 dark:border-gray-700 p-3 dark:text-white">
                                <p className="text-gray-500 dark:text-gray-400">Status</p>
                                <p className="font-semibold">{batch.past ? "Completed" : batch.status}</p>
                            </div>
                        </div>

                        <div>
                            <h3 className="font-semibold mb-2 dark:text-white">Students ({students.length})</h3>
                            {students.length === 0 ? (
                                <p className="text-sm text-gray-500 dark:text-gray-400">No students in this batch yet.</p>
                            ) : (
                                <div className="overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-700">
                                    <table className="w-full text-sm text-left dark:text-gray-200">
                                        <thead className="bg-gray-50 dark:bg-gray-800">
                                            <tr>
                                                <th className="px-3 py-2">Enrollment ID</th>
                                                <th className="px-3 py-2">Name</th>
                                                <th className="px-3 py-2">Mobile</th>
                                                <th className="px-3 py-2">Payment</th>
                                                {canEditBatch && <th className="px-3 py-2">Move to</th>}
                                                {canEditBatch && <th className="px-3 py-2">Remove</th>}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {students.map((s) => (
                                                <tr key={s.enrollmentDbId} className="border-t border-gray-200 dark:border-gray-700">
                                                    <td className="px-3 py-2">{s.enrollmentId}</td>
                                                    <td className="px-3 py-2">
                                                        <p>{s.fullName}</p>
                                                        <p className="text-xs text-gray-500 dark:text-gray-400">{s.email}</p>
                                                    </td>
                                                    <td className="px-3 py-2">{s.mobile}</td>
                                                    <td className="px-3 py-2">{paymentBadge(s)}</td>
                                                    {canEditBatch && (
                                                        <td className="px-3 py-2">
                                                            <select
                                                                className={selectClass}
                                                                disabled={working || moveTargets.length === 0}
                                                                value=""
                                                                onChange={(e) => handleMove(s, e.target.value)}
                                                            >
                                                                <option value="">Select batch</option>
                                                                {moveTargets.map((b) => (
                                                                    <option key={b.id} value={b.id}>
                                                                        {b.batchName} · {formatBatchDate(b.startDate)} ({b.availableSeats} left)
                                                                    </option>
                                                                ))}
                                                            </select>
                                                        </td>
                                                    )}
                                                    {canEditBatch && (
                                                        <td className="px-3 py-2">
                                                            <button
                                                                type="button"
                                                                disabled={working}
                                                                onClick={() => handleRemove(s)}
                                                                className="px-3 py-1 rounded-lg border border-red-400 text-red-500 cursor-pointer disabled:opacity-50"
                                                            >
                                                                Remove
                                                            </button>
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        {canEditBatch && (
                            <div className="space-y-3">
                                <h3 className="font-semibold dark:text-white">Add student to this batch</h3>

                                {!canAddHere ? (
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        This batch is full. Increase the seats or remove a student to add someone.
                                    </p>
                                ) : (
                                    <div className="space-y-3">
                                        <input
                                            type="text"
                                            className={inputClass}
                                            id="search-student"
                                            placeholder="Search by name, mobile, email or enrollment ID (min 2 letters)"
                                            value={searchText}
                                            onChange={(e) => setSearchText(e.target.value)}
                                        />

                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                            {searchText.trim().length >= 2
                                                ? searching
                                                    ? "Searching..."
                                                    : `${searchResults.length} student(s) found (only students of this course without a batch are listed)`
                                                : `Paid students waiting for a batch (${paidWaiting.length})`}
                                        </p>

                                        {candidates.length > 0 && (
                                            <div className="rounded-lg border border-gray-200 dark:border-gray-700 divide-y divide-gray-200 dark:divide-gray-700 max-h-60 overflow-y-auto">
                                                {candidates.map((s) => (
                                                    <div
                                                        key={s.enrollmentDbId}
                                                        className="flex items-center justify-between gap-3 px-3 py-2 text-sm dark:text-gray-200"
                                                    >
                                                        <div>
                                                            <p className="font-medium">
                                                                {s.fullName} <span className="text-gray-500">({s.enrollmentId})</span>
                                                            </p>
                                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                                {s.mobile} · {s.email}
                                                            </p>
                                                        </div>
                                                        <div className="flex items-center gap-3">
                                                            {paymentBadge(s)}
                                                            <button
                                                                type="button"
                                                                disabled={working}
                                                                onClick={() => handleAdd(s)}
                                                                className="px-3 py-1 rounded-lg bg-yellow-500 text-gray-900 font-semibold cursor-pointer disabled:opacity-50"
                                                            >
                                                                Add
                                                            </button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                )}
            </Modal>
            {confirmation && (
                <ConfirmationPopup
                    open
                    type={confirmation.type}
                    title={confirmation.title}
                    message={confirmation.message}
                    confirmButtonText={confirmation.confirmButtonText}
                    onClose={() => setConfirmation(null)}
                    onConfirm={confirmation.onConfirm}
                    zIndex={110}
                />
            )}
        </>
    );
}