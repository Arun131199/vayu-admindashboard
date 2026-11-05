
import { useState } from "react";
import { X, CalendarDays, Users, Layers3, Loader2 } from "lucide-react";
import { courseAdminApi } from "../../../service/courseAdminApi";

interface GenerateCourseBatchesModalProps {
    courseId: number;
    courseName?: string;
    onClose: () => void;
    onSuccess?: () => void;
}

const WEEK_DAYS = [
    "MONDAY",
    "TUESDAY",
    "WEDNESDAY",
    "THURSDAY",
    "FRIDAY",
    "SATURDAY",
    "SUNDAY",
] as const;

export default function GenerateCourseBatchesModal({
    courseId,
    courseName,
    onClose,
    onSuccess,
}: GenerateCourseBatchesModalProps) {
    const [startDate, setStartDate] = useState("");
    const [endDate, setEndDate] = useState("");
    const [days, setDays] = useState<string[]>(["MONDAY", "THURSDAY"]);
    const [maxStudents, setMaxStudents] = useState(5);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    const toggleDay = (day: string) => {
        setDays((current) =>
            current.includes(day)
                ? current.filter((item) => item !== day)
                : [...current, day]
        );
    };

    const handleGenerate = async () => {
        setError("");
        setSuccess("");

        if (!courseId || !startDate || !endDate) {
            setError("Please fill in all required fields.");
            return;
        }

        if (startDate > endDate) {
            setError("End date must be on or after the start date.");
            return;
        }

        if (days.length === 0) {
            setError("Select at least one batch day.");
            return;
        }

        if (!Number.isInteger(maxStudents) || maxStudents < 1) {
            setError("Maximum students must be at least 1.");
            return;
        }

        try {
            setLoading(true);

            await courseAdminApi.generateBatches({
                courseId,
                startDate,
                endDate,
                days,
                maxStudents,
            });

            setSuccess("Course batches generated successfully.");
            onSuccess?.();
        } catch (err: any) {
            setError(
                err?.response?.data?.message ||
                err?.message ||
                "Failed to generate course batches."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
            onMouseDown={(event) => {
                if (event.target === event.currentTarget && !loading) onClose();
            }}
        >
            <div className="w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
                {/* Header */}
                <div className="flex items-start justify-between border-b border-gray-100 px-6 py-5">
                    <div className="flex items-center gap-3">
                        <div className="rounded-xl bg-indigo-50 p-3 text-indigo-600">
                            <Layers3 size={23} />
                        </div>
                        <div>
                            <h2 className="text-xl font-bold text-gray-900">
                                Generate Course Batches
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                                Create batches automatically for your course.
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                        aria-label="Close modal"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Form */}
                <div className="space-y-6 px-6 py-6">
                    {error && (
                        <div role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">
                            {error}
                        </div>
                    )}

                    {success && (
                        <div role="status" className="rounded-lg bg-green-50 px-4 py-3 text-sm text-green-700">
                            {success}
                        </div>
                    )}

                    {/* Course */}
                    <div>
                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                            Course ID
                        </label>
                        <div className="flex items-center justify-between rounded-xl border border-gray-200 bg-gray-50 px-4 py-3">
                            <div>
                                <p className="font-semibold text-gray-900">
                                    {courseName || "Selected Course"}
                                </p>
                                <p className="mt-1 text-xs text-gray-500">
                                    Course ID: {courseId}
                                </p>
                            </div>
                            <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
                                Selected
                            </span>
                        </div>
                    </div>

                    {/* Date range */}
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                                <CalendarDays size={16} />
                                Start Date *
                            </label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                required
                            />
                        </div>

                        <div>
                            <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                                <CalendarDays size={16} />
                                End Date *
                            </label>
                            <input
                                type="date"
                                value={endDate}
                                min={startDate || undefined}
                                onChange={(e) => setEndDate(e.target.value)}
                                className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                                required
                            />
                        </div>
                    </div>

                    {/* Batch days */}
                    <div>
                        <label className="mb-2 block text-sm font-semibold text-gray-700">
                            Batch Days *
                        </label>
                        <p className="mb-3 text-xs text-gray-500">
                            Select the weekdays on which batches should be created.
                        </p>

                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                            {WEEK_DAYS.map((day) => {
                                const selected = days.includes(day);

                                return (
                                    <button
                                        key={day}
                                        type="button"
                                        onClick={() => toggleDay(day)}
                                        aria-pressed={selected}
                                        className={`rounded-xl border px-3 py-3 text-sm font-medium transition ${selected
                                                ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                                                : "border-gray-200 text-gray-600 hover:border-indigo-300"
                                            }`}
                                    >
                                        {selected && <span className="mr-1">✓</span>}
                                        {day.charAt(0) + day.slice(1).toLowerCase()}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Capacity */}
                    <div>
                        <label className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-700">
                            <Users size={16} />
                            Maximum Students per Batch *
                        </label>
                        <input
                            type="number"
                            min={1}
                            step={1}
                            value={maxStudents}
                            onChange={(e) => setMaxStudents(Number(e.target.value))}
                            className="w-full rounded-xl border border-gray-200 px-4 py-3 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                        <p className="mt-2 text-xs text-gray-500">
                            Each generated batch will use this student capacity.
                        </p>
                    </div>
                </div>

                {/* Footer */}
                <div className="flex flex-col-reverse gap-3 border-t border-gray-100 bg-gray-50 px-6 py-4 sm:flex-row sm:justify-end">
                    <button
                        type="button"
                        onClick={onClose}
                        disabled={loading}
                        className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700 hover:bg-white disabled:opacity-50"
                    >
                        Cancel
                    </button>

                    <button
                        type="button"
                        onClick={handleGenerate}
                        disabled={loading}
                        className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading ? (
                            <>
                                <Loader2 size={17} className="animate-spin" />
                                Generating...
                            </>
                        ) : (
                            "Generate Batches"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
