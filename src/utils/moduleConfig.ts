export type ModuleAction = "READ" | "WRITE" | "UPDATE" | "DELETE" | "IMPORT" | "EXPORT" | "VIEW" | "SEND";

export const moduleConfig: { key: string; label: string; actions: ModuleAction[] }[] = [
    { key: "PRODUCT", label: "Products", actions: ["READ", "WRITE", "UPDATE", "DELETE", "IMPORT", "EXPORT"] },
    { key: "ORDER", label: "Orders", actions: ["READ", "WRITE", "UPDATE", "DELETE", "IMPORT", "EXPORT"] },
    { key: "SERVICE", label: "Services", actions: ["READ", "WRITE", "UPDATE", "DELETE", "IMPORT", "EXPORT"] },
    { key: "SERVICE_ENROLLMENT", label: "Service Enrollments", actions: ["READ", "WRITE", "UPDATE", "DELETE", "IMPORT", "EXPORT"] },
    { key: "COURSE", label: "Courses", actions: ["READ", "WRITE", "UPDATE", "DELETE", "IMPORT", "EXPORT"] },
    { key: "COURSE_ENROLLMENT", label: "Course Enrollments", actions: ["READ", "WRITE", "UPDATE", "DELETE", "IMPORT", "EXPORT"] },
    { key: "RPC", label: "RPC Enquiries", actions: ["READ", "WRITE", "UPDATE", "DELETE", "IMPORT", "EXPORT"] },
    { key: "PROJECT", label: "Projects", actions: ["READ", "WRITE", "UPDATE", "DELETE", "IMPORT", "EXPORT"] },
    { key: "USER", label: "Mobile Users", actions: ["READ", "WRITE", "UPDATE", "DELETE"] },
    { key: "COUPONS", label: "Coupons", actions: ["READ", "WRITE", "UPDATE", "DELETE"] },
    // See every enquiry/booking, not only the ones assigned to you (admins always can)
    { key: "LEADS", label: "All Leads (see everyone's)", actions: ["VIEW"] },
    { key: "COMPANY_USER", label: "Company Users", actions: ["READ", "WRITE", "UPDATE", "DELETE"] },
    { key: "ROLE", label: "Roles", actions: ["READ", "WRITE", "UPDATE", "DELETE"] },
    { key: "STUDENT", label: "Students", actions: ["READ", "WRITE", "UPDATE", "DELETE"] },
    { key: "DASHBOARD", label: "Dashboard", actions: ["VIEW"] },
    { key: "JOB", label: "Jobs", actions: ["READ", "WRITE", "UPDATE", "DELETE"] },
    { key: "REPAIR", label: "Drone Repair Requests", actions: ["READ", "WRITE", "UPDATE", "DELETE"] },
    { key: "BUSINESS_ENQUIRY", label: "Business Enquiries", actions: ["READ", "WRITE", "UPDATE", "DELETE"] },
    { key: "EVENT", label: "App Events", actions: ["READ", "WRITE", "UPDATE", "DELETE"] },
    { key: "TASK", label: "Tasks", actions: ["READ", "WRITE", "UPDATE", "DELETE"] },
    { key: "ASSIGNED_TASK", label: "My Assigned Tasks", actions: ["READ", "UPDATE"] },
    { key: "CALENDAR", label: "Calendar", actions: ["READ"] },
    { key: "NOTIFICATION", label: "Notifications", actions: ["READ", "SEND"] },
    { key: "PUSH_NOTIFICATION", label: "Push Notifications", actions: ["READ", "WRITE"] },
    { key: "NOTIFICATION_RULE", label: "Notification Rules", actions: ["READ", "WRITE", "UPDATE"] },
    { key: "MOBILE_TEST", label: "Tests", actions: ["READ", "WRITE", "UPDATE", "DELETE"] },
    { key: "WEB_SETTINGS", label: "Web Settings", actions: ["READ", "WRITE", "UPDATE", "DELETE"] },
];

