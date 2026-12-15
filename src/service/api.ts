import axios, { AxiosError } from "axios";
import { handleSessionExpired } from "../utils/friendlyError";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    // Some endpoints answer 200 with success:false. For anything that changes data that is a
    // failure, so it must not reach the page's "saved" popup.
    const method = (response.config.method ?? "get").toLowerCase();
    const url = response.config.url ?? "";
    if (method !== "get" && response.data?.success === false && !/search|auth\//.test(url)) {
      const status = response.data.statusCode ?? response.status;
      return Promise.reject(
        new AxiosError(response.data.message, AxiosError.ERR_BAD_RESPONSE, response.config, response.request, { ...response, status })
      );
    }
    return response;
  },
  async (error) => {
    // Downloads ask for a blob, so their error body arrives as a blob too.
    const body = error?.response?.data;
    if (body instanceof Blob) {
      try {
        error.response.data = JSON.parse(await body.text());
      } catch {
        error.response.data = {};
      }
    }
    if (error?.response?.status === 401 && !/auth\/login/.test(error.config?.url ?? "")) {
      handleSessionExpired();
    }
    return Promise.reject(error);
  }
);

export default api;
