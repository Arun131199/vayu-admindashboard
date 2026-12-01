import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import Table from "../../../../component/Table/Table";
import type { ColumnDef } from "../../../../component/Table/tableTypes";
import {
    formatDuration,
    getErrorMessage,
    listExams,
    listParticipants,
    type ExamResponse,
    type Participant,
} from "../../../../utils/examApi";
import AttemptReviewModal from "./AttemptReviewModal";

export type Users = Participant;

export default function Users() {
    const [exams, setExams] = useState<ExamResponse[]>([]);
    const [selectedExamId, setSelectedExamId] = useState<number | null>(null);
    const [users, setUsers] = useState<Users[]>([]);
    const [reviewAttemptId, setReviewAttemptId] = useState<number | null>(null);

    const handleCloseReview = useCallback(() => setReviewAttemptId(null), []);

    const liveColumns = useMemo<ColumnDef<Users>[]>(
        () => [
            { key: "user_id", header: "User Id", accessor: "userId", sortable: true },
            { key: "user_name", header: "User Name", accessor: "userName", sortable: true },
            {
                key: "mobile",
                header: "Mobile",
                accessor: "mobile",
                sortable: true,
                cell: (row) => <span className="whitespace-nowrap">{row.mobile ?? "-"}</span>,
            },
            {
                key: "email",
                header: "Email",
                accessor: "email",
                sortable: true,
                cell: (row) => <span>{row.email ?? "-"}</span>,
            },
            { key: "payment_id", header: "Payment Id", accessor: "paymentId", sortable: true },
            {
                key: "profile",
                header: "Profile",
                accessor: "profile",
                cell: (row) => (
                    <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-gray-300 bg-gray-100">
                        {row.profile ? (
                            <img
                                src={row.profile}
                                alt={row.userName}
                                className="h-full w-full rounded-full object-cover"
                                loading="lazy"
                            />
                        ) : (
                            <div className="flex h-full w-full items-center justify-center text-sm font-semibold text-gray-500">
                                {row.userName.charAt(0).toUpperCase()}
                            </div>
                        )}
                    </div>
                ),
            },
            {
                key: "payment_status",
                header: "Payment Status",
                accessor: "payment_status",
                sortable: true,
                cell: (row) => (
                    <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${row.payment_status === "PENDING"
                                ? "bg-yellow-100 text-yellow-700"
                                : row.payment_status === "SUCCESS"
                                    ? "bg-green-100 text-green-700"
                                    : "bg-red-100 text-red-700"
                            }`}
                    >
                        {row.payment_status}
                    </span>
                ),
            },
            {
                key: "attempt",
                header: "Exam",
                accessor: "attemptStatus",
                sortable: true,
                cell: (row) => (
                    <span
                        className={`inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${row.attemptStatus === "SUBMITTED"
                                ? "bg-green-100 text-green-700"
                                : row.attemptStatus === "IN_PROGRESS"
                                    ? "bg-blue-100 text-blue-700"
                                    : row.attemptStatus === "EXPIRED"
                                        ? "bg-red-100 text-red-700"
                                        : "bg-gray-100 text-gray-700"
                            }`}
                    >
                        {row.attemptStatus.replace("_", " ")}
                    </span>
                ),
            },
            {
                key: "score",
                header: "Score",
                accessor: "score",
                sortable: true,
                cell: (row) =>
                    row.score === null || row.totalQuestions === null ? (
                        <span className="text-gray-400">-</span>
                    ) : (
                        <span className="whitespace-nowrap font-semibold">
                            {row.score}/{row.totalQuestions} ({row.percentage}%)
                        </span>
                    ),
            },
            {
                key: "time_taken",
                header: "Time Taken",
                accessor: "timeTakenSeconds",
                sortable: true,
                cell: (row) =>
                    row.attemptStatus === "EXPIRED" ? (
                        <span className="text-red-600">Timed out</span>
                    ) : (
                        <span className="whitespace-nowrap">{formatDuration(row.timeTakenSeconds)}</span>
                    ),
            },
            {
                key: "coupon",
                header: "Coupon",
                accessor: "couponCode",
                cell: (row) =>
                    row.couponCode ? (
                        <span className="font-mono text-xs font-semibold">{row.couponCode}</span>
                    ) : (
                        <span className="text-gray-400">-</span>
                    ),
            },
            {
                key: "review",
                header: "Review",
                accessor: "attemptId",
                cell: (row) =>
                    row.attemptId !== null && row.attemptStatus !== "NOT_STARTED" ? (
                        <button
                            type="button"
                            className="rounded-md bg-amber-500 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-600"
                            onClick={() => setReviewAttemptId(row.attemptId)}
                        >
                            Review
                        </button>
                    ) : (
                        <span className="text-gray-400">-</span>
                    ),
            },
        ],
        []
    );

    useEffect(() => {
        const loadExams = async () => {
            try {
                const page = await listExams();
                const examList = page?.content ?? [];
                setExams(examList);
                if (examList.length > 0) setSelectedExamId(examList[0].id);
            } catch (error) {
                console.error(error);
                toast.error(getErrorMessage(error));
            }
        };
        loadExams();
    }, []);

    const getUsers = useCallback(async () => {
        if (!selectedExamId) {
            setUsers([]);
            return;
        }
        try {
            const page = await listParticipants(selectedExamId);
            setUsers(page?.content ?? []);
        } catch (error) {
            console.error(error);
            toast.error(getErrorMessage(error));
        }
    }, [selectedExamId]);

    useEffect(() => {
        getUsers();
    }, [getUsers]);

    return (
        <main className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h1 className="text-xl font-semibold ">Users</h1>
                <select
                    value={selectedExamId ?? ""}
                    onChange={(e) => setSelectedExamId(e.target.value ? Number(e.target.value) : null)}
                    className="rounded-md border border-gray-300 px-3 py-2"
                >
                    <option value="">Select Exam</option>
                    {exams.map((exam) => (
                        <option key={exam.id} value={exam.id}>
                            {exam.title}
                        </option>
                    ))}
                </select>
            </div>
            <div>
                <Table<Users>
                    data={users}
                    columns={liveColumns}
                    rowKey={(row) => String(row.id)}
                    onRefresh={getUsers}
                />
            </div>

            <AttemptReviewModal attemptId={reviewAttemptId} onClose={handleCloseReview} />
        </main>
    );
}