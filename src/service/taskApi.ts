import { request } from "./../utils/examApi";

export type Priority = "LOW" | "MEDIUM" | "HIGH";
export type TaskStatus = "PENDING" | "COMPLETED";

export type TaskRemarkItem = {
    id: number;
    taskId: number;
    authorUserId: number;
    authorName: string;
    remark: string;
    createdAt: string;
};

export type TaskItem = {
    id: number;
    title: string;
    description: string;
    dueDate: string;
    priority: Priority;
    status: TaskStatus;
    assignedToUserId: number;
    assignedToName: string;
    createdBy: string | null;
    createdAt: string;
    remarks: TaskRemarkItem[];
};

export type AssigneeOption = {
    id: number;
    name: string;
    email: string | null;
};

export type CreateTaskPayload = {
    title: string;
    description: string;
    dueDate: string;
    priority: Priority;
    assignedToUserId: number;
};

// Admin APIs
export const getAllTasks = () => request<TaskItem[]>("/admin/tasks");

export const getTaskAssignees = () => request<AssigneeOption[]>("/admin/tasks/assignees");

export const createAndAssignTask = (payload: CreateTaskPayload) =>
    request<TaskItem>("/admin/tasks", {
        method: "POST",
        body: JSON.stringify(payload),
    });

export const deleteAdminTask = (id: number) =>
    request<void>(`/admin/tasks/${id}`, { method: "DELETE" });

// Logged-in User APIs
export const getMyTasks = () => request<TaskItem[]>("/tasks/my");

export const updateTaskStatus = (id: number, status: TaskStatus) =>
    request<TaskItem>(`/tasks/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
    });

export const addTaskRemark = (taskId: number, remark: string) =>
    request<TaskRemarkItem>(`/tasks/${taskId}/remarks`, {
        method: "POST",
        body: JSON.stringify({ remark }),
    });