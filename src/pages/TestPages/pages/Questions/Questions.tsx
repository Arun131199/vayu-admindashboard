import { errorText } from "../../../../utils/friendlyError";
import { Check, Download, FileSpreadsheet, LoaderCircle, Upload, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "../../../../context/AuthContext";
import * as XLSX from "xlsx";
import Button from "../../../../component/Buttons/Button";
import {
    getErrorMessage,
    importQuestions,
    listExams,
    type ExamResponse,
    type QuestionRow,
} from "../../../../utils/examApi";
import { hasPermission } from "../../../../utils/permissions";

const ALLOWED_EXTENSIONS = ["xlsx", "xls", "csv"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const VALID_ANSWERS = ["A", "B", "C", "D"];

const requiredColumns = [
    { id: 1, name: "A – Question text" },
    { id: 2, name: "B – Option A" },
    { id: 3, name: "C – Option B" },
    { id: 4, name: "D – Option C" },
    { id: 5, name: "E – Option D" },
    { id: 6, name: "F – Correct (A/B/C/D)" },
    { id: 7, name: "G – Category" },
    { id: 8, name: "H – Difficulty" },
];

const templateHeaders = [
    "Question",
    "Option A",
    "Option B",
    "Option C",
    "Option D",
    "Correct (A/B/C/D)",
    "Category",
    "Difficulty",
];

export default function Questions() {
    const { permissions } = useAuth();
    // the server lets MOBILE_TEST_WRITE upload questions; there is no separate import permission for tests
    const canImport = hasPermission(permissions, "MOBILE_TEST", "WRITE");
    const [exams, setExams] = useState<ExamResponse[]>([]);
    const [isImporting, setIsImporting] = useState<boolean>(false);
    const [selectedExamId, setSelectedExamId] = useState<number | null>(null);
    const [isLoadingExams, setIsLoadingExams] = useState<boolean>(true);
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [replaceExisting, setReplaceExisting] = useState<boolean>(false);
    const fileRef = useRef<HTMLInputElement>(null);
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [questions, setQuestions] = useState<QuestionRow[]>([]);

    const loadExams = useCallback(async () => {
        try {
            const page = await listExams();
            setExams(page?.content ?? []); 
        } catch (error) {
            console.error(error);
            toast.error(getErrorMessage(error));
        } finally {
            setIsLoadingExams(false);
        }
    }, []);

    useEffect(() => {
        loadExams();
    }, [loadExams]);

    const processFile = (file: File) => {
        const extension = file.name.split(".").pop()?.toLowerCase();
        if (!extension || !ALLOWED_EXTENSIONS.includes(extension)) {
            toast.error("Please upload .xlsx, .xls or .csv file only");
            return;
        }
        if (file.size > MAX_FILE_SIZE) {
            toast.error("File size must be less than 10MB");
            return;
        }
        setSelectedFile(file);

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = event.target?.result;
                if (!data) return;
                const workbook = XLSX.read(data, { type: "array" });
                const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
                const rows = XLSX.utils.sheet_to_json(firstSheet, { header: 1, defval: "" }) as unknown[][];

                if (rows.length < 2) {
                    toast.error("The uploaded file is empty");
                    setSelectedFile(null);
                    return;
                }

                const parsed: QuestionRow[] = rows
                    .slice(1)
                    .filter((row) => String(row[0] ?? "").trim())
                    .map((row) => ({
                        question: String(row[0] ?? "").trim(),
                        optionA: String(row[1] ?? "").trim(),
                        optionB: String(row[2] ?? "").trim(),
                        optionC: String(row[3] ?? "").trim(),
                        optionD: String(row[4] ?? "").trim(),
                        correct: String(row[5] ?? "").trim().toUpperCase(),
                        category: String(row[6] ?? "").trim().toUpperCase(),
                        difficulty: String(row[7] ?? "").trim(),
                    }));

                if (!parsed.length) {
                    toast.error("No questions found in the file");
                    setSelectedFile(null);
                    return;
                }
                setQuestions(parsed);
            } catch (error) {
                console.error(error);
                toast.error(errorText(error, "Unable to read this file. Please check the format."));
                setSelectedFile(null);
            }
        };
        reader.readAsArrayBuffer(file);
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;
        processFile(file);
    };

    const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
        event.preventDefault();
        setIsDragging(false);
        const file = event.dataTransfer.files?.[0];
        if (file) processFile(file);
    };

    const handleBrowse = () => {
        fileRef.current?.click();
    };

    const formatFileSize = (bytes: number) => {
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    };

    const handleRemove = () => {
        setSelectedFile(null);
        setQuestions([]);
        if (fileRef.current) fileRef.current.value = "";
    };

    const invalidCount = questions.filter(
        (q) =>
            !VALID_ANSWERS.includes(q.correct) ||
            !q.optionA ||
            !q.optionB ||
            !q.optionC ||
            !q.optionD
    ).length;

    const handleImport = async () => {
        if (!canImport) return;
        if (!selectedExamId || !questions.length) return;
        setIsImporting(true);
        try {
            const result = await importQuestions(selectedExamId, questions, replaceExisting);
            toast.success(`${result.imported} questions imported`);
            if (result.skipped > 0) {
                const preview = result.errors.slice(0, 3).join(" | ");
                const more = result.errors.length > 3 ? ` (+${result.errors.length - 3} more)` : "";
                toast.warning(`${result.skipped} rows skipped: ${preview}${more}`);
            }
            handleRemove();
            await loadExams();
        } catch (error) {
            console.error(error);
            toast.error(getErrorMessage(error));
        } finally {
            setIsImporting(false);
        }
    };

    const handleDownload = () => {
        const sample = [
            "Which part of an aircraft generates lift?",
            "Wing",
            "Rudder",
            "Fuselage",
            "Landing gear",
            "A",
            "AERODYNAMICS",
            "Easy",
        ];
        const sheet = XLSX.utils.aoa_to_sheet([templateHeaders, sample]);
        sheet["!cols"] = templateHeaders.map(() => ({ wch: 24 }));
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, sheet, "Questions");
        XLSX.writeFile(workbook, "question_template.xlsx");
    };

    return (
        <div className="flex flex-col gap-10">
            <div className="flex items-center justify-between bg-gray-50 border border-gray-200 p-4 rounded-md shadow-xl ">
                <div>
                    <h1 className="text-xl font-semibold ">Question Bank</h1>
                    <p className="text-md font-semibold">Bulk import via Excel</p>
                </div>
                <div className="flex flex-col items-start gap-2">
                    <label htmlFor="exam" className="text-xl font-semibold">
                        EXAM
                    </label>
                    <select
                        name="exam"
                        id="exam"
                        value={selectedExamId ?? ""}
                        disabled={isImporting}
                        onChange={(e) => setSelectedExamId(e.target.value ? Number(e.target.value) : null)}
                    >
                        <option value="">{isLoadingExams ? "Loading exams.." : "Select Exam"}</option>
                        {exams.map((exam) => (
                            <option value={exam.id} key={exam.id}>
                                {exam.title} ({exam.uploadedQuestions}/{exam.questionCount})
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            <div className="flex items-start gap-5 w-full">
                <div className="flex w-[50%] flex-col gap-4">
                    {!selectedFile && (
                        <div
                            onDragOver={(e) => {
                                e.preventDefault();
                                setIsDragging(true);
                            }}
                            onDragLeave={() => setIsDragging(false)}
                            onDrop={canImport ? handleDrop : undefined}
                            className={`flex gap-4 min-h-83.75 flex-col items-center justify-center rounded-[20px] border-2 border-dashed px-6 py-10 transition
                                ${isDragging ? "border-amber-400 bg-[#f9a825]/10" : "border-amber-400 bg-white/1.5"}`}
                        >
                            <div className="flex h-17.5 w-17.5 items-center justify-center rounded-[20px] bg-[#f9a825]/15 text-[#f9a825]">
                                <Upload size={30} strokeWidth={1.8} />
                            </div>
                            <div className="mt-5 text-center">
                                <h2 className="text-[18px] font-semibold">Drop your Excel or CSV file here</h2>
                                <p className="mt-1 text-sm text-[#6b9386]">Supports .xlsx, .xls, .csv — max 10 MB</p>
                            </div>
                            {canImport && (
                                <>
                                    <Button buttonText="Upload" icon={FileSpreadsheet} onClick={handleBrowse} />
                                    <input
                                        type="file"
                                        hidden
                                        ref={fileRef}
                                        accept=".xlsx,.xls,.csv"
                                        className="hidden"
                                        onChange={handleFileChange}
                                    />
                                </>
                            )}
                        </div>
                    )}

                    {selectedFile && (
                        <>
                            <div className="flex items-center justify-between rounded-[20px] border border-amber-400 px-6 py-4">
                                <div className="flex items-center gap-4">
                                    <Check size={23} className="text-amber-400" />
                                    <div>
                                        <h2 className="font-bold text-amber-400">{selectedFile.name}</h2>
                                        <p className="text-xs text-amber-400">
                                            {questions.length} questions detected · {formatFileSize(selectedFile.size)}
                                        </p>
                                    </div>
                                </div>
                                {canImport && <button
                                    type="button"
                                    disabled={isImporting}
                                    className="text-amber-400 transition hover:text-gray-900 disabled:opacity-40"
                                    onClick={handleRemove}
                                >
                                    <X size={20} />
                                </button>}
                            </div>

                            {invalidCount > 0 && (
                                <p className="text-sm font-medium text-red-600">
                                    {invalidCount} rows la options illa / correct answer A-D illa. Antha rows skip aagum.
                                </p>
                            )}

                            <div className="overflow-hidden rounded-[20px] border border-amber-400">
                                <div className="flex items-center justify-between border-b border-amber-400 px-6 py-4">
                                    <h2 className="font-bold">
                                        Preview ({Math.min(4, questions.length)} of {questions.length})
                                    </h2>
                                    <span className="rounded-full border border-[#90701c] bg-[#f9a825]/10 px-4 py-1 text-[11px] font-bold text-[#f9a825]">
                                        {questions.length} QUESTIONS
                                    </span>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full border-collapse">
                                        <thead>
                                            <tr className="border-b border-amber-400">
                                                <th className="w-12 px-5 py-3 text-left text-[11px] font-bold tracking-wide text-amber-400">#</th>
                                                <th className="px-4 py-3 text-left text-[11px] font-bold tracking-wide text-amber-400">QUESTION</th>
                                                <th className="px-4 py-3 text-left text-[11px] font-bold tracking-wide text-amber-400">OPTIONS (A/B/C/D)</th>
                                                <th className="px-4 py-3 text-left text-[11px] font-bold tracking-wide text-amber-400">ANS</th>
                                                <th className="px-5 py-3 text-left text-[11px] font-bold tracking-wide text-amber-400">CATEGORY</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {questions.slice(0, 4).map((ques, index) => (
                                                <tr key={`${ques.question}-${index}`} className="border-b border-[#205746] last:border-b-0">
                                                    <td className="px-5 py-4 text-xs text-[#628a7d]">{index + 1}</td>
                                                    <td className="min-w-67.5 px-4 py-4 text-sm">{ques.question}</td>
                                                    <td className="min-w-75 px-4 py-4 text-sm text-[#82a99e]">
                                                        {ques.optionA} / {ques.optionB} / {ques.optionC} / {ques.optionD}
                                                    </td>
                                                    <td className="px-4 py-4">
                                                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#536c29] text-xs font-bold text-[#f9a825]">
                                                            {ques.correct}
                                                        </span>
                                                    </td>
                                                    <td className="px-5 py-4">
                                                        <span className="inline-flex rounded-full border border-[#88701e] bg-[#f9a825]/10 px-3 py-1 text-[10px] font-bold text-[#f9a825]">
                                                            {ques.category}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            <label className="flex items-center gap-2 text-sm font-medium">
                                <input
                                    type="checkbox"
                                    checked={replaceExisting}
                                    disabled={isImporting}
                                    onChange={(e) => setReplaceExisting(e.target.checked)}
                                />
                                Replace existing questions of this exam
                            </label>

                            <button
                                type="button"
                                onClick={handleImport}
                                disabled={!questions.length || !selectedExamId || isImporting}
                                className="flex h-16 w-full items-center justify-center gap-2 rounded-[20px] bg-[#f9a825] text-[18px] font-semibold text-[#063b2d] shadow-[0_12px_30px_rgba(249,168,37,0.18)] hover:bg-[#ffb52f] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                                {isImporting ? (
                                    <LoaderCircle size={20} className="animate-spin" />
                                ) : (
                                    <>
                                        <Upload size={20} />
                                        Import {questions.length} Questions
                                    </>
                                )}
                            </button>

                            {!selectedExamId && questions.length > 0 && (
                                <p className="text-center text-sm font-medium text-[#f9a825]">
                                    Please select an exam before importing questions.
                                </p>
                            )}
                        </>
                    )}
                </div>

                <div className="w-[50%] flex flex-col gap-4">
                    <div className="border border-amber-400 min-h-83.75 p-4 rounded-md shadow-xl">
                        <h2 className="text-[16px] font-bold">Required Columns</h2>
                        <div className="mt-4 flex flex-col gap-3">
                            {requiredColumns.map((column) => (
                                <div key={column.id} className="flex items-center gap-3">
                                    <Check size={15} className="shrink-0 text-[#f9a825]" />
                                    <span className="text-sm text-gray-950">{column.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="rounded-[20px] border border-amber-500 bg-[#f9a825]/5 px-6 py-6 shadow-lg">
                        <div className="flex flex-col items-center text-center gap-3">
                            <Download size={24} className="text-[#f9a825]" />
                            <h2 className="text-lg font-bold text-[#f9a825]">Template</h2>
                            <p className="text-sm text-gray-400 leading-relaxed">
                                Download Excel template for quick question entry
                            </p>
                            <button
                                type="button"
                                onClick={handleDownload}
                                className="mt-2 flex h-11 w-full items-center justify-center gap-2 cursor-pointer rounded-full border-2 border-amber-400 bg-transparent px-4 font-semibold text-[#f9a825] transition-all duration-200 hover:bg-[#f9a825]/10 hover:border-[#f9a825] active:scale-95"
                            >
                                <Download size={17} />
                                <span>Download Template</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}