export const roleModuleConfig = moduleConfig
    .filter(({ key }) =>
        [
            "PRODUCT",
            "ORDER",
            "SERVICE",
            "SERVICE_ENROLLMENT",
            "COURSE",
            "COURSE_ENROLLMENT",
            "RPC",
            "USER",
            "COMPANY_USER",
            "ROLE",
            "STUDENT",
            "PROJECT",
            "MOBILE_TEST",
            "REPAIR",
            "BUSINESS_ENQUIRY",
            "JOB",
            "EVENT",
            "DASHBOARD",
            "NOTIFICATION",
            "TASK",
            "ASSIGNED_TASK",
            "COUPONS",
            "LEADS",
            "WEB_SETTINGS"
        ].includes(key)
    )
    .map((m) =>
        m.key === "DASHBOARD"
            ? { ...m, actions: ["VIEW" as ModuleAction] }
            : m
    );

export const buildRolePermissionsFromFlat = (flatPermissions: string[] = []): UserPermission[] =>
    roleModuleConfig.map((m) => {
        const actions = {} as Record<ModuleAction, boolean>;
        allActionLabels.forEach((a) => {
            actions[a.key] = m.actions.includes(a.key) && flatPermissions.includes(`${m.key}_${a.key}`);
        });
        return { module: m.key, label: m.label, actions };
    });

export const rolePermissionsToFlat = (permissions: UserPermission[]): string[] => {
    const result: string[] = [];
    permissions.forEach((perm) => {
        const config = roleModuleConfig.find((m) => m.key === perm.module);
        if (!config) return;
        config.actions.forEach((action) => {
            if (perm.actions[action]) {
                result.push(`${perm.module}_${action}`);
            }
        });
    });
    return result;
};

export const companyUserModuleConfig = moduleConfig.filter(({ key }) =>
    [
        "PRODUCT",
        "ORDER",
        "SERVICE",
        "SERVICE_ENROLLMENT",
        "COURSE",
        "COURSE_ENROLLMENT",
        "RPC",
        "USER",
        "COMPANY_USER",
        "ROLE",
        "STUDENT",
        "PROJECT",
        "MOBILE_TEST",
        "REPAIR",
        "BUSINESS_ENQUIRY",
        "JOB",
        "EVENT",
        "DASHBOARD",
        "NOTIFICATION",
        "TASK",
        "COUPONS",
        "LEADS",
        "WEB_SETTINGS"
    ].includes(key)
);

export const allActionLabels: { key: ModuleAction; label: string }[] = [
    { key: "READ", label: "Read" },
    { key: "WRITE", label: "Write" },
    { key: "UPDATE", label: "Update" },
    { key: "DELETE", label: "Delete" },
    { key: "IMPORT", label: "Import" },
    { key: "EXPORT", label: "Export" },
    { key: "VIEW", label: "View" },
    { key: "SEND", label: "Send" },
];

export type UserPermission = {
    module: string;
    label: string;
    actions: Record<ModuleAction, boolean>;
};

export const buildEmptyActions = (_moduleActions: ModuleAction[]): Record<ModuleAction, boolean> => {
    const result = {} as Record<ModuleAction, boolean>;
    allActionLabels.forEach((a) => {
        result[a.key] = false;
    });
    return result;
};

export const initialPermissions: UserPermission[] = moduleConfig.map((m) => ({
    module: m.key,
    label: m.label,
    actions: buildEmptyActions(m.actions),
}));

export const buildPermissionsFromFlat = (flatPermissions: string[] = []): UserPermission[] =>
    moduleConfig.map((m) => {
        const actions = {} as Record<ModuleAction, boolean>;
        allActionLabels.forEach((a) => {
            actions[a.key] = flatPermissions.includes(`${m.key}_${a.key}`);
        });
        return { module: m.key, label: m.label, actions };
    });

export const permissionsToFlat = (permissions: UserPermission[]): string[] => {
    const result: string[] = [];
    permissions.forEach((perm) => {
        const config = moduleConfig.find((m) => m.key === perm.module)!;
        config.actions.forEach((action) => {
            if (perm.actions[action]) {
                result.push(`${perm.module}_${action}`);
            }
        });
    });
    return result;
};