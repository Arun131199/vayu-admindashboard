import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import Modal from "../Table/Modal";
import {
    generateCourseBatches,
    getCourseBatchErrorMessage,
    type WeekDay,
} from "../../service/courseBatchApi";
import {
    addMonthsMinusOneDay,
    dayLabel,
    parseISODate,
    toISODate,
    todayISO,
} from "../../utils/rpcBatchDate";

type Props = {
    open: boolean;
    courseId: number | null;
    courseName: string;
    onClose: () => void;
    onDone: () => void;
};

// index = JS Date.getDay()
const WEEK_DAYS: WeekDay[] = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
const DISPLAY_ORDER: WeekDay[] = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"];

const inputClass =
    "w-full rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-800 dark:text-white px-3 py-2 outline-none focus:border-yellow-500";
const labelClass = "block text-sm font-medium mb-1 dark:text-gray-200";

export default function GenerateCourseBatchesModal({ open, courseId, courseName, onClose, onDone }: Props) {
    const [startDate, setStartDate] = useState<string>(todayISO());
    const [months, setMonths] = useState<number>(1);
    const [days, setDays] = useState<WeekDay[]>(["MONDAY"]);
    const [maxStudents, setMaxStudents] = useState<number>(10);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) return;
        setStartDate(todayISO());
        setMonths(1);
        setDays(["MONDAY"]);
        setMaxStudents(10);
    }, [open]);

    const endDate = useMemo(() => {
        if (!startDate) return "";
        return toISODate(addMonthsMinusOneDay(parseISODate(startDate), months));
    }, [startDate, months]);

    const totalBatches = useMemo(() => {
        if (!startDate || !endDate) return 0;
        let count = 0;
        const end = parseISODate(endDate);
        for (let d = parseISODate(startDate); d <= end; d.setDate(d.getDate() + 1)) {
            if (days.includes(WEEK_DAYS[d.getDay()])) count += 1;
        }
        return count;
    }, [startDate, endDate, days]);

    const toggleDay = (day: WeekDay) => {
        setDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]));
    };

    const handleSubmit = async () => {
        if (!courseId) {
            toast.error("Select a course first");
            return;
        }
        if (!startDate) {
            toast.error("Select a start date");
            return;
        }
        if (days.length === 0) {
            toast.error("Select at least one batch day");
            return;
        }
        if (!maxStudents || maxStudents < 1) {
            toast.error("Seats per batch must be at least 1");
            return;
        }

        setSaving(true);
        try {
            const result = await generateCourseBatches({ courseId, startDate, endDate, days, maxStudents });
            if (result.created === 0) {
                toast.info("No new batches created. These dates already exist.");
            } else {
                const skippedText = result.skipped > 0 ? ` (${result.skipped} already existed)` : "";
                toast.success(`${result.created} batch(es) created${skippedText}`);
            }
            onDone();
            onClose();
        } catch (err) {
            console.error(err);
            toast.error(getCourseBatchErrorMessage(err, "Unable to generate batches"));
        } finally {
            setSaving(false);
        }
    };

    return (
        <Modal open={open} title="Generate Course Batches" onClose={onClose} size="md">
            <div className="space-y-4">
                <p className="text-sm dark:text-gray-200">
                    Course: <span className="font-semibold">{courseName || "-"}</span>
                </p>

                <div className="grid grid-cols-2 gap-4">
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
                    <div>
                        <label className={labelClass}>Duration</label>
                        <select
                            className={inputClass}
                            value={months}
                            onChange={(e) => setMonths(Number(e.target.value))}
                        >
                            <option value={1}>1 month</option>
                            <option value={2}>2 months</option>
                            <option value={3}>3 months</option>
                            <option value={6}>6 months</option>
                        </select>
                    </div>
                </div>

                <p className="text-sm text-gray-500 dark:text-gray-400">
                    Batches will be created up to <span className="font-semibold">{endDate || "-"}</span>
                </p>

                <div>
                    <label className={labelClass}>Batch days (every week)</label>
                    <div className="flex flex-wrap gap-4">
                        {DISPLAY_ORDER.map((day) => (
                            <label key={day} className="flex items-center gap-2 cursor-pointer dark:text-gray-200">
                                <input
                                    type="checkbox"
                                    id={`day-${day}`}
                                    checked={days.includes(day)}
                                    onChange={() => toggleDay(day)}
                                />
                                {dayLabel(day)}
                            </label>
                        ))}
                    </div>
                </div>

                <div>
                    <label className={labelClass}>Seats per batch</label>
                    <input
                        type="number"
                        id="max-students"
                        min={1}
                        max={100}
                        className={inputClass}
                        value={maxStudents}
                        onChange={(e) => setMaxStudents(Number(e.target.value))}
                    />
                </div>

                <div className="rounded-lg bg-yellow-50 dark:bg-gray-800 border border-yellow-200 dark:border-gray-700 p-3 text-sm dark:text-gray-200">
                    <span className="font-semibold">{totalBatches}</span> batch(es) will be created with{" "}
                    <span className="font-semibold">{maxStudents || 0}</span> seats each. Dates that already have a
                    batch for this course are skipped.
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
                        disabled={saving || totalBatches === 0}
                        className="px-4 py-2 rounded-lg bg-yellow-500 text-gray-900 font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        {saving ? "Generating..." : "Generate"}
                    </button>
                </div>
            </div>
        </Modal>
    );
}