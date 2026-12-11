import { useEffect, useState } from "react"
import { addTaskRemark, getMyTasks, updateTaskStatus, type TaskItem } from "../../service/taskApi"
import { toast } from "sonner";
import { getErrorMessage } from "../../utils/examApi";
import SkeletonBlock from "../../component/Skeleton/SkeletonBlock";
import { CheckCircle2, MessageSquarePlus } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { hasPermission } from "../../utils/permissions";

export default function MyAssignedTasks() {
    const { permissions } = useAuth();
    const canUpdate = hasPermission(permissions, "ASSIGNED_TASK", "UPDATE");
    const [tasks, setTasks] = useState<TaskItem[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [remarkDrafts, setRemarkDrafts] = useState<Record<number, string>>({});
    const [submittingId, setSubmitingId] = useState<number | null>();

    const handleToggle = async (task: TaskItem) => {
        const stats = task.status === "COMPLETED" ? "PENDING" : "COMPLETED";
        try {
            const update = await updateTaskStatus(task.id, stats);
            setTasks((prev) =>
                prev.map((item) =>
                    item.id == task.id ? {
                        ...update,
                        remarks: item.remarks ?? []
                    } : item
                )
            );
            toast.success(stats === "COMPLETED" ? "Marked as completed" : "Marked as pending")
        } catch (error) {
            toast.error(getErrorMessage(error))
        }
    }

    const handleRemark = async (taskId: number) => {
        const text = (remarkDrafts[taskId] ?? "").trim();
        if (!text) {
            toast.error("Please enter the remarks")
            return;
        }

        setSubmitingId(taskId);
        try {
            const addRemark = await addTaskRemark(taskId, text);
            setTasks((prev) =>
                prev.map((task) =>
                    task.id == taskId ? {
                        ...task,
                        remarks: [...(task.remarks ?? []), addRemark],

                    } : task
                )
            );
        } catch (error) {
            toast.error(getErrorMessage(error))
        } finally {
            setSubmitingId(null)
        }
    }

    useEffect(() => {
        let active = true;
        getMyTasks().then((data) => {
            setTasks(data ?? []);
        }).catch((err) => {
            if (active) toast.error(getErrorMessage(err))
        }).finally(() => { if (active) setLoading(false) })
    }, [])

    if (loading) {
        return <SkeletonBlock />
    }
    return (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-bold text-gray-900">My Assigned Tasks</h2>
            {tasks.length === 0 ? (
                <p className="text-sm text-gray-500">No tasks assigned to you yet.</p>
            ) : (
                <div className="divide-y">
                    {tasks.map((task) => {
                        const done = task.status === "COMPLETED";
                        const remarks = task.remarks ?? [];
                        return (
                            <div key={task.id} className="py-4">
                                <div className="flex items-start gap-3">
                                    {canUpdate && (
                                        <button
                                            type="button"
                                            onClick={() => handleToggle(task)}
                                            className="mt-1 shrink-0"
                                        >
                                            {done ? (
                                                <CheckCircle2 size={20} className="text-green-600" />
                                            ) : (
                                                <span className="block h-5 w-5 rounded-full border-2 border-gray-300" />
                                            )}
                                        </button>
                                    )}
                                    <div className="flex-1">
                                        <p
                                            className={`font-semibold ${done ? "text-gray-400 line-through" : "text-gray-900"
                                                }`}
                                        >
                                            {task.title}
                                        </p>
                                        {task.description && (
                                            <p className="mt-1 text-sm text-gray-600">{task.description}</p>
                                        )}
                                        <p className="mt-1 text-xs text-gray-400">
                                            Due: {task.dueDate} · Priority: {task.priority}
                                        </p>

                                        {/* Remarks History */}
                                        {remarks.length > 0 && (
                                            <div className="mt-3 space-y-2 rounded-xl bg-gray-50 p-3">
                                                {remarks.map((r) => (
                                                    <div key={r.id} className="text-xs">
                                                        <span className="font-semibold text-gray-800">
                                                            {r.authorName}:{" "}
                                                        </span>
                                                        <span className="text-gray-700">{r.remark}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        )}

                                        {/* Add Remark Form */}
                                        {canUpdate && <div className="mt-3 flex gap-2">
                                            <input
                                                type="text"
                                                value={remarkDrafts[task.id] ?? ""}
                                                onChange={(e) =>
                                                    setRemarkDrafts((prev) => ({
                                                        ...prev,
                                                        [task.id]: e.target.value,
                                                    }))
                                                }
                                                placeholder="Add a remark or update..."
                                                className="flex-1 rounded-xl border border-gray-200 px-3 py-2 text-xs outline-none focus:border-yellow-400"
                                            />
                                            <button
                                                type="button"
                                                disabled={submittingId === task.id}
                                                onClick={() => handleRemark(task.id)}
                                                className="inline-flex items-center gap-1 rounded-xl bg-gray-900 px-3 py-2 text-xs font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
                                            >
                                                <MessageSquarePlus size={14} />
                                                {submittingId === task.id ? "Saving..." : "Add Remark"}
                                            </button>
                                        </div>}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </section>
    )
}