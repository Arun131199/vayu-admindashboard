import { useEffect, useMemo, useState } from "react";
import { Check, Clock, LoaderCircle, Mail, Phone, X } from "lucide-react";
import { toast } from "sonner";
import {
    formatDateTime,
    formatDuration,
    getAttemptReview,
    getErrorMessage,
    type AttemptReview,
    type ReviewQuestion,
} from "../../../../utils/examApi";

type QuestionFilter = "ALL" | "CORRECT" | "WRONG" | "UNANSWERED";

interface AttemptReviewModalProps {
    attemptId: number | null;
    onClose: () => void;
}

const OPTION_KEYS = ["A", "B", "C", "D"] as const;

const getOptionText = (question: ReviewQuestion, key: (typeof OPTION_KEYS)[number]): string => {
    switch (key) {
        case "A":
            return question.optionA;
        case "B":
            return question.optionB;
        case "C":
            return question.optionC;
        default:
            return question.optionD;
    }
};

export default function AttemptReviewModal({ attemptId, onClose }: AttemptReviewModalProps) {
    const [review, setReview] = useState<AttemptReview | null>(null);
    const [loading, setLoading] = useState<boolean>(false);
    const [filter, setFilter] = useState<QuestionFilter>("ALL");

    useEffect(() => {
        if (attemptId === null) {
            setReview(null);
            return;
        }

        let active = true;
        const loadReview = async () => {
            setLoading(true);
            setFilter("ALL");
            try {
                const data = await getAttemptReview(attemptId);
                if (active) setReview(data);
            } catch (error) {
                console.error(error);
                toast.error(getErrorMessage(error));
                if (active) onClose();
            } finally {
                if (active) setLoading(false);
            }
        };
        loadReview();

        return () => {
            active = false;
        };
    }, [attemptId, onClose]);

    useEffect(() => {
        if (attemptId === null) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") onClose();
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [attemptId, onClose]);

    const visibleQuestions = useMemo(() => {
        if (!review) return [];
        switch (filter) {
            case "CORRECT":
                return review.questions.filter((q) => q.isCorrect);
            case "WRONG":
                return review.questions.filter((q) => q.answered && !q.isCorrect);
            case "UNANSWERED":
                return review.questions.filter((q) => !q.answered);
            default:
                return review.questions;
        }
    }, [review, filter]);

    if (attemptId === null) return null;

    const filters: { key: QuestionFilter; label: string; count: number }[] = review
        ? [
            { key: "ALL", label: "All", count: review.questions.length },
            { key: "CORRECT", label: "Correct", count: review.correctCount },
            { key: "WRONG", label: "Wrong", count: review.wrongCount },
            { key: "UNANSWERED", label: "Unanswered", count: review.unansweredCount },
        ]
        : [];

    return (
        <div
            className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4"
            onClick={onClose}
        >
            <div
                className="my-8 w-full max-w-4xl rounded-xl bg-white shadow-2xl"
                onClick={(event) => event.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                    <h2 className="text-lg font-semibold">Exam Review</h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="rounded-full p-1 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                        aria-label="Close review"
                    >
                        <X size={22} />
                    </button>
                </div>

                {loading || !review ? (
                    <div className="flex items-center justify-center gap-2 px-6 py-16 text-gray-500">
                        <LoaderCircle size={22} className="animate-spin" />
                        <span>Loading review...</span>
                    </div>
                ) : (
                    <div className="flex flex-col gap-5 px-6 py-5">
                        <div className="flex flex-wrap items-start justify-between gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                            <div className="flex flex-col gap-1">
                                <h3 className="text-base font-semibold">{review.userName}</h3>
                                <p className="flex items-center gap-2 text-sm text-gray-600">
                                    <Phone size={14} />
                                    {review.mobile ?? "-"}
                                </p>
                                <p className="flex items-center gap-2 text-sm text-gray-600">
                                    <Mail size={14} />
                                    {review.email ?? "-"}
                                </p>
                                <p className="mt-1 text-sm text-gray-500">{review.testTitle}</p>
                            </div>

                            <div className="flex flex-col items-end gap-1 text-sm">
                                <p className="text-2xl font-bold text-amber-500">
                                    {review.score ?? 0}/{review.totalQuestions ?? 0}
                                    <span className="ml-2 text-base font-semibold text-gray-500">
                                        ({review.percentage ?? 0}%)
                                    </span>
                                </p>
                                <p className="flex items-center gap-1 text-gray-600">
                                    <Clock size={14} />
                                    {review.status === "EXPIRED"
                                        ? "Timed out"
                                        : `Time taken: ${formatDuration(review.timeTakenSeconds)}`}
                                </p>
                                <p className="text-xs text-gray-500">Started: {formatDateTime(review.startedAt)}</p>
                                <p className="text-xs text-gray-500">Submitted: {formatDateTime(review.submittedAt)}</p>
                                {review.couponCode && (
                                    <p className="rounded bg-amber-100 px-2 py-0.5 font-mono text-xs font-semibold text-amber-800">
                                        Coupon: {review.couponCode}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            {filters.map((item) => (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => setFilter(item.key)}
                                    className={`rounded-full border px-4 py-1 text-sm font-semibold transition ${filter === item.key
                                            ? "border-amber-500 bg-amber-500 text-white"
                                            : "border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
                                        }`}
                                >
                                    {item.label} ({item.count})
                                </button>
                            ))}
                        </div>

                        {visibleQuestions.length === 0 ? (
                            <p className="py-8 text-center text-sm text-gray-500">No questions in this filter.</p>
                        ) : (
                            <div className="flex flex-col gap-4">
                                {visibleQuestions.map((question) => (
                                    <div key={question.questionId} className="rounded-lg border border-gray-200 p-4">
                                        <div className="mb-3 flex items-start justify-between gap-3">
                                            <p className="text-sm font-semibold">
                                                <span className="mr-2 text-gray-500">Q{question.number}.</span>
                                                {question.question}
                                            </p>
                                            <span
                                                className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${!question.answered
                                                        ? "bg-gray-100 text-gray-600"
                                                        : question.isCorrect
                                                            ? "bg-green-100 text-green-700"
                                                            : "bg-red-100 text-red-700"
                                                    }`}
                                            >
                                                {!question.answered
                                                    ? "NOT ANSWERED"
                                                    : question.isCorrect
                                                        ? "CORRECT"
                                                        : "WRONG"}
                                            </span>
                                        </div>

                                        <div className="flex flex-col gap-2">
                                            {OPTION_KEYS.map((key) => {
                                                const isCorrectOption = question.correct === key;
                                                const isSelected = question.selected === key;
                                                const wrongSelected = isSelected && !isCorrectOption;

                                                return (
                                                    <div
                                                        key={key}
                                                        className={`flex items-center gap-3 rounded-md border px-3 py-2 text-sm ${isCorrectOption
                                                                ? "border-green-500 bg-green-50"
                                                                : wrongSelected
                                                                    ? "border-red-500 bg-red-50"
                                                                    : "border-gray-200 bg-white"
                                                            }`}
                                                    >
                                                        <span
                                                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${isCorrectOption
                                                                    ? "bg-green-500 text-white"
                                                                    : wrongSelected
                                                                        ? "bg-red-500 text-white"
                                                                        : "bg-gray-200 text-gray-700"
                                                                }`}
                                                        >
                                                            {key}
                                                        </span>
                                                        <span className="flex-1">{getOptionText(question, key)}</span>
                                                        {isSelected && (
                                                            <span className="flex items-center gap-1 text-xs font-semibold text-gray-700">
                                                                {isCorrectOption ? <Check size={14} /> : <X size={14} />}
                                                                User's answer
                                                            </span>
                                                        )}
                                                        {isCorrectOption && !isSelected && (
                                                            <span className="text-xs font-semibold text-green-700">
                                                                Correct answer
                                                            </span>
                                                        )}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}