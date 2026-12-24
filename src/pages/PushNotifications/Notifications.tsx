import { reportLoadError } from "../../utils/friendlyError";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import AllInputFields from "../../component/AllInputFields/AllInputFields";
import Table from "../../component/Table/Table";
import type { ColumnDef } from "../../component/Table/tableTypes";
import { formatDateTime, getErrorMessage } from "../../utils/examApi";
import {
    SEGMENTS,
    broadcastOffer,
    getAudience,
    getNotificationHistory,
    sendNotification,
    type AudienceUser,
    type NotificationHistoryItem,
    type NotificationSegment,
} from "../../utils/notificationApi";
import ConfirmationPopup from "../../component/Popup/ConfirmationPopup";
import { hasPermission } from "../../utils/permissions";
import { archiveRecords, getArchivedIds, restoreRecord } from "../../service/archiveApi";
import { defaultTableActionFeatures } from "../../utils/tableDataProps";
import { confirmDialog } from "../../component/Popup/confirmDialog";

const AGE_OPTIONS = [
    { value: 0, label: "Any time" },
    { value: 1, label: "More than 1 hour ago" },
    { value: 6, label: "More than 6 hours ago" },
    { value: 24, label: "More than 24 hours ago" },
    { value: 48, label: "More than 48 hours ago" },
];

/** Same names as utils/pushTargets.js in the customer app. */
const TARGET_SCREENS = [
    {
        group: "Main screens",
        screens: [
            { value: "MainTabs", label: "Home" },
            { value: "Store", label: "Store (products)" },
            { value: "Service", label: "Services" },
            { value: "Courses", label: "Courses" },
            { value: "Jobs", label: "Jobs" },
            { value: "Events", label: "Events" },
        ],
    },
    {
        group: "Offers and booking",
        screens: [
            { value: "TestIntro", label: "Test (win a coupon)" },
            { value: "MyCoupons", label: "My coupons" },
            { value: "ReferFriend", label: "Refer a friend" },
            { value: "BookAppointment", label: "Book appointment" },
            { value: "Repair", label: "Drone repair" },
            { value: "BusinessHub", label: "Business hub" },
        ],
    },
    {
        group: "Customer's own pages",
        screens: [
            { value: "Cart", label: "Cart" },
            { value: "MyWishList", label: "Wishlist" },
            { value: "TrackOrders", label: "My orders" },
            { value: "MyBookings", label: "My service bookings" },
            { value: "MyCourses", label: "My courses" },
            { value: "MyJobApplications", label: "My job applications" },
            { value: "Profile", label: "Profile" },
        ],
    },
    {
        group: "Help",
        screens: [
            { value: "Support", label: "Support" },
            { value: "RateMyApp", label: "Rate the app" },
        ],
    },
];

const GROUPS = ["Cart", "Wishlist", "Pending payment"];

