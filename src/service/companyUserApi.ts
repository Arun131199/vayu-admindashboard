import api from "./api";

export interface ModulePermission {
    module: string;
    canCreate: boolean;
    canRead: boolean;
    canDelete: boolean;
    canImport: boolean;
    canExport: boolean;
}

export interface CompanyUserRow {
    id: number;
    name: string;
    email: string;
    roleId: number;
    roleName: string;
    active: boolean;
    createdAt: string;
    department?: string;
    phoneNumber?: string;
    phone_number?: string;
    permissions: ModulePermission[];
    isOnline: boolean;
    archived?: boolean;
}

export interface LoginSessionRow {
  date: string;
  loginAt: string;
  logoutAt: string | null;
  durationText: string;
}

export const getAllCompanyUsers = async (): Promise<CompanyUserRow[]> => {
    const res = await api.get("admin/users");
    return res.data?.data ?? [];
};

export const createCompanyUser = async (name: string, email: string, password: string, roleId: number) => {
    const res = await api.post("admin/users", { name, email, password, roleId });
    return res.data;
};

export const updateCompanyUser = async (id: number, updates: { name?: string; roleId?: number; active?: boolean }) => {
    const res = await api.put(`admin/users/${id}`, updates);
    return res.data;
};

export const deleteCompanyUser = async (id: number) => {
    const res = await api.delete(`admin/users/${id}`);
    return res.data;
};

export const getArchivedCompanyUsers = async (): Promise<CompanyUserRow[]> => {
    const res = await api.get("admin/users/archived");
    return res.data?.data ?? [];
};

// Archiving a user also deactivates their login; restoring re-activates it.
export const archiveCompanyUser = async (id: number) => {
    const res = await api.patch(`admin/users/${id}/archive`);
    return res.data;
};

export const restoreCompanyUser = async (id: number) => {
    const res = await api.patch(`admin/users/${id}/restore`);
    return res.data;
};

export const getCompanyUserById =async (id: number): Promise<CompanyUserRow | null> => {
    const res = await api.get(`admin/users/${id}`);
    return res.data?.data ?? null;
};

export const getLoginHistory = async (userId: number): Promise<LoginSessionRow[]> => {
  const res = await api.get(`admin/users/${userId}/login-history`);
  return res.data?.data ?? [];
};
export type CompanyUserExportType = "EXCEL" | "PDF" | "CSV";

const downloadBlob = (data: BlobPart, filename: string) => {
    const url = window.URL.createObjectURL(new Blob([data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
};

/** Downloads dashboard users as a file. Pass userIds to export only the selected rows. */
export const exportCompanyUsers = async (exportType: CompanyUserExportType, userIds?: number[]) => {
    const res = await api.post(
        "admin/users/export",
        { exportType, userIds: userIds && userIds.length > 0 ? userIds : undefined },
        { responseType: "blob" }
    );
    const extensionMap: Record<CompanyUserExportType, string> = { EXCEL: "xlsx", PDF: "pdf", CSV: "csv" };
    const contentDisposition = res.headers["content-disposition"] as string | undefined;
    const match = contentDisposition?.match(/filename="?([^"]+)"?/);
    downloadBlob(res.data, match?.[1] ?? `dashboard_users.${extensionMap[exportType]}`);
};

export interface CompanyUserImportSummary {
    totalRows: number;
    successCount: number;
    failedCount: number;
    skippedCount: number;
    errors: { rowNumber: number; identifier?: string; reason: string }[];
}

/** File columns: Name, Email, Role, Password (first row is the header). */
export const importCompanyUsers = async (file: File): Promise<CompanyUserImportSummary> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.post("admin/users/import", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data;
};

export const downloadCompanyUserImportTemplate = async () => {
    const res = await api.get("admin/users/import/download-template", { responseType: "blob" });
    downloadBlob(res.data, "dashboard_users_import_template.csv");
};
