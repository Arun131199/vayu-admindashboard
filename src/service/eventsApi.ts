import { request } from "../utils/examApi";

export type EventCategory = "LIGHT_SHOW" | "SWARM_DISPLAY" | "EXPO_DEMO";
export type EventStatus = "DRAFT" | "PUBLISHED" | "CLOSED";
export type BookingStatus = "REQUESTED" | "CONFIRMED" | "CANCELLED";

export interface EventShow {
    id: number;
    title: string;
    subtitle: string | null;
    category: EventCategory;
    /** yyyy-MM-dd for events made in the dashboard; older events may hold other text. */
    eventDate: string;
    slotTime: string;
    venue: string;
    city: string | null;
    startingPrice: number | null;
    bannerUrl: string | null;
    status: EventStatus;
    active: boolean;
}

export interface EventInput {
    title: string;
    subtitle: string | null;
    category: EventCategory;
    eventDate: string;
    slotTime: string;
    venue: string;
    city: string | null;
    startingPrice: number | null;
    bannerUrl: string | null;
    status: EventStatus;
    active: boolean;
}

export interface EventBooking {
    id: number;
    bookingCode: string;
    eventId: number;
    userId: number | null;
    fullName: string;
    email: string | null;
    mobileNumber: string;
    eventDate: string | null;
    slotTime: string | null;
    venue: string | null;
    notes: string | null;
    status: BookingStatus;
    createdAt: string | null;
}

export interface EventsConfig {
    eventsTabEnabled: boolean;
    activeEventsCount: number;
}

const PATH = "/v1/admin/events";

export const getEventsConfig = () => request<EventsConfig>("/v1/app-config");

export const setEventsTab = (enabled: boolean) =>
    request<{ eventsTabEnabled: boolean }>(`${PATH}/tab?enabled=${enabled}`, { method: "PUT" });

export const getEvents = () => request<EventShow[]>(PATH);

export const createEvent = (body: EventInput) =>
    request<EventShow>(PATH, { method: "POST", body: JSON.stringify(body) });

export const updateEvent = (id: number, body: EventInput) =>
    request<EventShow>(`${PATH}/${id}`, { method: "PUT", body: JSON.stringify(body) });

export const setEventStatus = (id: number, status: EventStatus, active: boolean) =>
    request<EventShow>(`${PATH}/${id}/status?status=${status}&active=${active}`, { method: "PATCH" });

export const deleteEvent = (id: number) => request<void>(`${PATH}/${id}`, { method: "DELETE" });

export const getEventBookings = () => request<EventBooking[]>(`${PATH}/bookings`);

export const setBookingStatus = (id: number, status: BookingStatus) =>
    request<EventBooking>(`${PATH}/bookings/${id}/status?status=${status}`, { method: "PATCH" });
