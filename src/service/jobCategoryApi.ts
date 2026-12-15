import { request } from "../utils/examApi";

export interface JobCategory {
    id: number;
    name: string;
    description: string | null;
    /** Ionicons name, drawn by the customer app. */
    icon: string | null;
    displayOrder: number | null;
    active: boolean;
    openJobCount: number;
}

export interface JobCategoryInput {
    name: string;
    description: string | null;
    icon: string | null;
    active: boolean;
}

const PATH = "/admin/jobs/categories";

export const getJobCategories = () => request<JobCategory[]>(PATH);

export const createJobCategory = (body: JobCategoryInput) =>
    request<JobCategory>(PATH, { method: "POST", body: JSON.stringify(body) });

export const updateJobCategory = (id: number, body: JobCategoryInput) =>
    request<JobCategory>(`${PATH}/${id}`, { method: "PUT", body: JSON.stringify(body) });

export const deleteJobCategory = (id: number) =>
    request<void>(`${PATH}/${id}`, { method: "DELETE" });

/** categoryIds in display order (first = shown first in the customer app). */
export const reorderJobCategories = (categoryIds: number[]) =>
    request<JobCategory[]>(`${PATH}/reorder`, { method: "PUT", body: JSON.stringify({ categoryIds }) });
