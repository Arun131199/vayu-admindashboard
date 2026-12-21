import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { CalendarPlus, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import Button from "../../component/Buttons/Button";
import Modal from "../../component/Table/Modal";
import { useAuth } from "../../context/AuthContext";
import {
    createEvent,
    deleteEvent,
    getEventBookings,
    getEvents,
    getEventsConfig,
    setBookingStatus,
    setEventStatus,
    setEventsTab,
    updateEvent,
    type BookingStatus,
    type EventBooking,
    type EventCategory,
    type EventInput,
    type EventShow,
    type EventStatus,
} from "../../service/eventsApi";
import { getErrorMessage } from "../../utils/examApi";
import { hasPermission } from "../../utils/permissions";
import { confirmDialog } from "../../component/Popup/confirmDialog";

const INPUT_CLASS =
    "mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white";
const LABEL_CLASS = "block text-sm font-medium text-gray-700 dark:text-gray-200";
const TABLE_WRAP = "overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-900";
const THEAD = "bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400";
const EMPTY_BOX =
    "rounded-xl border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-300";
const ICON_BTN = "rounded-lg p-2 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800";

const CATEGORY_LABELS: Record<EventCategory, string> = {
    LIGHT_SHOW: "Drone Light Show",
    SWARM_DISPLAY: "Swarm Display",
    EXPO_DEMO: "Expo / Demo",
};

const BADGE_STYLES: Record<string, string> = {
    PUBLISHED: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    CONFIRMED: "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400",
    DRAFT: "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
    CLOSED: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400",
    CANCELLED: "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400",
    REQUESTED: "bg-yellow-100 text-yellow-700 dark:bg-yellow-500/15 dark:text-yellow-400",
};

type FormState = {
    title: string;
    subtitle: string;
    category: EventCategory;
    eventDate: string;
    slotTime: string;
    venue: string;
    city: string;
    startingPrice: string;
    bannerUrl: string;
    status: EventStatus;
};

const EMPTY_FORM: FormState = {
    title: "",
    subtitle: "",
    category: "LIGHT_SHOW",
    eventDate: "",
    slotTime: "07:30 PM",
    venue: "",
    city: "",
    startingPrice: "",
    bannerUrl: "",
    status: "PUBLISHED",
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const todayIso = () => {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

const formatEventDate = (value: string) => {
    if (!ISO_DATE.test(value)) return value;
    const [y, m, d] = value.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const isPast = (value: string) => ISO_DATE.test(value) && value < todayIso();

function Badge({ value }: { value: string }) {
    return (
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${BADGE_STYLES[value] ?? BADGE_STYLES.DRAFT}`}>
            {value}
        </span>
    );
}

export default function AdminEventsPage() {
    const { permissions } = useAuth();
    const canWrite = hasPermission(permissions, "EVENT", "WRITE");
    const canUpdate = hasPermission(permissions, "EVENT", "UPDATE");
    const canDelete = hasPermission(permissions, "EVENT", "DELETE");

    const [tabEnabled, setTabEnabled] = useState(false);
    const [liveCount, setLiveCount] = useState(0);
    const [events, setEvents] = useState<EventShow[]>([]);
    const [bookings, setBookings] = useState<EventBooking[]>([]);
    const [loading, setLoading] = useState(true);
    const [togglingTab, setTogglingTab] = useState(false);
    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState<number | null>(null);
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [saving, setSaving] = useState(false);

    const loadAll = useCallback(async () => {
        try {
            const [cfg, evs, bks] = await Promise.all([getEventsConfig(), getEvents(), getEventBookings()]);
            setTabEnabled(Boolean(cfg?.eventsTabEnabled));
            setLiveCount(cfg?.activeEventsCount ?? 0);
            setEvents(evs ?? []);
            setBookings(bks ?? []);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void loadAll();
    }, [loadAll]);

    const eventTitles = useMemo(() => new Map(events.map((ev) => [ev.id, ev.title])), [events]);

    const handleToggleTab = async () => {
        setTogglingTab(true);
        try {
            const res = await setEventsTab(!tabEnabled);
            setTabEnabled(Boolean(res?.eventsTabEnabled));
            toast.success(res?.eventsTabEnabled ? "Events tab turned on" : "Events tab turned off");
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setTogglingTab(false);
        }
    };

    const openCreate = () => {
        setEditingId(null);
        setForm(EMPTY_FORM);
        setModalOpen(true);
    };

    const openEdit = (ev: EventShow) => {
        setEditingId(ev.id);
        setForm({
            title: ev.title,
            subtitle: ev.subtitle ?? "",
            category: ev.category,
            // Older events may hold free text such as "28 Dec 2026"; the date picker needs yyyy-MM-dd.
            eventDate: ISO_DATE.test(ev.eventDate) ? ev.eventDate : "",
            slotTime: ev.slotTime,
            venue: ev.venue,
            city: ev.city ?? "",
            startingPrice: ev.startingPrice != null ? String(ev.startingPrice) : "",
            bannerUrl: ev.bannerUrl ?? "",
            status: ev.active ? ev.status : "CLOSED",
        });
        setModalOpen(true);
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        const payload: EventInput = {
            title: form.title.trim(),
            subtitle: form.subtitle.trim() || null,
            category: form.category,
            eventDate: form.eventDate,
            slotTime: form.slotTime.trim(),
            venue: form.venue.trim(),
            city: form.city.trim() || null,
            startingPrice: form.startingPrice.trim() ? Number(form.startingPrice) : null,
            bannerUrl: form.bannerUrl.trim() || null,
            status: form.status,
            active: form.status !== "CLOSED",
        };
        setSaving(true);
        try {
            if (editingId !== null) await updateEvent(editingId, payload);
            else await createEvent(payload);
            toast.success(editingId !== null ? "Event updated" : "Event created");
            setModalOpen(false);
            await loadAll();
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleOpenClose = async (ev: EventShow) => {
        const reopen = ev.status === "CLOSED" || !ev.active;
        try {
            await setEventStatus(ev.id, reopen ? "PUBLISHED" : "CLOSED", reopen);
            toast.success(reopen ? "Event published" : "Event closed");
            await loadAll();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const handleDelete = async (ev: EventShow) => {
        if (!(await confirmDialog({ title: "Delete?", message: `Delete event "${ev.title}"?`, type: "danger", confirmText: "Delete" }))) return;
        try {
            await deleteEvent(ev.id);
            toast.success("Event deleted");
            await loadAll();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const handleBookingStatus = async (bk: EventBooking, status: BookingStatus) => {
        if (status === "CANCELLED" && !(await confirmDialog({ title: "Cancel booking?", message: `Cancel booking ${bk.bookingCode}?`, type: "danger", confirmText: "Cancel booking", cancelText: "Keep" }))) return;
        try {
            await setBookingStatus(bk.id, status);
            toast.success(status === "CONFIRMED" ? "Booking confirmed" : "Booking cancelled");
            await loadAll();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const tabNote = !tabEnabled
        ? "Hidden. Turn it on to show the Events tab."
        : liveCount > 0
            ? `Shown now, with ${liveCount} live event${liveCount === 1 ? "" : "s"}.`
            : "Turned on, but the app hides the tab until at least one event is published with a date that has not passed.";

    return (
        <main className="space-y-6">
            <section className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold dark:text-white">App Events</h1>
                    <p className="text-sm text-gray-500 dark:text-gray-300">
                        Special drone events shown in the customer app&apos;s Events tab.
                    </p>
                </div>
                {canWrite && <Button buttonText="Add Event" icon={CalendarPlus} varient="primary" onClick={openCreate} />}
            </section>

            <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-700 dark:bg-gray-900">
                <div>
                    <h2 className="font-semibold text-gray-900 dark:text-white">Events tab in the customer app</h2>
                    <p className="mt-1 text-sm text-gray-500 dark:text-gray-300">
                        {tabNote} Open apps pick up a change within a minute.
                    </p>
                </div>
                <button
                    type="button"
                    role="switch"
                    aria-checked={tabEnabled}
                    aria-label="Show Events tab in the app"
                    disabled={!canUpdate || togglingTab || loading}
                    onClick={handleToggleTab}
                    title={canUpdate ? undefined : "You need the App Events update permission"}
                    className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50 ${tabEnabled ? "bg-green-500" : "bg-gray-300 dark:bg-gray-600"}`}
                >
                    <span
                        className={`absolute left-1 top-1 h-5 w-5 rounded-full bg-white shadow transition-transform ${tabEnabled ? "translate-x-5" : ""}`}
                    />
                </button>
            </section>

            <section className="space-y-3">
                <h2 className="font-semibold text-gray-900 dark:text-white">Events ({events.length})</h2>
                {loading ? (
                    <p className="text-sm text-gray-500 dark:text-gray-300">Loading events...</p>
                ) : events.length === 0 ? (
                    <div className={EMPTY_BOX}>No events yet. Add one to show it in the app.</div>
                ) : (
                    <div className={TABLE_WRAP}>
                        <table className="w-full text-left text-sm">
                            <thead className={THEAD}>
                                <tr>
                                    <th className="px-4 py-3">Event</th>
                                    <th className="px-4 py-3">Date / Time</th>
                                    <th className="px-4 py-3">Venue</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {events.map((ev) => {
                                    const closed = ev.status === "CLOSED" || !ev.active;
                                    return (
                                        <tr key={ev.id} className="dark:text-gray-200">
                                            <td className="px-4 py-3">
                                                <p className="font-semibold text-gray-900 dark:text-white">{ev.title}</p>
                                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                                    {CATEGORY_LABELS[ev.category] ?? ev.category}
                                                    {ev.startingPrice
                                                        ? ` · From ₹${Number(ev.startingPrice).toLocaleString("en-IN")}`
                                                        : ""}
                                                </p>
                                            </td>
                                            <td className="px-4 py-3">
                                                {formatEventDate(ev.eventDate)} · {ev.slotTime}
                                                {isPast(ev.eventDate) && (
                                                    <p className="text-xs text-red-600">Date passed, hidden in app</p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3">
                                                {ev.venue}
                                                {ev.city ? `, ${ev.city}` : ""}
                                            </td>
                                            <td className="px-4 py-3">
                                                <Badge value={closed ? "CLOSED" : ev.status} />
                                            </td>
                                            <td className="px-4 py-3">
                                                <div className="flex items-center justify-end gap-1">
                                                    {canUpdate && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleOpenClose(ev)}
                                                                className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
                                                            >
                                                                {closed ? "Publish" : "Close"}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => openEdit(ev)}
                                                                className={`${ICON_BTN} hover:text-blue-600`}
                                                                title="Edit event"
                                                            >
                                                                <Pencil size={15} />
                                                            </button>
                                                        </>
                                                    )}
                                                    {canDelete && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(ev)}
                                                            className={`${ICON_BTN} hover:text-red-600`}
                                                            title="Delete event"
                                                        >
                                                            <Trash2 size={15} />
                                                        </button>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            <section className="space-y-3">
                <h2 className="font-semibold text-gray-900 dark:text-white">Bookings ({bookings.length})</h2>
                {loading ? null : bookings.length === 0 ? (
                    <div className={EMPTY_BOX}>No bookings yet.</div>
                ) : (
                    <div className={TABLE_WRAP}>
                        <table className="w-full text-left text-sm">
                            <thead className={THEAD}>
                                <tr>
                                    <th className="px-4 py-3">Booking</th>
                                    <th className="px-4 py-3">Customer</th>
                                    <th className="px-4 py-3">Event</th>
                                    <th className="px-4 py-3">Venue / Notes</th>
                                    <th className="px-4 py-3">Status</th>
                                    <th className="px-4 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                                {bookings.map((bk) => (
                                    <tr key={bk.id} className="dark:text-gray-200">
                                        <td className="px-4 py-3 font-mono text-xs">{bk.bookingCode}</td>
                                        <td className="px-4 py-3">
                                            <p className="font-medium text-gray-900 dark:text-white">{bk.fullName}</p>
                                            <a href={`tel:${bk.mobileNumber}`} className="text-xs text-blue-600">
                                                {bk.mobileNumber}
                                            </a>
                                            {bk.email && <p className="text-xs text-gray-500 dark:text-gray-400">{bk.email}</p>}
                                        </td>
                                        <td className="px-4 py-3">
                                            <p>{eventTitles.get(bk.eventId) ?? `Event #${bk.eventId}`}</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                {bk.eventDate ? formatEventDate(bk.eventDate) : ""}
                                                {bk.slotTime ? ` · ${bk.slotTime}` : ""}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3">
                                            <p>{bk.venue ?? "-"}</p>
                                            {bk.notes && <p className="text-xs text-gray-500 dark:text-gray-400">{bk.notes}</p>}
                                        </td>
                                        <td className="px-4 py-3">
                                            <Badge value={bk.status} />
                                        </td>
                                        <td className="px-4 py-3">
                                            {canUpdate && bk.status === "REQUESTED" && (
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleBookingStatus(bk, "CONFIRMED")}
                                                        className="rounded-lg bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700"
                                                    >
                                                        Confirm
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleBookingStatus(bk, "CANCELLED")}
                                                        className="rounded-lg border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 dark:border-red-500/40 dark:hover:bg-red-500/10"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            <Modal
                open={modalOpen}
                title={editingId !== null ? "Edit Event" : "Add Event"}
                onClose={() => setModalOpen(false)}
                size="lg"
            >
                <form onSubmit={handleSave} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <label className={`${LABEL_CLASS} sm:col-span-2`}>
                        Title *
                        <input
                            required
                            maxLength={150}
                            value={form.title}
                            onChange={(e) => setForm({ ...form, title: e.target.value })}
                            placeholder="e.g. Marina Drone Light Show"
                            className={INPUT_CLASS}
                        />
                    </label>
                    <label className={`${LABEL_CLASS} sm:col-span-2`}>
                        Highlights
                        <input
                            maxLength={250}
                            value={form.subtitle}
                            onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
                            placeholder="Short line shown under the title"
                            className={INPUT_CLASS}
                        />
                    </label>
                    <label className={LABEL_CLASS}>
                        Category *
                        <select
                            value={form.category}
                            onChange={(e) => setForm({ ...form, category: e.target.value as EventCategory })}
                            className={INPUT_CLASS}
                        >
                            {Object.entries(CATEGORY_LABELS).map(([key, label]) => (
                                <option key={key} value={key}>
                                    {label}
                                </option>
                            ))}
                        </select>
                    </label>
                    <label className={LABEL_CLASS}>
                        Status *
                        <select
                            value={form.status}
                            onChange={(e) => setForm({ ...form, status: e.target.value as EventStatus })}
                            className={INPUT_CLASS}
                        >
                            <option value="PUBLISHED">Published (shown in app)</option>
                            <option value="DRAFT">Draft (hidden)</option>
                            <option value="CLOSED">Closed (hidden)</option>
                        </select>
                    </label>
                    <label className={LABEL_CLASS}>
                        Event Date *
                        <input
                            required
                            type="date"
                            min={editingId === null ? todayIso() : undefined}
                            value={form.eventDate}
                            onChange={(e) => setForm({ ...form, eventDate: e.target.value })}
                            className={INPUT_CLASS}
                        />
                    </label>
                    <label className={LABEL_CLASS}>
                        Time *
                        <input
                            required
                            maxLength={40}
                            value={form.slotTime}
                            onChange={(e) => setForm({ ...form, slotTime: e.target.value })}
                            placeholder="e.g. 07:30 PM"
                            className={INPUT_CLASS}
                        />
                    </label>
                    <label className={LABEL_CLASS}>
                        Venue *
                        <input
                            required
                            maxLength={200}
                            value={form.venue}
                            onChange={(e) => setForm({ ...form, venue: e.target.value })}
                            placeholder="e.g. Marina Beach"
                            className={INPUT_CLASS}
                        />
                    </label>
                    <label className={LABEL_CLASS}>
                        City
                        <input
                            maxLength={100}
                            value={form.city}
                            onChange={(e) => setForm({ ...form, city: e.target.value })}
                            placeholder="e.g. Chennai"
                            className={INPUT_CLASS}
                        />
                    </label>
                    <label className={LABEL_CLASS}>
                        Starting Price (₹)
                        <input
                            type="number"
                            min={0}
                            value={form.startingPrice}
                            onChange={(e) => setForm({ ...form, startingPrice: e.target.value })}
                            placeholder="Optional"
                            className={INPUT_CLASS}
                        />
                    </label>
                    <label className={LABEL_CLASS}>
                        Banner Image URL
                        <input
                            type="url"
                            maxLength={1000}
                            value={form.bannerUrl}
                            onChange={(e) => setForm({ ...form, bannerUrl: e.target.value })}
                            placeholder="https://..."
                            className={INPUT_CLASS}
                        />
                    </label>
                    <div className="flex justify-end gap-2 sm:col-span-2">
                        <Button buttonText="Cancel" varient="secondary" onClick={() => setModalOpen(false)} />
                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-lg bg-yellow-500 px-4 py-2 text-sm font-semibold text-black disabled:opacity-50"
                        >
                            {saving ? "Saving..." : "Save"}
                        </button>
                    </div>
                </form>
            </Modal>
        </main>
    );
}
