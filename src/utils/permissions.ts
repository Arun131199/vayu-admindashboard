export const hasAnyModuleAccess = (
    userPermissions: string[] = [],
    modulePrefix?: string
): boolean => {
    if (!modulePrefix) return true;
    if (!Array.isArray(userPermissions) || userPermissions.length === 0) return false;
    const prefix = `${modulePrefix.toUpperCase()}_`;
    return userPermissions.some((p) => typeof p === "string" && p.toUpperCase().startsWith(prefix));
};

export const hasPermission = (
    userPermissions: string[] = [],
    moduleKey: string,
    action: string
): boolean => {
    if (!Array.isArray(userPermissions) || userPermissions.length === 0) return false;
    return userPermissions.includes(`${moduleKey.toUpperCase()}_${action.toUpperCase()}`);
};

type PermissionMenuItem = {
    path?: string;
    moduleKey?: string;
    children?: PermissionMenuItem[];
};

export const getModuleKeyForPath = (
    routePath: string,
    menu: PermissionMenuItem[]
): string | null => {
    const normalizedPath = routePath.replace(/^\/+|\/+$/g, "");
    if (!normalizedPath) return "DASHBOARD";

    const matches: Array<{ pathLength: number; moduleKey: string }> = [];
    const visit = (items: PermissionMenuItem[]) => {
        items.forEach((item) => {
            const itemPath = item.path?.replace(/^\/+|\/+$/g, "");
            if (
                itemPath &&
                item.moduleKey &&
                (normalizedPath === itemPath || normalizedPath.startsWith(`${itemPath}/`))
            ) {
                matches.push({ pathLength: itemPath.length, moduleKey: item.moduleKey });
            }
            if (item.children) visit(item.children);
        });
    };

    visit(menu);
    matches.sort((left, right) => right.pathLength - left.pathLength);
    return matches[0]?.moduleKey ?? null;
};

export const getRequiredActionForPath = (routePath: string): "WRITE" | "UPDATE" | null => {
    const segments = routePath.split("/");
    if (segments.some((segment) => /^add[-_]/i.test(segment))) return "WRITE";
    if (segments.some((segment) => /^edit[-_]/i.test(segment))) return "UPDATE";
    return null;
};

export const filterMenuByPermissions = (menu: any[], userPermissions: string[]): any[] => {
    return menu
        .map((item) => {
            if (item.children) {
                const filteredChildren = filterMenuByPermissions(item.children, userPermissions);
                if (filteredChildren.length === 0) return null;
                return { ...item, children: filteredChildren };
            }
            return hasAnyModuleAccess(userPermissions, item.moduleKey) ? item : null;
        })
        .filter(Boolean);
};

export const getFirstAccessiblePath = (menu: PermissionMenuItem[]): string | null => {
    for (const item of menu) {
        if (item.children) {
            const childPath = getFirstAccessiblePath(item.children);
            if (childPath) return childPath;
        }
        if (item.path) return item.path;
    }
    return null;
};