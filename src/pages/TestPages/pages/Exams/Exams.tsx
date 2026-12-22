import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import AllInputFields from "../../../../component/AllInputFields/AllInputFields";
import Button from "../../../../component/Buttons/Button";
import { useAuth } from "../../../../context/AuthContext";
import Table from "../../../../component/Table/Table";
import type { ColumnDef } from "../../../../component/Table/tableTypes";
import type { ExamInterface } from "../../../../utils/examsInterface";
import {
    archiveExam,
    changeExamStatus,
    createExam,
    getErrorMessage,
    listArchivedExams,
    listExams,
    restoreExam,
    type ExamResponse,
    type ExamStatus,
} from "../../../../utils/examApi";
import { hasPermission } from "../../../../utils/permissions";
import { defaultTableActionFeatures } from "../../../../utils/tableDataProps";
import { confirmDialog } from "../../../../component/Popup/confirmDialog";

const DEFAULT_PRICE = 100;

const emptyExam: ExamInterface = {
    title: "",
    category: "",
    question_count: 0,
    duration: 0,
};

export default function Exams() {
    const { permissions } = useAuth();
    const canWrite = hasPermission(permissions, "MOBILE_TEST", "WRITE");
    const canUpdate = hasPermission(permissions, "MOBILE_TEST", "UPDATE");
    const [exams, setExams] = useState<ExamInterface>(emptyExam);
    const [price, setPrice] = useState<number>(DEFAULT_PRICE);
    // a job test is taken by job applicants as step 2: free and not offered as the paid test
    const [jobTest, setJobTest] = useState<boolean>(false);
    const [examList, setExamList] = useState<ExamResponse[]>([]);
    const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

    const [viewMode, setViewMode] = useState<"live" | "archived">("live");

    const loadExams = useCallback(async () => {
        try {
            const page = viewMode === "live" ? await listExams() : await listArchivedExams();
            setExamList(page?.content ?? []);
        } catch (error) {
            console.error(error);
            toast.error(getErrorMessage(error));
        }
    }, [viewMode]);

    const handleArchiveSelected = useCallback(async (rows: ExamResponse[]) => {
        const results = await Promise.allSettled(rows.map((row) => archiveExam(row.id)));
        const failed = results.filter((r) => r.status === "rejected").length;
        await loadExams();
        if (failed > 0) throw new Error(`${failed} of ${rows.length} exam(s) could not be archived. Please try again`);
    }, [loadExams]);

    const handleRestore = useCallback(async (row: ExamResponse) => {
        if (!(await confirmDialog({ title: "Restore?", message: `Restore "${row.title}"? It stays closed until you make it live again.`, type: "info", confirmText: "Restore" }))) return;
        try {
            await restoreExam(row.id);
            toast.success("Exam restored");
            await loadExams();
        } catch (error) {
            toast.error(getErrorMessage(error));
        }
    }, [loadExams]);

    useEffect(() => {
        loadExams();
    }, [loadExams]);

    const handleStatusChange = useCallback(
        async (id: number, status: ExamStatus) => {
            try {
                await changeExamStatus(id, status);
                toast.success(`Exam status changed to ${status} `);
                await loadExams();
            } catch (error) {
                console.error(error);
                toast.error(getErrorMessage(error));
            }
        },
        [loadExams]
    );

    const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await createExam({
                title: exams.title,
                category: exams.category,
                questionCount: exams.question_count,
                durationMinutes: exams.duration,
                price: jobTest ? 0 : price,
                isDefaultForNewUsers: !jobTest,
                jobTest,
            });
            toast.success(jobTest ? "Job test created. Add its questions, then link it to a job" : "Exam Created Successfully");
            setExams(emptyExam);
            setPrice(DEFAULT_PRICE);
            setJobTest(false);
            await loadExams();
        } catch (error) {
            console.error(error);
            toast.error(getErrorMessage(error));
        } finally {
            setIsSubmitting(false);
        }
    };

    const columns = useMemo<ColumnDef<ExamResponse>[]>(
        () => [
            {
                key: "title",
                header: "Title",
                accessor: "title",
                sortable: true,
                cell: (row) => (
                    <span className="inline-flex items-center gap-2">
                        {row.title}
                        {row.jobTest && (
                            <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">Job test</span>
                        )}
                    </span>
                ),
            },
            { key: "category", header: "Category", accessor: "category", sortable: true },
            {
                key: "questions",
                header: "Questions",
                accessor: "uploadedQuestions",
                cell: (row) => (
                    <span className={row.uploadedQuestions < row.questionCount ? "text-red-600 font-semibold" : ""}>
                        {row.uploadedQuestions} / {row.questionCount}
                    </span>
                ),
            },
            { key: "duration", header: "Duration (min)", accessor: "durationMinutes", sortable: true },
            { key: "price", header: "Price (₹)", accessor: "price", sortable: true },
            {
                key: "status",
                header: "Status",
                accessor: "status",
                sortable: true,
                cell: (row) => (
                    <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${row.status === "LIVE"
                            ? "bg-green-100 text-green-700"
                            : row.status === "CLOSED"
                                ? "bg-red-100 text-red-700"
                                : "bg-gray-100 text-gray-700"
                            }`}
                    >
                        {row.status}
                    </span>
                ),
            },
            {
                key: "actions",
                header: "Actions",
                accessor: "id",
                cell: (row) => viewMode === "archived" ? (
                    canUpdate ? (
                        <button
                            type="button"
                            className="rounded-md bg-green-600 px-3 py-1 text-xs font-semibold text-white hover:bg-green-700"
                            onClick={() => handleRestore(row)}
                        >
                            Restore
                        </button>
                    ) : null
                ) : (
                    <div className="flex gap-2">
                        {canUpdate && row.status !== "LIVE" && (
                            <button
                                type="button"
                                className="rounded-md bg-green-600 px-3 py-1 text-xs font-semibold text-white hover:bg-green-700"
                                onClick={() => handleStatusChange(row.id, "LIVE")}
                            >
                                Go Live
                            </button>
                        )}
                        {canUpdate && row.status === "LIVE" && (
                            <button
                                type="button"
                                className="rounded-md bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
                                onClick={() => handleStatusChange(row.id, "CLOSED")}
                            >
                                Close
                            </button>
                        )}
                    </div>
                ),
            },
        ],
        [canUpdate, handleStatusChange, handleRestore, viewMode]
    );

    return (
        <main className="flex flex-col gap-4">
            {canWrite && <section className="bg-gray-100 p-4 rounded-md shadow-xl border border-gray-200 flex flex-col gap-5">
                <h1 className="text-lg font-semibold">Create Exam</h1>
                <form onSubmit={handleSubmit} className="flex flex-col items-start gap-4">
                    <AllInputFields
                        name="title"
                        label="Title"
                        type="text"
                        onChange={(e) => setExams((prev) => ({ ...prev, title: e.target.value }))}
                        required
                        placeholder="Enter title of the exam"
                        value={exams.title}
                    />
                    <AllInputFields
                        name="category"
                        label="Category"
                        type="text"
                        onChange={(e) => setExams((prev) => ({ ...prev, category: e.target.value }))}
                        required
                        placeholder="Enter category of the Exam"
                        value={exams.category}
                    />
                    <AllInputFields
                        label="Question Count"
                        name="question_count"
                        onChange={(e) => setExams((prev) => ({ ...prev, question_count: Number(e.target.value) }))}
                        value={exams.question_count}
                        placeholder="Enter the question count"
                        required
                        type="number"
                    />
                    <AllInputFields
                        label="Duration"
                        name="duration"
                        onChange={(e) => setExams((prev) => ({ ...prev, duration: Number(e.target.value) }))}
                        placeholder="Enter the Exam duration ( mins )"
                        type="number"
                        required
                        value={exams.duration}
                    />
                    <label className="flex cursor-pointer items-start gap-3 rounded-md border border-gray-300 bg-white px-3 py-2">
                        <input
                            type="checkbox"
                            className="mt-1 h-4 w-4 accent-yellow-500"
                            checked={jobTest}
                            onChange={(e) => setJobTest(e.target.checked)}
                        />
                        <span>
                            <span className="block text-sm font-semibold">Job test</span>
                            <span className="block text-xs text-gray-500">
                                For job applicants (step 2, after the online interview). Free, and not shown as the paid app test.
                            </span>
                        </span>
                    </label>
                    {!jobTest && (
                        <AllInputFields
                            label="Price (₹)"
                            name="price"
                            onChange={(e) => setPrice(Number(e.target.value))}
                            placeholder="Enter the exam fee"
                            type="number"
                            required
                            value={price}
                        />
                    )}
                    <Button buttonText={isSubmitting ? "Saving..." : "Submit"} type="submit" />
                </form>
            </section>}
            <section className="flex flex-col gap-3">
                {viewMode === "archived" && (
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-semibold">Archived Exams</h2>
                        <Button buttonText="Back to Exams" varient="secondary" onClick={() => setViewMode("live")} />
                    </div>
                )}
                <Table<ExamResponse>
                    key={viewMode}
                    mode="server"
                    columns={columns}
                    data={examList}
                    onRefresh={loadExams}
                    rowKey={(row) => String(row.id)}
                    tableActionFeatures={{
                        ...defaultTableActionFeatures,
                        showImport: false,
                        showExport: false,
                        showArchive: viewMode === "live" && canUpdate,
                    }}
                    onArchiveSelected={viewMode === "live" && canUpdate ? handleArchiveSelected : undefined}
                    onShowArchive={() => setViewMode("archived")}
                />
            </section>
        </main>
    );
}