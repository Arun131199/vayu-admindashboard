import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { courseAdminApi } from "../service/courseAdminApi";
import { formatBatchDate } from "../utils/rpcBatchDate";

type Tab = "Enrollments" | "Batches" | "Payments";

export default function CourseEnrollmentManagement() {
    const [tab, setTab] = useState<Tab>("Enrollments");
    const [rows, setRows] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");


    const loadData = useCallback(async () => {
        setLoading(true);
        setError("");

        try {
            let result: any[];

            if (tab === "Enrollments") {
                result = await courseAdminApi.getEnrollments();
            } else if (tab === "Batches") {
                result = await courseAdminApi.getBatches();
            } else {
                result = await courseAdminApi.getPayments();
            }

            setRows(Array.isArray(result) ? result : []);
        } catch (err: unknown) {
            const message = axios.isAxiosError(err)
                ? err.response?.data?.message || err.message
                : err instanceof Error
                    ? err.message
                    : "Unable to load data";

            setError(message);
            setRows([]);
        } finally {
            setLoading(false);
        }
    }, [tab]);

    useEffect(() => {
        void loadData();
    }, [loadData]);


    const columns: Record<Tab, { label: string; value: (row: any) => any }[]> = {
        Enrollments: [
            { label: "Enrollment ID", value: (r) => r.enrollmentId },
            { label: "Student", value: (r) => r.fullName },
            { label: "Email", value: (r) => r.email },
            {
                label: "Course",
                value: (r) => r.course?.courseName ?? r.courseName,
            },
            {
                label: "Batch",
                value: (r) =>
                    r.batchStartDate
                        ? `${formatBatchDate(r.batchStartDate)}${r.slotOnHold ? " (on hold)" : ""}`
                        : "Not selected",
            },
            { label: "Status", value: (r) => r.status },
            { label: "Payment", value: (r) => r.paymentStatus },
        ],

        Batches: [
            { label: "Batch ID", value: (r) => r.id },
            {
                label: "Course",
                value: (r) => r.course?.courseName ?? r.courseName,
            },
            { label: "Batch", value: (r) => r.batchName },
            { label: "Start date", value: (r) => (r.startDate ? formatBatchDate(r.startDate) : null) },
            { label: "Capacity", value: (r) => r.maxStudents },
            { label: "Booked", value: (r) => r.bookedStudents },
            {
                label: "Available",
                value: (r) =>
                    r.availableSeats ??
                    Math.max(0, (r.maxStudents ?? 0) - (r.bookedStudents ?? 0)),
            },
        ],

        Payments: [
            { label: "Enrollment ID", value: (r) => r.enrollmentId },
            { label: "Student", value: (r) => r.fullName },
            {
                label: "Amount",
                value: (r) =>
                    r.amount == null
                        ? "—"
                        : `₹${Number(r.amount).toLocaleString("en-IN")}`,
            },
            { label: "Order ID", value: (r) => r.razorpayOrderId },
            { label: "Payment ID", value: (r) => r.paymentId },
            { label: "Payment Status", value: (r) => r.paymentStatus },
        ],
    };



    useEffect(() => {
        void loadData();
    }, [loadData]);


    return (
        <section className="space-y-5 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold">Course Management</h1>
                    <p className="text-sm text-gray-500">
                        Manage course enrollments, batches and payments.
                    </p>
                </div>

                <div className="flex items-center gap-3">
                    <Link
                        to="/admin-dashboard/course_batches"
                        className="rounded-lg border border-yellow-500 px-4 py-2 text-yellow-600"
                    >
                        Manage batches
                    </Link>
                    <button
                        onClick={() => void loadData()}
                        disabled={loading}
                        className="rounded-lg border px-4 py-2 disabled:opacity-50"
                    >
                        {loading ? "Loading..." : "Refresh"}
                    </button>
                </div>
            </div>

            <div className="flex flex-wrap gap-2 border-b">
                {(["Enrollments", "Batches", "Payments"] as Tab[]).map((item) => (
                    <button
                        key={item}
                        onClick={() => setTab(item)}
                        className={`border-b-2 px-4 py-3 ${tab === item
                            ? "border-indigo-600 font-semibold text-indigo-600"
                            : "border-transparent text-gray-500"
                            }`}
                    >
                        {item}
                    </button>
                ))}
            </div>

            {error && (
                <div className="rounded-lg bg-red-50 p-3 text-red-700">
                    {error}
                </div>
            )}

            {loading ? (
                <p className="py-8 text-center">Loading...</p>
            ) : (
                <div className="overflow-x-auto rounded-lg border">
                    <table className="w-full min-w-187.5 text-left text-sm">
                        <thead className="bg-gray-50">
                            <tr>
                                {columns[tab].map((column) => (
                                    <th key={column.label} className="px-4 py-3">
                                        {column.label}
                                    </th>
                                ))}
                            </tr>
                        </thead>

                        <tbody className="divide-y">
                            {rows.length === 0 ? (
                                <tr>
                                    <td
                                        colSpan={columns[tab].length}
                                        className="px-4 py-8 text-center text-gray-500"
                                    >
                                        No {tab.toLowerCase()} found.
                                    </td>
                                </tr>
                            ) : (
                                rows.map((row, index) => (
                                    <tr
                                        key={
                                            row.id ??
                                            row.enrollmentId ??
                                            row.razorpayOrderId ??
                                            index
                                        }
                                    >
                                        {columns[tab].map((column) => (
                                            <td key={column.label} className="px-4 py-3">
                                                {column.value(row) ?? "—"}
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}