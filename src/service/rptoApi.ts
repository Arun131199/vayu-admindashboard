import api from "./api";

/** A training centre. Every RPC batch belongs to one, and customers pick one in the app. */
export interface Rpto {
  id: number;
  name: string;
  approvalNumber?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  phone?: string | null;
  imageUrl?: string | null;
  /** Google Maps link; latitude and longitude are read from it. */
  mapUrl?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  fee: number;
  /** Null: the app offers full payment only. */
  initialAmount?: number | null;
  active: boolean;
  mainRpto: boolean;
}

export type RptoInput = Omit<Rpto, "id" | "imageUrl" | "mainRpto"> & { removeImage?: boolean };

const BASE = "admin/rpc/rptos";
const MULTIPART = { headers: { "Content-Type": "multipart/form-data" } };

const toForm = (body: RptoInput, image: File | null) => {
  const form = new FormData();
  form.append("data", JSON.stringify(body));
  if (image) form.append("image", image);
  return form;
};

export const getRptos = async (): Promise<Rpto[]> => {
  const res = await api.get(BASE);
  return res.data?.data ?? [];
};

export const createRpto = async (body: RptoInput, image: File | null): Promise<Rpto> => {
  const res = await api.post(BASE, toForm(body, image), MULTIPART);
  return res.data?.data;
};

export const updateRpto = async (id: number, body: RptoInput, image: File | null): Promise<Rpto> => {
  const res = await api.put(`${BASE}/${id}`, toForm(body, image), MULTIPART);
  return res.data?.data;
};

export const setRptoActive = async (id: number, active: boolean): Promise<Rpto> => {
  const res = await api.patch(`${BASE}/${id}/active`, null, { params: { active } });
  return res.data?.data;
};

export const deleteRpto = async (id: number): Promise<void> => {
  await api.delete(`${BASE}/${id}`);
};

export const rupees = (value?: number | null) => `₹${Number(value ?? 0).toLocaleString("en-IN")}`;

/** The place behind a Google Maps link. The backend opens it, because short links hide the location. */
export const findMapLocation = async (url: string): Promise<{ latitude: number; longitude: number }> => {
  const res = await api.get(`${BASE}/map-location`, { params: { url } });
  return res.data?.data;
};
