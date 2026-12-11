import { useCallback, useEffect, useMemo, useState } from "react";
import axios from "axios";
import { Link } from "react-router-dom";
import { RefreshCw, CalendarRange } from "lucide-react";
import Table from "../component/Table/Table";
import type { ColumnDef } from "../component/Table/tableTypes";
import { defaultTableActionFeatures, type TableActionFeatures } from "../utils/tableDataProps";
import { courseAdminApi } from "../service/courseAdminApi";
import { formatBatchDate } from "../utils/rpcBatchDate";

type Tab = "Enrollments" | "Batches" | "Payments";

const statusBadgeStyle: Record<string, string> = {
    ENROLLED: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    COMPLETED: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    SUCCESS: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    PAID: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    PAYMENT_APPROVED: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400",
    AVAILABLE: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400",
    PENDING: "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-400",
    PAYMENT_PENDING: "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-400",
    UNDER_REVIEW: "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-400",
    REJECTED: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400",
    DROPPED: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400",
    FAILED: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400",
    FULL: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400",
};

const getPhone = (row: any): string =>
    row?.mobile ?? row?.mobileNumber ?? row?.phone ?? "";

const renderBadge = (val?: string | null) => {
    if (!val) return <span className="text-gray-400">—</span>;
    const key = val.toUpperCase();
    const cls =
        statusBadgeStyle[key] ??
        "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
    return (
        <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>
            {val}
        </span>
    );
};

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

    const enrollmentColumns = useMemo<ColumnDef<any>[]>(
        () => [
            {
                key: "enrollmentId",
                header: "Enrollment ID",
                sortable: true,
                accessor: (r) => r.enrollmentId ?? "—",
                widthClassName: "w-36",
            },
            {
                key: "student",
                header: "Student & Email",
                sortable: true,
                accessor: (r) => r.fullName ?? "—",
                widthClassName: "min-w-[220px]",
                cell: (r) => (
                    <div className="flex flex-col">
                        <span className="font-semibold text-gray-900 dark:text-white">
                            {r.fullName ?? "—"}
                        </span>
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                            {r.email ?? "—"}
                        </span>
                    </div>
                ),
            },
            {
                key: "phone",
                header: "Phone",
                sortable: true,
                accessor: (r) => getPhone(r) || "—",
                widthClassName: "w-36",
                cell: (r) => (
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                        {getPhone(r) || "—"}
                    </span>
                ),
            },
            {
                key: "course",
                header: "Course",
                sortable: true,
                accessor: (r) => r.course?.courseName ?? r.courseName ?? "—",
                widthClassName: "min-w-[180px]",
            },
            {
                key: "batch",
                header: "Batch",
                sortable: true,
                accessor: (r) =>
                    r.batchStartDate ? formatBatchDate(r.batchStartDate) : "Not selected",
                widthClassName: "min-w-[150px]",
                cell: (r) =>
                    r.batchStartDate ? (
                        <div className="flex flex-col">
                            <span className="font-medium text-gray-900 dark:text-gray-100">
                                {formatBatchDate(r.batchStartDate)}
                            </span>
                            {r.slotOnHold && (
                                <span className="text-xs font-medium text-amber-600">
                                    On hold
                                </span>
                            )}
                        </div>
                    ) : (
                        <span className="text-xs text-gray-400">Not selected</span>
                    ),
            },
            {
                key: "status",
                header: "Status",
                sortable: true,
                accessor: (r) => r.status ?? "—",
                widthClassName: "w-36",
                cell: (r) => renderBadge(r.status),
            },
            {
                key: "paymentStatus",
                header: "Payment",
                sortable: true,
                accessor: (r) => r.paymentStatus ?? "—",
                widthClassName: "w-32",
                cell: (r) => renderBadge(r.paymentStatus),
            },
        ],
        []
    );

    const batchColumns = useMemo<ColumnDef<any>[]>(
        () => [
            {
                key: "id",
                header: "Batch ID",
                sortable: true,
                accessor: (r) => (r.id != null ? `#${r.id}` : "—"),
                widthClassName: "w-28",
            },
            {
                key: "course",
                header: "Course",
                sortable: true,
                accessor: (r) => r.course?.courseName ?? r.courseName ?? "—",
                widthClassName: "min-w-[180px]",
            },
            {
                key: "batchName",
                header: "Batch",
                sortable: true,
                accessor: (r) => r.batchName ?? "—",
                widthClassName: "w-32",
                cell: (r) => (
                    <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300">
                        {r.batchName ?? "—"}
                    </span>
                ),
            },
            {
                key: "startDate",
                header: "Start Date",
                sortable: true,
                accessor: (r) => (r.startDate ? formatBatchDate(r.startDate) : "—"),
                widthClassName: "w-36",
            },
            {
                key: "maxStudents",
                header: "Capacity",
                sortable: true,
                accessor: (r) => r.maxStudents ?? "—",
                widthClassName: "w-28",
            },
            {
                key: "bookedStudents",
                header: "Booked",
                sortable: true,
                accessor: (r) => r.bookedStudents ?? 0,
                widthClassName: "w-28",
            },
            {
                key: "available",
                header: "Available",
                sortable: true,
                accessor: (r) =>
                    r.availableSeats ??
                    Math.max(0, (r.maxStudents ?? 0) - (r.bookedStudents ?? 0)),
                widthClassName: "w-28",
                cell: (r) => {
                    const avail =
                        r.availableSeats ??
                        Math.max(0, (r.maxStudents ?? 0) - (r.bookedStudents ?? 0));
                    return (
                        <span
                            className={`font-semibold ${avail === 0
                                ? "text-red-600 dark:text-red-400"
                                : "text-green-600 dark:text-green-400"
                                }`}
                        >
                            {avail}
                        </span>
                    );
                },
            },
        ],
        []
    );

    const paymentColumns = useMemo<ColumnDef<any>[]>(
        () => [
            {
                key: "enrollmentId",
                header: "Enrollment ID",
                sortable: true,
                accessor: (r) => r.enrollmentId ?? "—",
                widthClassName: "w-36",
            },
            {
                key: "student",
                header: "Student",
                sortable: true,
                accessor: (r) => r.fullName ?? "—",
                widthClassName: "min-w-[200px]",
                cell: (r) => (
                    <div className="flex flex-col">
                        <span className="font-semibold text-gray-900 dark:text-white">
                            {r.fullName ?? "—"}
                        </span>
                        {r.email && (
                            <span className="text-xs text-gray-500 dark:text-gray-400">
                                {r.email}
                            </span>
                        )}
                    </div>
                ),
            },
            {
                key: "phone",
                header: "Phone",
                sortable: true,
                accessor: (r) => getPhone(r) || "—",
                widthClassName: "w-36",
                cell: (r) => (
                    <span className="font-medium text-gray-800 dark:text-gray-200">
                        {getPhone(r) || "—"}
                    </span>
                ),
            },
            {
                key: "amount",
                header: "Amount",
                sortable: true,
                accessor: (r) =>
                    r.amount == null
                        ? "—"
                        : `₹${Number(r.amount).toLocaleString("en-IN")}`,
                widthClassName: "w-32",
                cell: (r) =>
                    r.amount == null ? (
                        "—"
                    ) : (
                        <span className="font-bold text-gray-900 dark:text-white">
                            ₹{Number(r.amount).toLocaleString("en-IN")}
                        </span>
                    ),
            },
            {
                key: "razorpayOrderId",
                header: "Order ID",
                sortable: true,
                accessor: (r) => r.razorpayOrderId || "—",
                widthClassName: "w-44",
            },
            {
                key: "paymentId",
                header: "Payment ID",
                sortable: true,
                accessor: (r) => r.paymentId || "—",
                widthClassName: "w-44",
            },
            {
                key: "paymentStatus",
                header: "Payment Status",
                sortable: true,
                accessor: (r) => r.paymentStatus ?? "—",
                widthClassName: "w-36",
                cell: (r) => renderBadge(r.paymentStatus),
            },
        ],
        []
    );

    const activeColumns =
        tab === "Enrollments"
            ? enrollmentColumns
            : tab === "Batches"
                ? batchColumns
                : paymentColumns;

    const tableFeatures: TableActionFeatures = {
        ...defaultTableActionFeatures,
        showDateFilter: false,
        showEdit: false,
        showDelete: false,
        showArchive: false,
        showExport: false,
        showImport: false,
    };

    return (
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4 dark:border-gray-800">
                <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                        Course Management
                    </h2>
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400">
                        Manage course enrollments, batches and payments.
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <Link
                        to="/admin-dashboard/course_batches"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-yellow-500 bg-yellow-50 px-3.5 py-2 text-xs font-semibold text-yellow-700 transition-colors hover:bg-yellow-100 dark:bg-yellow-500/10 dark:text-yellow-400 dark:hover:bg-yellow-500/20"
                    >
                        <CalendarRange size={15} />
                        <span>Manage Batches</span>
                    </Link>
                    <button
                        type="button"
                        onClick={() => void loadData()}
                        disabled={loading}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700 cursor-pointer"
                    >
                        <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                        <span>{loading ? "Loading..." : "Refresh"}</span>
                    </button>
                </div>
            </div>

            <div className="flex flex-wrap gap-2 border-b border-gray-200 dark:border-gray-800">
                {(["Enrollments", "Batches", "Payments"] as Tab[]).map((item) => {
                    const active = tab === item;
                    return (
                        <button
                            key={item}
                            type="button"
                            onClick={() => setTab(item)}
                            className={`border-b-2 px-4 py-2.5 text-sm transition-colors cursor-pointer ${active
                                ? "border-yellow-500 font-semibold text-yellow-600 dark:text-yellow-400"
                                : "border-transparent font-medium text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200"
                                }`}
                        >
                            {item}
                        </button>
                    );
                })}
            </div>

            {error && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-300">
                    {error}
                </div>
            )}

            <Table<any>
                data={rows}
                columns={activeColumns}
                rowKey={(row: any) =>
                    String(
                        row.id ??
                            row.enrollmentId ??
                            row.razorpayOrderId ??
                            row.paymentId ??
                            JSON.stringify(row)
                    )
                }
                mode="client"
                loading={loading}
                tableActionFeatures={tableFeatures}
                showRowActions={false}
                onRefresh={() => void loadData()}
            />
        </section>
    );
}