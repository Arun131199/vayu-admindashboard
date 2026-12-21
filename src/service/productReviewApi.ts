import api from "./api";

export interface ReviewMedia {
  url: string;
  mediaType: "IMAGE" | "VIDEO";
}

export interface ProductReviewRow {
  id: number;
  userId: number;
  userName: string;
  userEmail?: string | null;
  rating: number;
  review?: string | null;
  adminReply?: string | null;
  adminRepliedAt?: string | null;
  verified: boolean;
  visible: boolean;
  createdAt: string;
  productId: number;
  productName: string;
  productImage?: string | null;
  media: ReviewMedia[];
  orderId?: number | null;
}

export const getAllProductReviews = async (productId?: number): Promise<ProductReviewRow[]> => {
  const res = await api.get("v1/admin/product-reviews", { params: productId ? { productId } : {} });
  return res.data?.data ?? [];
};

/** A blank reply removes it. */
export const replyToReview = async (id: number, reply: string): Promise<ProductReviewRow> => {
  const res = await api.put(`v1/admin/product-reviews/${id}/reply`, { reply });
  return res.data?.data;
};

export const setReviewVisible = async (id: number, visible: boolean): Promise<ProductReviewRow> => {
  const res = await api.patch(`v1/admin/product-reviews/${id}/visibility`, null, { params: { visible } });
  return res.data?.data;
};

export const deleteProductReview = async (id: number) => {
  await api.delete(`v1/admin/product-reviews/${id}`);
};
