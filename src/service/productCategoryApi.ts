import { errorText } from "../utils/friendlyError";
import api from "./api";

export interface ProductCategory {
  id: number;
  code: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  icon: string | null;
  displayOrder: number | null;
  active: boolean;
  productCount: number;
  createdAt: string | null;
}

export interface ProductCategoryInput {
  name: string;
  description?: string;
  icon?: string;
  displayOrder?: number;
  active?: boolean;
  removeImage?: boolean;
}

const toForm = (body: ProductCategoryInput, image?: File | null) => {
  const form = new FormData();
  form.append("data", JSON.stringify(body));
  if (image) form.append("image", image);
  return form;
};

/** all = true -> hidden categories um varum (admin). */
export const getProductCategories = async (all = true): Promise<ProductCategory[]> => {
  const res = await api.get("v1/product-categories", { params: { all } });
  return res.data?.data ?? [];
};

export const createProductCategory = async (body: ProductCategoryInput, image?: File | null): Promise<ProductCategory> => {
  const res = await api.post("v1/product-categories", toForm(body, image), {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data?.data;
};

export const updateProductCategory = async (id: number, body: ProductCategoryInput, image?: File | null): Promise<ProductCategory> => {
  const res = await api.put(`v1/product-categories/${id}`, toForm(body, image), {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return res.data?.data;
};

export const deleteProductCategory = async (id: number): Promise<void> => {
  await api.delete(`v1/product-categories/${id}`);
};

/** axios error la irundhu backend message edukka. */
export const apiError = (e: unknown, fallback = "Something went wrong") => {
  const err = e as { response?: { data?: { message?: string } } };
  return errorText(err, fallback);
};