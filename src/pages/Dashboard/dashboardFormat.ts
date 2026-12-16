export const SALES_LABELS: Record<string, string> = {
    STORE_PAID: "Store, paid",
    STORE_PENDING: "Store, payment pending",
    SERVICE: "Services",
    COURSE: "Courses",
    RPC: "RPC",
};

export const COUNT_LABELS: Record<string, string> = {
    ORDERS: "Orders",
    SERVICE_BOOKINGS: "Service bookings",
    COURSE_ENROLLMENTS: "Course enrolments",
    RPC: "RPC registrations",
    NEW_USERS: "New users",
};

export const money = (value: number) => `₹${Number(value).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

export const shortMoney = (value: number) =>
    `₹${Number(value).toLocaleString("en-IN", { notation: "compact", maximumFractionDigits: 1 })}`;

export const words = (value: string) => {
    const text = value.replace(/_/g, " ").toLowerCase();
    return text.charAt(0).toUpperCase() + text.slice(1);
};
