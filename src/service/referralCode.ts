import api from "./api"

export const getMobileUsers=async()=>{
    const response=await api.get("auth/users");
    return response?.data?.data;
}

export const getReferralById=async(userId:number)=>{
    const response=await api.get(`auth/users/${userId}`);
    return response.data?.data
}

export type MobileUserExportType = "EXCEL" | "PDF" | "CSV";

/** Downloads mobile users as a file. Pass userIds to export only the selected rows. */
export const exportMobileUsers = async (exportType: MobileUserExportType, userIds?: number[]) => {
    const res = await api.post(
        "admin/mobile-users/export",
        { exportType, userIds: userIds && userIds.length > 0 ? userIds : undefined },
        { responseType: "blob" }
    );
    const extensionMap: Record<MobileUserExportType, string> = { EXCEL: "xlsx", PDF: "pdf", CSV: "csv" };
    const contentDisposition = res.headers["content-disposition"] as string | undefined;
    const match = contentDisposition?.match(/filename="?([^"]+)"?/);
    const filename = match?.[1] ?? `mobile_users.${extensionMap[exportType]}`;

    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
};

export interface MobileUserImportSummary {
    totalRows: number;
    successCount: number;
    failedCount: number;
    skippedCount: number;
    errors: { rowNumber: number; identifier?: string; reason: string }[];
}

/** File columns: Name, Email, Mobile (first row is the header). */
export const importMobileUsers = async (file: File): Promise<MobileUserImportSummary> => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.post("admin/mobile-users/import", formData, {
        headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data;
};

export const downloadMobileUserImportTemplate = async () => {
    const res = await api.get("admin/mobile-users/import/download-template", { responseType: "blob" });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "mobile_users_import_template.csv");
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
};