export default function PushNotifications() {
    const { permissions } = useAuth();
    const canWrite = hasPermission(permissions, "NOTIFICATION", "SEND");
    const [segment, setSegment] = useState<NotificationSegment>("CART_PRODUCTS");
    const [imageUrl, setImageUrl] = useState<string>("");
    const [minAgeHours, setMinAgeHours] = useState<number>(0);
    const [audience, setAudience] = useState<AudienceUser[]>([]);
    const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
    const [title, setTitle] = useState<string>(SEGMENTS[0].title);
    const [body, setBody] = useState<string>(SEGMENTS[0].body);
    const [force, setForce] = useState<boolean>(false);
    const [loading, setLoading] = useState<boolean>(false);
    const [sending, setSending] = useState<boolean>(false);
    const [history, setHistory] = useState<NotificationHistoryItem[]>([]);
    const [popup, setPopup] = useState<boolean>(false);
    const [offerTitle, setOfferTitle] = useState<string>("");
    const [offerBody, setOfferBody] = useState<string>("");
    const [offerImageUrl, setOfferImageUrl] = useState<string>("");
    const [offerTarget, setOfferTarget] = useState<string>("MainTabs");
    const [broadcasting, setBroadcasting] = useState<boolean>(false);

    const loadAudience = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getAudience(segment, minAgeHours);
            setAudience(data ?? []);
            setSelectedIds(new Set());
        } catch (error) {
            console.error(error);
            toast.error(getErrorMessage(error));
        } finally {
            setLoading(false);
        }
    }, [segment, minAgeHours]);

    const loadHistory = useCallback(async () => {
        try {
            const data = await getNotificationHistory();
            setHistory(data ?? []);
        } catch (error) {
            console.error(error);
            toast.error(getErrorMessage(error));
        }
    }, []);

    useEffect(() => {
        loadAudience();
    }, [loadAudience]);

    useEffect(() => {
        loadHistory();
    }, [loadHistory]);

    // Archive only hides history rows from this list; sent notifications are not affected.
    const [historyView, setHistoryView] = useState<"live" | "archived">("live");
    const [archivedHistoryIds, setArchivedHistoryIds] = useState<Set<number>>(new Set());

    const loadArchivedHistoryIds = useCallback(async () => {
        try {
            const ids = await getArchivedIds("NOTIFICATION");
            setArchivedHistoryIds(new Set(ids));
        } catch (error) {
            reportLoadError(error, "Archived records could not be loaded. Please refresh and try again");
        }
    }, []);

    useEffect(() => {
        loadArchivedHistoryIds();
    }, [loadArchivedHistoryIds]);

    const visibleHistory = useMemo(
        () => history.filter((h) => (historyView === "archived") === archivedHistoryIds.has(h.id)),
        [history, archivedHistoryIds, historyView]
    );

    const handleArchiveHistory = async (rows: NotificationHistoryItem[]) => {
        await archiveRecords("NOTIFICATION", rows.map((r) => r.id));
        await loadArchivedHistoryIds();
    };

    const handleRestoreHistory = async (row: NotificationHistoryItem) => {
        try {
            await restoreRecord("NOTIFICATION", row.id);
            toast.success("Notification restored to history");
            await loadArchivedHistoryIds();
        } catch (error) {
            toast.error(getErrorMessage(error));
        }
    };

    const handleSegmentChange = (value: NotificationSegment) => {
        setSegment(value);
        const option = SEGMENTS.find((item) => item.value === value);
        if (option) {
            setTitle(option.title);
            setBody(option.body);
        }
    };

    const toggleUser = useCallback((userId: number) => {
        setSelectedIds((prev) => {
            const next = new Set(prev);
            if (next.has(userId)) {
                next.delete(userId);
            } else {
                next.add(userId);
            }
            return next;
        });
    }, []);

    const handleSend = async () => {
        if (!title.trim() || !body.trim()) {
            toast.error("Title and message rendum venum");
            return;
        }
        const targetIds = selectedIds.size > 0 ? Array.from(selectedIds) : audience.map((user) => user.userId);
        if (targetIds.length === 0) {
            toast.error("Intha segment la users illa");
            return;
        }
        const confirmed = await confirmDialog({ title: "Send notification?", message: `This notification will be sent to ${targetIds.length} user(s).`, type: "warning", confirmText: "Send" });
        if (!confirmed) return;

        setSending(true);
        try {
            const result = await sendNotification({
                segment,
                userIds: targetIds,
                title: title.trim(),
                body: body.trim(),
                imageUrl: imageUrl.trim() || null,
                minAgeHours,
                force,
            });
            const summary = `${result.queued} queued · ${result.skippedNoToken} no push token · ${result.skippedCooldown} recently notified`;
            if (result.queued > 0) {
                toast.success(summary);
            } else {
                toast.warning(
                    `Nothing was sent. ${summary}. ` +
                    (result.skippedCooldown > 0
                        ? "Tick \"Ignore 24h cooldown\" to send again to users notified recently."
                        : "These users haven't turned on notifications in the app.")
                );
            }
            await Promise.all([loadAudience(), loadHistory()]);
        } catch (error) {
            console.error(error);
            toast.error(getErrorMessage(error));
        } finally {
            setSending(false);
        }
    };

    const audienceColumns = useMemo<ColumnDef<AudienceUser>[]>(
        () => [
            {
                key: "select",
                header: "Select",
                accessor: "userId",
                cell: (row) => (
                    <input
                        type="checkbox"
                        disabled={!canWrite}
                        checked={selectedIds.has(row.userId)}
                        onChange={() => toggleUser(row.userId)}
                    />
                ),
            },
            { key: "name", header: "Name", accessor: "name", sortable: true },
            {
                key: "mobile",
                header: "Mobile",
                accessor: "mobile",
                cell: (row) => <span className="whitespace-nowrap">{row.mobile ?? "-"}</span>,
            },
            {
                key: "email",
                header: "Email",
                accessor: "email",
                cell: (row) => <span>{row.email ?? "-"}</span>,
            },
            {
                key: "items",
                header: "Items",
                accessor: "itemsSummary",
                cell: (row) => <span className="text-sm">{row.itemsSummary}</span>,
            },
            {
                key: "since",
                header: "Since",
                accessor: "since",
                sortable: true,
                cell: (row) => <span className="whitespace-nowrap">{formatDateTime(row.since)}</span>,
            },
            {
                key: "lastNotified",
                header: "Last notified",
                accessor: "lastNotifiedAt",
                cell: (row) => <span className="whitespace-nowrap">{formatDateTime(row.lastNotifiedAt)}</span>,
            },
            {
                key: "push",
                header: "Push",
                accessor: "hasPushToken",
                cell: (row) => (
                    <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${row.hasPushToken ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                            }`}
                    >
                        {row.hasPushToken ? "Enabled" : "No token"}
                    </span>
                ),
            },
        ],
        [canWrite, selectedIds, toggleUser]
    );

    const historyColumns = useMemo<ColumnDef<NotificationHistoryItem>[]>(
        () => [
            {
                key: "time",
                header: "Sent at",
                accessor: "createdAt",
                sortable: true,
                cell: (row) => <span className="whitespace-nowrap">{formatDateTime(row.createdAt)}</span>,
            },
            { key: "user", header: "User", accessor: "userName" },
            { key: "segment", header: "Segment", accessor: "segment" },
            { key: "title", header: "Title", accessor: "title" },
            { key: "by", header: "Sent by", accessor: "sentBy" },
        ],
        []
    );

    const handleBroadcast = async () => {
        if (!offerTitle.trim() || !offerBody.trim()) {
            toast.error("Offer title and message rendum venum");
            return;
        }
        if (offerImageUrl.trim() && !offerImageUrl.trim().startsWith("https://")) {
            toast.error("Image URL https:// la start aaganum");
            return;
        }
        setPopup(true);

        setBroadcasting(true);
        try {
            const res = await broadcastOffer({
                title: offerTitle.trim(),
                body: offerBody.trim(),
                imageUrl: offerImageUrl.trim() || null,
                targetScreen: offerTarget,
            });
            toast.success(res?.message || "Offer broadcast queued!");
            setOfferTitle("");
            setOfferBody("");
            setOfferImageUrl("");
            await loadHistory();
        } catch (error) {
            console.error(error);
            toast.error(getErrorMessage(error));
        } finally {
            setBroadcasting(false);
            setPopup(false);
        }
    };

    return (
        <main className="flex flex-col gap-6">
            <section className="flex flex-col gap-4 rounded-md border border-gray-200 bg-gray-100 p-4 shadow-xl">
                <h1 className="text-lg font-semibold">Targeted Notifications</h1>

                <div className="flex flex-wrap items-end gap-4">
                    <div className="flex flex-col gap-1">
                        <label htmlFor="segment" className="text-sm font-semibold">
                            Segment
                        </label>
                        <select
                            id="segment"
                            value={segment}
                            onChange={(e) => handleSegmentChange(e.target.value as NotificationSegment)}
                            className="rounded-md border border-gray-300 px-3 py-2"
                        >
                            {GROUPS.map((group) => (
                                <optgroup key={group} label={group}>
                                    {SEGMENTS.filter((item) => item.group === group).map((item) => (
                                        <option key={item.value} value={item.value}>
                                            {item.label}
                                        </option>
                                    ))}
                                </optgroup>
                            ))}
                        </select>
                    </div>

                    <div className="flex flex-col gap-1">
                        <label htmlFor="minAge" className="text-sm font-semibold">
                            Added / pending since
                        </label>
                        <select
                            id="minAge"
                            value={minAgeHours}
                            onChange={(e) => setMinAgeHours(Number(e.target.value))}
                            className="rounded-md border border-gray-300 px-3 py-2"
                        >
                            {AGE_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="flex items-center gap-2 text-sm">
                        <span className="font-semibold">
                            {loading ? "Loading..." : `${audience.length} user(s)`}
                        </span>
                        <span className="text-gray-500">· {selectedIds.size} selected</span>
                        {canWrite && <button
                            type="button"
                            className="rounded-md border border-gray-300 bg-white px-3 py-1 hover:bg-gray-50"
                            onClick={() => setSelectedIds(new Set(audience.map((user) => user.userId)))}
                        >
                            Select all
                        </button>}
                        {canWrite && <button
                            type="button"
                            className="rounded-md border border-gray-300 bg-white px-3 py-1 hover:bg-gray-50"
                            onClick={() => setSelectedIds(new Set())}
                        >
                            Clear
                        </button>}
                    </div>
                </div>

                <Table<AudienceUser>
                    data={audience}
                    columns={audienceColumns}
                    rowKey={(row) => String(row.userId)}
                    onRefresh={loadAudience}
                />
            </section>

            {canWrite && <section className="flex flex-col gap-4 rounded-md border border-gray-200 bg-gray-100 p-4 shadow-xl">
                <h2 className="text-lg font-semibold">Compose</h2>
                <AllInputFields
                    name="title"
                    label="Title"
                    type="text"
                    onChange={(e) => setTitle(e.target.value)}
                    required
                    placeholder="Notification title"
                    value={title}
                />
                <div className="flex flex-col gap-1">
                    <label htmlFor="body" className="text-sm font-semibold">
                        Message <span className="font-normal text-gray-500">(use {"{name}"} for the user's first name)</span>
                    </label>
                    <textarea
                        id="body"
                        rows={3}
                        maxLength={500}
                        value={body}
                        onChange={(e) => setBody(e.target.value)}
                        className="w-full rounded-md border border-gray-300 px-3 py-2"
                    />
                </div>
                <AllInputFields
                    name="imageUrl"
                    label="Image URL (optional, HTTPS)"
                    type="text"
                    value={imageUrl}
                    onChange={(e) => setImageUrl(e.target.value)}
                    placeholder="https://..."
                />
                {imageUrl.trim().startsWith("https://") && (
                    <img
                        src={imageUrl.trim()}
                        alt="Notification preview"
                        className="h-28 w-48 rounded-md border border-gray-300 object-cover"
                    />
                )}

                <label className="flex items-center gap-2 text-sm">
                    <input type="checkbox" checked={force} onChange={(e) => setForce(e.target.checked)} />
                    Ignore 24h cooldown (users already notified recently also get it)
                </label>

                <div>
                    <button
                        type="button"
                        disabled={sending || loading || audience.length === 0}
                        onClick={handleSend}
                        className="rounded-md bg-amber-500 px-6 py-2 font-semibold text-white hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {sending
                            ? "Sending..."
                            : selectedIds.size > 0
                                ? `Send to ${selectedIds.size} selected`
                                : `Send to all ${audience.length}`}
                    </button>
                </div>
            </section>}

            {/* 1. ALL USERS OFFER BROADCAST SECTION */}
            {canWrite && <section className="flex flex-col gap-4 rounded-md border border-amber-200 bg-amber-50/40 p-4 shadow-xl">
                <div>
                    <h2 className="text-lg font-semibold">Broadcast Offer / Alert (All Users)</h2>
                    <p className="text-xs text-gray-600">
                        Send manual offers, flash sales, or announcements with optional banner image to every user with push enabled.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <AllInputFields
                        name="offerTitle"
                        label="Offer Title"
                        type="text"
                        value={offerTitle}
                        onChange={(e) => setOfferTitle(e.target.value)}
                        placeholder="e.g. Weekend Drone Sale: Flat 20% OFF! 🚁"
                    />
                    <div className="flex flex-col gap-1">
                        <label htmlFor="offerTarget" className="text-sm font-semibold">
                            Open Screen on Tap
                        </label>
                        <select
                            id="offerTarget"
                            value={offerTarget}
                            onChange={(e) => setOfferTarget(e.target.value)}
                            className="rounded-md border border-gray-300 bg-white px-3 py-2"
                        >
                            {TARGET_SCREENS.map((g) => (
                                <optgroup key={g.group} label={g.group}>
                                    {g.screens.map((s) => (
                                        <option key={s.value} value={s.value}>
                                            {s.label}
                                        </option>
                                    ))}
                                </optgroup>
                            ))}
                        </select>
                    </div>
                </div>

                <div className="flex flex-col gap-1">
                    <label htmlFor="offerBody" className="text-sm font-semibold">
                        Offer Message
                    </label>
                    <textarea
                        id="offerBody"
                        rows={2}
                        maxLength={500}
                        value={offerBody}
                        onChange={(e) => setOfferBody(e.target.value)}
                        placeholder="Grab drone batteries & spraying packages at special prices today!"
                        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2"
                    />
                </div>

                <div className="flex flex-col gap-2">
                    <AllInputFields
                        name="offerImageUrl"
                        label="Banner Image URL (optional, HTTPS)"
                        type="text"
                        value={offerImageUrl}
                        onChange={(e) => setOfferImageUrl(e.target.value)}
                        placeholder="https://..."
                    />
                    {offerImageUrl.trim().startsWith("https://") && (
                        <img
                            src={offerImageUrl.trim()}
                            alt="Offer preview"
                            className="h-28 w-48 rounded-md border border-gray-300 object-cover"
                        />
                    )}
                </div>

                <div>
                    <button
                        type="button"
                        disabled={broadcasting}
                        onClick={()=>setPopup(true)}
                        className="rounded-md bg-amber-600 px-6 py-2 font-semibold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {broadcasting ? "Broadcasting..." : "Send Offer to All Users"}
                    </button>
                </div>
            </section>}

            <section className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold">
                        {historyView === "live" ? "Recent notifications" : "Archived notifications"}
                    </h2>
                    {historyView === "archived" && (
                        <button
                            type="button"
                            onClick={() => setHistoryView("live")}
                            className="rounded-lg bg-gray-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-gray-600"
                        >
                            ← Back
                        </button>
                    )}
                </div>
                <Table<NotificationHistoryItem>
                    key={historyView}
                    data={visibleHistory}
                    columns={historyColumns}
                    rowKey={(row) => String(row.id)}
                    onRefresh={async () => { await loadHistory(); await loadArchivedHistoryIds(); }}
                    tableActionFeatures={{
                        ...defaultTableActionFeatures,
                        showImport: false,
                        showExport: false,
                        showArchive: historyView === "live" && canWrite,
                    }}
                    onArchiveSelected={historyView === "live" && canWrite ? handleArchiveHistory : undefined}
                    onShowArchive={() => setHistoryView("archived")}
                    showRowActions={historyView === "archived" && canWrite}
                    renderRowActions={historyView === "archived" && canWrite ? (row) => (
                        <button
                            type="button"
                            onClick={() => handleRestoreHistory(row)}
                            className="rounded-md bg-green-600 px-3 py-1 text-xs font-semibold text-white hover:bg-green-700"
                        >
                            Restore
                        </button>
                    ) : undefined}
                />
            </section>

            {
                popup && (
                    <ConfirmationPopup
                        message={"Are you sure you want to send this broadcast to all users?"}
                        onClose={()=>setPopup(false)}
                        onConfirm={handleBroadcast}
                        open={popup}
                        title="Send Broadcast"
                    />
                )
            }
        </main>
    );
}