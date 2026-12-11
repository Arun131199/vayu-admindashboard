import { useCallback, useEffect, useMemo, useState } from "react";
import {
    CheckCircle2,
    ClipboardList,
    Plus,
    Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { getErrorMessage } from "./../../utils/examApi";
import { useAuth } from "../../context/AuthContext";
import { hasPermission } from "../../utils/permissions";
import {
    createAndAssignTask,
    deleteAdminTask,
    getAllTasks,
    getTaskAssignees,
    updateTaskStatus,
    type AssigneeOption,
    type Priority,
    type TaskItem,
} from "../../service/taskApi";

export default function Tasks() {
    const { permissions } = useAuth();
    const canWrite = hasPermission(permissions, "TASK", "WRITE");
    const canUpdate = hasPermission(permissions, "TASK", "UPDATE");
    const canDelete = hasPermission(permissions, "TASK", "DELETE");
    const [tasks, setTasks] = useState<TaskItem[]>([]);
    const [assignees, setAssignees] = useState<AssigneeOption[]>([]);
    const [loading, setLoading] = useState(false);
    const [submitting, setSubmitting] = useState(false);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [dueDate, setDueDate] = useState("");
    const [priority, setPriority] = useState<Priority>("MEDIUM");
    const [assignedToUserId, setAssignedToUserId] = useState<number | "">("");

    const loadData = useCallback(async () => {
        setLoading(true);
        try {
            const [taskList, userList] = await Promise.all([
                getAllTasks(),
                getTaskAssignees(),
            ]);
            setTasks(taskList ?? []);
            setAssignees(userList ?? []);
            if (userList?.length && assignedToUserId === "") {
                setAssignedToUserId(userList[0].id);
            }
        } catch (err) {
            console.error(err);
            toast.error(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, [assignedToUserId]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const addTask = async () => {
        if (!title.trim()) {
            toast.error("Task title is required");
            return;
        }
        if (!dueDate) {
            toast.error("Please select a due date");
            return;
        }
        if (!assignedToUserId) {
            toast.error("Please select a company user to assign");
            return;
        }

        setSubmitting(true);
        try {
            const created = await createAndAssignTask({
                title: title.trim(),
                description: description.trim(),
                dueDate,
                priority,
                assignedToUserId: Number(assignedToUserId),
            });
            setTasks((prev) => [created, ...prev]);
            setTitle("");
            setDescription("");
            setDueDate("");
            setPriority("MEDIUM");
            toast.success(`Task assigned to ${created.assignedToName}`);
        } catch (err) {
            console.error(err);
            toast.error(getErrorMessage(err));
        } finally {
            setSubmitting(false);
        }
    };

    const toggleTask = async (task: TaskItem) => {
        const nextStatus = task.status === "COMPLETED" ? "PENDING" : "COMPLETED";
        try {
            const updated = await updateTaskStatus(task.id, nextStatus);
            setTasks((prev) => prev.map((item) => (item.id === task.id ? updated : item)));
        } catch (err) {
            console.error(err);
            toast.error(getErrorMessage(err));
        }
    };

    const deleteTask = async (id: number) => {
        try {
            await deleteAdminTask(id);
            setTasks((prev) => prev.filter((task) => task.id !== id));
            toast.success("Task deleted");
        } catch (err) {
            console.error(err);
            toast.error(getErrorMessage(err));
        }
    };

    const stats = useMemo(() => {
        const today = new Date().toISOString().split("T")[0];
        return {
            total: tasks.length,
            completed: tasks.filter((t) => t.status === "COMPLETED").length,
            pending: tasks.filter((t) => t.status !== "COMPLETED").length,
            overdue: tasks.filter((t) => t.status !== "COMPLETED" && t.dueDate < today).length,
        };
    }, [tasks]);

    const priorityStyle: Record<Priority, string> = {
        LOW: "bg-green-100 text-green-700",
        MEDIUM: "bg-yellow-100 text-yellow-700",
        HIGH: "bg-red-100 text-red-700",
    };

    return (
        <main className="space-y-5">
            <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-yellow-100 p-2 text-yellow-700">
                        <ClipboardList size={22} />
                    </div>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                            Tasks & Follow-ups
                        </h1>
                        <p className="text-sm text-gray-500">
                            Create tasks and assign them directly to company users.
                        </p>
                    </div>
                </div>
            </section>

            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard label="Total Tasks" value={stats.total} />
                <StatCard label="Pending" value={stats.pending} />
                <StatCard label="Completed" value={stats.completed} />
                <StatCard label="Overdue" value={stats.overdue} />
            </section>

            {canWrite && <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <div className="mb-4 flex items-center gap-2">
                    <Plus size={18} />
                    <h2 className="font-bold text-gray-900 dark:text-white">Create & Assign Task</h2>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    <input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Task title"
                        className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-yellow-400 dark:border-gray-700 dark:bg-gray-800"
                    />

                    <input
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-yellow-400 dark:border-gray-700 dark:bg-gray-800"
                    />

                    <select
                        value={assignedToUserId}
                        onChange={(e) => setAssignedToUserId(Number(e.target.value))}
                        className="rounded-xl border border-gray-200 px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-800"
                    >
                        <option value="">Select company user</option>
                        {assignees.map((u) => (
                            <option key={u.id} value={u.id}>
                                {u.name} {u.email ? `(${u.email})` : ""}
                            </option>
                        ))}
                    </select>

                    <select
                        value={priority}
                        onChange={(e) => setPriority(e.target.value as Priority)}
                        className="rounded-xl border border-gray-200 px-4 py-3 text-sm dark:border-gray-700 dark:bg-gray-800"
                    >
                        <option value="LOW">Low Priority</option>
                        <option value="MEDIUM">Medium Priority</option>
                        <option value="HIGH">High Priority</option>
                    </select>

                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Description / follow-up notes"
                        rows={3}
                        className="rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-yellow-400 md:col-span-2 dark:border-gray-700 dark:bg-gray-800"
                    />

                    <button
                        type="button"
                        disabled={submitting}
                        onClick={addTask}
                        className="rounded-xl bg-yellow-400 px-4 py-3 text-sm font-bold text-gray-950 hover:bg-yellow-300 disabled:opacity-50 md:col-span-2"
                    >
                        {submitting ? "Assigning..." : "Assign Task"}
                    </button>
                </div>
            </section>}

            <section className="rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
                <div className="border-b p-5 dark:border-gray-800">
                    <h2 className="font-bold text-gray-900 dark:text-white">Assigned Tasks</h2>
                </div>

                {loading ? (
                    <div className="p-10 text-center text-sm text-gray-500">Loading tasks...</div>
                ) : tasks.length === 0 ? (
                    <div className="p-10 text-center text-sm text-gray-500">No tasks created yet.</div>
                ) : (
                    <div className="divide-y dark:divide-gray-800">
                        {tasks.map((task) => {
                            const done = task.status === "COMPLETED";
                            return (
                                <div key={task.id} className="flex gap-4 p-5">
                                    {canUpdate && (
                                        <button type="button" onClick={() => toggleTask(task)} className="mt-1 shrink-0">
                                            {done ? (
                                                <CheckCircle2 size={21} className="text-green-500" />
                                            ) : (
                                                <span className="block h-5 w-5 rounded-full border-2 border-gray-300" />
                                            )}
                                        </button>
                                    )}

                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <h3
                                                className={`font-semibold ${done ? "text-gray-400 line-through" : "text-gray-800 dark:text-white"
                                                    }`}
                                            >
                                                {task.title}
                                            </h3>
                                            <span
                                                className={`rounded-full px-2 py-1 text-[10px] font-bold ${priorityStyle[task.priority]}`}
                                            >
                                                {task.priority}
                                            </span>
                                            <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                                                Assigned to: {task.assignedToName}
                                            </span>
                                        </div>

                                        {task.description && (
                                            <p className="mt-1 text-sm text-gray-500">{task.description}</p>
                                        )}

                                        {(task.remarks ?? []).length > 0 && (
                                            <div className="mt-3 space-y-2 rounded-xl bg-gray-50 p-3 dark:bg-gray-800">
                                                <p className="text-xs font-semibold text-gray-600 dark:text-gray-300">
                                                    User remarks
                                                </p>
                                                {task.remarks.map((remark) => (
                                                    <p key={remark.id} className="text-sm text-gray-700 dark:text-gray-200">
                                                        <span className="font-medium">{remark.authorName}: </span>
                                                        {remark.remark}
                                                    </p>
                                                ))}
                                            </div>
                                        )}

                                        <p className="mt-2 text-xs text-gray-400">Due: {task.dueDate}</p>
                                    </div>

                                    {canDelete && (
                                        <button
                                            type="button"
                                            onClick={() => deleteTask(task.id)}
                                            className="self-start rounded-lg p-2 text-red-500 hover:bg-red-50"
                                        >
                                            <Trash2 size={17} />
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </main>
    );
}

function StatCard({ label, value }: { label: string; value: number }) {
    return (
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">{value}</p>
        </div>
    );
}