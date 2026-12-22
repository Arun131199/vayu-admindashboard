import { CheckCircle2, Circle, Lock, XCircle } from "lucide-react";
import type { JobApplicationItem, StageResult } from "./Jobs";

export type HiringStage = "ONLINE_INTERVIEW" | "TEST" | "IN_PERSON";

type Props = {
    app: JobApplicationItem;
    /** the job has a test linked (step 2 can be taken in the app) */
    hasTest: boolean;
    canUpdate: boolean;
    busy: boolean;
    onDecide: (stage: HiringStage, result: StageResult) => void;
};

const STEPS: { key: HiringStage; label: string; field: "onlineInterview" | "test" | "inPerson" }[] = [
    { key: "ONLINE_INTERVIEW", label: "1. Online interview", field: "onlineInterview" },
    { key: "TEST", label: "2. Test (in app)", field: "test" },
    { key: "IN_PERSON", label: "3. In-person interview", field: "inPerson" },
];

const formatPercent = (value: number | null) =>
    value == null ? "" : ` (${Number.isInteger(value) ? value : value.toFixed(1)}%)`;

/** The three hiring steps of one applicant; staff pass or fail each step in order. */
export default function HiringSteps({ app, hasTest, canUpdate, busy, onDecide }: Props) {
    const resultOf = (field: "onlineInterview" | "test" | "inPerson"): StageResult => app[field] ?? "PENDING";
    const unlocked = (index: number) =>
        STEPS.slice(0, index).every((s) => resultOf(s.field) === "PASSED");

    const testLine = () => {
        if (!hasTest) return "No test linked to this job (edit the job to pick one)";
        if (app.testStatus === "SUBMITTED") {
            return `Score ${app.testScore ?? 0} / ${app.testTotal ?? 0}${formatPercent(app.testPercentage)}`;
        }
        if (app.testStatus === "IN_PROGRESS") return "Taking the test now";
        return unlocked(1) ? "Not started yet" : "Opens after the online interview";
    };

    return (
        <div className="mt-2 grid w-full gap-2 sm:grid-cols-3">
            {STEPS.map((step, index) => {
                const result = resultOf(step.field);
                const open = unlocked(index);
                const tone =
                    result === "PASSED"
                        ? "border-green-200 bg-green-50"
                        : result === "FAILED"
                            ? "border-red-200 bg-red-50"
                            : open
                                ? "border-amber-200 bg-amber-50"
                                : "border-gray-200 bg-gray-50";
                return (
                    <div key={step.key} className={`rounded-xl border px-3 py-2 ${tone}`}>
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-gray-800">{step.label}</span>
                            {result === "PASSED" ? (
                                <CheckCircle2 size={16} className="text-green-600" />
                            ) : result === "FAILED" ? (
                                <XCircle size={16} className="text-red-600" />
                            ) : open ? (
                                <Circle size={16} className="text-amber-500" />
                            ) : (
                                <Lock size={14} className="text-gray-400" />
                            )}
                        </div>
                        <p className="mt-0.5 text-[11px] text-gray-600">
                            {step.key === "TEST" ? testLine() : result === "PENDING" ? (open ? "Waiting for your decision" : "Locked") : result === "PASSED" ? "Passed" : "Not selected"}
                        </p>
                        {canUpdate && open && (
                            <div className="mt-2 flex gap-1.5">
                                <button
                                    type="button"
                                    disabled={busy || result === "PASSED"}
                                    onClick={() => onDecide(step.key, "PASSED")}
                                    className="rounded-lg bg-green-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-green-700 disabled:opacity-40"
                                >
                                    Pass
                                </button>
                                <button
                                    type="button"
                                    disabled={busy || result === "FAILED"}
                                    onClick={() => onDecide(step.key, "FAILED")}
                                    className="rounded-lg bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-red-700 disabled:opacity-40"
                                >
                                    Fail
                                </button>
                                {result !== "PENDING" && (
                                    <button
                                        type="button"
                                        disabled={busy}
                                        onClick={() => onDecide(step.key, "PENDING")}
                                        className="rounded-lg border border-gray-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-40"
                                    >
                                        Undo
                                    </button>
                                )}
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}
