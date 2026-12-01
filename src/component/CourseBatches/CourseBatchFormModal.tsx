import { useEffect, useState } from "react";
import { toast } from "sonner";
import Modal from "../Table/Modal";
import {
    createCourseBatch,
    getCourseBatchErrorMessage,
    updateCourseBatchSeats,
    type CourseBatch,
} from "../../service/courseBatchApi";
import { dayLabel, formatBatchDate, todayISO } from "../../utils/rpcBatchDate";

type Props = {
    open: boolean;
    courseId: number | null;
    courseName: string;
    // null => create a new batch, otherwise edit the seats of this batch
    batch: CourseBatch | null;
    onClose: () => void;
    onDone: () => void;
};

const inputClass =
    "w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 dark:text-white px-3 py-2 outline-none focus:border-yellow-500";
const labelClass = "block text-sm font-medium mb-1 dark:text-gray-200";

export default function CourseBatchFormModal({ open, courseId, courseName, batch, onClose, onDone }: Props) {
    const isEdit = batch !== null;
    const [startDate, setStartDate] = useState<string>(todayISO());
    const [maxStudents, setMaxStudents] = useState<number>(10);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) return;
        if (batch) {
            setMaxStudents(batch.maxStudents);
        } else {
            setStartDate(todayISO());
            setMaxStudents(10);
        }
    }, [open, batch]);

    const handleSubmit = async () => {
        if (!maxStudents || maxStudents < 1) {
            toast.error("Seats per batch must be at least 1");
            return;
        }

        if (!isEdit) {
            if (!courseId) {
                toast.error("Select a course first");
                return;
            }
            if (!startDate) {
                toast.error("Select a start date");
                return;
            }
        }

        setSaving(true);
        try {
            if (isEdit && batch) {
                await updateCourseBatchSeats(batch.id, maxStudents);
                toast.success("Seats updated");
            } else if (courseId) {
                await createCourseBatch(courseId, startDate, maxStudents);
                toast.success("Batch created");
            }
            onDone();
            onClose();
        } catch (err) {
            console.error(err);
            toast.error(getCourseBatchErrorMessage(err, "Unable to save batch"));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal open={open} title={isEdit ? "Edit Seats" : "Add Batch"} onClose={onClose} size="sm">
            <div className="space-y-4">
                <p className="text-sm dark:text-gray-200">
                    Course: <span className="font-semibold">{isEdit && batch ? batch.courseName : courseName || "-"}</span>
                </p>

                {isEdit && batch ? (
                    <div className="text-sm dark:text-gray-200">
                        <p>
                            <span className="font-semibold">{batch.batchName}</span> ·{" "}
                            {formatBatchDate(batch.startDate)} ({dayLabel(batch.batchDay)})
                        </p>
                        <p className="text-gray-500 dark:text-gray-400">
                            {batch.bookedStudents} student(s) already booked, so seats cannot go below{" "}
                            {batch.bookedStudents}.
                        </p>
                    </div>
                ) : (
                    <div>
                        <label className={labelClass}>Start date</label>
                        <input
                            type="date"
                            id="start-date"
                            className={inputClass}
                            value={startDate}
                            min={todayISO()}
                            onChange={(e) => setStartDate(e.target.value)}
                        />
                    </div>
                )}

                <div>
                    <label className={labelClass}>Seats</label>
                    <input
                        type="number"
                        id="max-students"
                        className={inputClass}
                        min={isEdit && batch ? Math.max(1, batch.bookedStudents) : 1}
                        max={100}
                        value={maxStudents}
                        onChange={(e) => setMaxStudents(Number(e.target.value))}
                    />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={saving}
                        className="px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 dark:text-white cursor-pointer"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSubmit}
                        disabled={saving}
                        className="px-4 py-2 rounded-lg bg-yellow-500 text-gray-900 font-semibold cursor-pointer disabled:opacity-50"
                    >
                        {saving ? "Saving..." : isEdit ? "Update" : "Create"}
                    </button>
                </div>
            </div>
        </Modal>
    );
}