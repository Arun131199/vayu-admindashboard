import api from "./api";

export interface ServiceCategoryRow {
  id: number;
  name: string;
  description: string | null;
  imageUrl: string | null;
  active: boolean;
  serviceCount: number;
  createdAt: string;
}

export interface ServiceCategoryPayload {
  name: string;
  description?: string;
  imageUrl?: string;
  active?: boolean;
}

export interface ServicePackageRow {
  id: number;
  name: string;
  description: string | null;
  price: number;
  durationMinutes: number | null;
  displayOrder: number;
  active: boolean;
}

export interface ServiceRow {
  id: number;
  serviceId: string;
  serviceName: string;
  aboutService: string;
  useCases: string[];
  traditionalSpecific: string[];
  droneSpecific: string[];
  serviceImage: string | null;
  photos: string[];
  categoryId?: number | null;
  category: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  packages?: ServicePackageRow[];
}

export interface ServicePayload {
  serviceName: string;
  serviceId: string;
  aboutService: string;
  useCases: string[];
  traditionalSpecific: string[];
  droneSpecific: string[];
  categoryId?: number | null;
  category?: string;
}

export interface ServiceStats {
  totalServices: number;
  activeServices: number;
  totalBookings: number;
  categories: number;
}

export interface PackageUpsertPayload {
  name: string;
  description?: string;
  price: number;
  durationMinutes?: number;
  displayOrder?: number;
  active?: boolean;
}

// --- Service Category APIs ---

export const getAllServiceCategoriesAdmin = async (): Promise<ServiceCategoryRow[]> => {
  const res = await api.get("v1/service-categories/admin/all");
  return res.data?.data ?? [];
};

export const getActiveServiceCategories = async (): Promise<ServiceCategoryRow[]> => {
  const res = await api.get("v1/service-categories");
  return res.data?.data ?? [];
};

export const createServiceCategory = async (
  payload: ServiceCategoryPayload,
  image?: File | null
): Promise<ServiceCategoryRow> => {
  if (image) {
    const formData = new FormData();
    formData.append("data", JSON.stringify(payload));
    formData.append("image", image);
    const res = await api.post("v1/service-categories", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data;
  }
  const res = await api.post("v1/service-categories", payload);
  return res.data?.data;
};

export const updateServiceCategory = async (
  id: number,
  payload: Partial<ServiceCategoryPayload>,
  image?: File | null
): Promise<ServiceCategoryRow> => {
  if (image) {
    const formData = new FormData();
    formData.append("data", JSON.stringify(payload));
    formData.append("image", image);
    const res = await api.patch(`v1/service-categories/${id}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return res.data?.data;
  }
  const res = await api.patch(`v1/service-categories/${id}`, payload);
  return res.data?.data;
};

export const deleteServiceCategory = async (id: number) => {
  const res = await api.delete(`v1/service-categories/${id}`);
  return res.data;
};

// --- Service APIs ---

export const getAllServices = async (): Promise<ServiceRow[]> => {
  const res = await api.get("v1/services");
  return res.data?.data ?? [];
};

export const getServiceById = async (id: string): Promise<ServiceRow | null> => {
  const res = await api.get(`v1/services/${id}`);
  return res.data?.data ?? null;
};

export const createService = async (
  payload: ServicePayload,
  serviceImage?: File | null,
  photos?: File[]
) => {
  const formData = new FormData();
  formData.append("data", JSON.stringify(payload));
  if (serviceImage) formData.append("serviceImage", serviceImage);
  if (photos) photos.forEach((p) => formData.append("photos", p));

  const res = await api.post("v1/services", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const updateService = async (
  id: string,
  payload: ServicePayload,
  serviceImage?: File | null,
  photos?: File[]
) => {
  const formData = new FormData();
  formData.append("data", JSON.stringify(payload));
  if (serviceImage) formData.append("serviceImage", serviceImage);
  if (photos) photos.forEach((p) => formData.append("photos", p));

  const res = await api.put(`v1/services/${id}`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const deleteService = async (id: number) => {
  const res = await api.delete(`v1/services/${id}`);
  return res.data;
};

export const getServiceStats = async (): Promise<ServiceStats> => {
  const res = await api.get("v1/services/stats");
  return res.data?.data ?? { totalServices: 0, activeServices: 0, totalBookings: 0, categories: 0 };
};

export const getArchivedServices = async (): Promise<ServiceRow[]> => {
  const res = await api.get("v1/services/archived");
  return res.data?.data ?? [];
};

export const restoreService = async (id: number) => {
  const res = await api.patch(`v1/services/${id}/restore`);
  return res.data;
};

export const permanentlyDeleteService = async (id: number) => {
  const res = await api.delete(`v1/services/${id}/permanent`);
  return res.data;
};

export const importServices = async (file: File) => {
  const formData = new FormData();
  formData.append("file", file);
  const res = await api.post("v1/services/import", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data;
};

export const downloadServiceImportTemplate = async () => {
  const res = await api.get("v1/services/import/download-template?type=csv", {
    responseType: "blob",
  });
  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", "service_import_template.csv");
  document.body.appendChild(link);
  link.click();
  link.remove();
};

export const exportServices = async (exportType: "EXCEL" | "PDF" | "CSV", serviceIds?: string[]) => {
  const res = await api.post(
    "v1/services/export",
    { exportType, serviceIds: serviceIds && serviceIds.length > 0 ? serviceIds : undefined },
    { responseType: "blob" }
  );

  const extensionMap: Record<string, string> = {
    EXCEL: "xlsx",
    PDF: "pdf",
    CSV: "csv",
  };

  const contentDisposition = res.headers["content-disposition"] as string | undefined;
  const match = contentDisposition?.match(/filename="?([^"]+)"?/);
  const filename = match?.[1] ?? `services_report.${extensionMap[exportType]}`;

  const url = window.URL.createObjectURL(new Blob([res.data]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
};


// packages
export const getServicePackagesAdmin = async (serviceId: number | string,includeInactive = true): Promise<ServicePackageRow[]> => {
  const res = await api.get(`v1/services/${serviceId}/packages`, {params: { includeInactive },});
  return res.data?.data ?? [];
};

export const createServicePackage = async ( serviceId: number | string, payload: PackageUpsertPayload): Promise<ServicePackageRow> => {
  const res = await api.post(`v1/services/${serviceId}/packages`, payload);
  return res.data?.data;
};

export const updateServicePackage = async ( serviceId: number | string, packageId: number, payload: Partial<PackageUpsertPayload>): Promise<ServicePackageRow> => {
  const res = await api.patch(`v1/services/${serviceId}/packages/${packageId}`, payload);
  return res.data?.data;
};

export const deleteServicePackage = async (serviceId: number | string, packageId: number) => {
  const res = await api.delete(`v1/services/${serviceId}/packages/${packageId}`);
  return res.data;
};