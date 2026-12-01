import { request } from "./examApi";

export type NotificationSegment =
    | "CART_PRODUCTS"
    | "CART_SERVICES"
    | "WISHLIST_COURSES"
    | "WISHLIST_PRODUCTS"
    | "WISHLIST_SERVICES"
    | "PENDING_PAYMENT_COURSES"
    | "PENDING_PAYMENT_PRODUCTS"
    | "PENDING_PAYMENT_SERVICES";

export interface SegmentOption {
    value: NotificationSegment;
    label: string;
    group: string;
    title: string;
    body: string;
}

export const SEGMENTS: SegmentOption[] = [
    {
        value: "CART_PRODUCTS",
        label: "Products in cart",
        group: "Cart",
        title: "Your cart is waiting 🛒",
        body: "Hi {name}, the items in your cart are still waiting for you. Complete your order whenever you're ready.",
    },
    {
        value: "CART_SERVICES",
        label: "Services in cart",
        group: "Cart",
        title: "Ready to book your service?",
        body: "Hi {name}, you added a service to your cart. Book it now and our team will get in touch with you.",
    },
    {
        value: "WISHLIST_COURSES",
        label: "Courses in wishlist",
        group: "Wishlist",
        title: "Your saved course is waiting 🎓",
        body: "Hi {name}, the course you saved is open for enrolment. Enrol now and start learning with Vayuratha.",
    },
    {
        value: "WISHLIST_PRODUCTS",
        label: "Products in wishlist",
        group: "Wishlist",
        title: "Still interested?",
        body: "Hi {name}, the product you saved is still available. Take a look and order when you're ready.",
    },
    {
        value: "WISHLIST_SERVICES",
        label: "Services in wishlist",
        group: "Wishlist",
        title: "Your saved service",
        body: "Hi {name}, the service you saved is available for booking. Book your slot today.",
    },
    {
        value: "PENDING_PAYMENT_COURSES",
        label: "Course payment pending",
        group: "Pending payment",
        title: "Complete your enrolment",
        body: "Hi {name}, your course enrolment is waiting for payment. Complete it to confirm your seat.",
    },
    {
        value: "PENDING_PAYMENT_PRODUCTS",
        label: "Order payment pending",
        group: "Pending payment",
        title: "Your order is waiting for payment",
        body: "Hi {name}, your order is awaiting payment. Complete the payment to confirm it.",
    },
    {
        value: "PENDING_PAYMENT_SERVICES",
        label: "Service payment pending",
        group: "Pending payment",
        title: "Confirm your service booking",
        body: "Hi {name}, your service booking is awaiting payment. Pay now to confirm your slot.",
    },
];

export interface AudienceUser {
    userId: number;
    name: string;
    mobile: string | null;
    email: string | null;
    hasPushToken: boolean;
    itemCount: number;
    itemsSummary: string;
    since: string | null;
    lastNotifiedAt: string | null;
}

export interface SendPayload {
    segment: NotificationSegment;
    userIds: number[];
    title: string;
    body: string;
    imageUrl?: string | null;
    minAgeHours: number;
    force: boolean;
}

export interface SendResult {
    audienceSize: number;
    queued: number;
    skippedNoToken: number;
    skippedCooldown: number;
}

export interface NotificationHistoryItem {
    id: number;
    userId: number;
    userName: string;
    segment: string;
    title: string;
    body: string;
    sentBy: string | null;
    createdAt: string;
}

const BASE = "/admin/notifications";

export const getAudience = (segment: NotificationSegment, minAgeHours: number) =>
    request<AudienceUser[]>(`${BASE}/audience?segment=${segment}&minAgeHours=${minAgeHours}`);

export const sendNotification = (payload: SendPayload) =>
    request<SendResult>(`${BASE}/send`, { method: "POST", body: JSON.stringify(payload) });

export const getNotificationHistory = () => request<NotificationHistoryItem[]>(`${BASE}/history`);

export interface NotificationRule {
    segment: NotificationSegment;
    enabled: boolean;
    title: string;
    body: string;
    imageUrl?: string | null;
    delayHours: number;
    repeatHours: number;
    maxReminders: number;
    maxAgeHours: number;
    updatedAt: string | null;
    updatedBy: string | null;
}

export interface BroadcastPayload {
    title: string;
    body: string;
    imageUrl?: string | null;
    targetScreen?: string; // "MainTabs" | "Courses" | "Cart" | "MyWishList"
}

export interface BroadcastResult {
    success: boolean;
    message: string;
    totalUsers?: number;
}

export type RulePayload = Omit<NotificationRule, "segment" | "updatedAt" | "updatedBy">;

export interface AutoRunResult {
    ran: boolean;
    message: string;
    queued: number;
    perSegment: Record<string, number>;
}

export const getRules = () => request<NotificationRule[]>(`${BASE}/rules`);

export const updateRule = (segment: NotificationSegment, payload: RulePayload) =>
    request<NotificationRule>(`${BASE}/rules/${segment}`, {
        method: "PUT",
        body: JSON.stringify(payload),
    });

export const runAutomation = (dryRun: boolean, ignoreWindow: boolean) =>
    request<AutoRunResult>(`${BASE}/automation/run?dryRun=${dryRun}&ignoreWindow=${ignoreWindow}`, {
        method: "POST",
    });

export const broadcastOffer=async(payload:BroadcastPayload)=>{
    return request<BroadcastResult>(`${BASE}/broadcast`,{
        method:"POST",
        body:JSON.stringify(payload)
    })
}