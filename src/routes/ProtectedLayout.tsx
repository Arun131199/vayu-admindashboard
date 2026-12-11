import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import App from "../App";
import { routesConfig } from "./routesConfig";
import {
  filterMenuByPermissions,
  getFirstAccessiblePath,
  getModuleKeyForPath,
  getRequiredActionForPath,
  hasAnyModuleAccess,
  hasPermission,
} from "../utils/permissions";

export function ProtectedLayout() {
  const { isAuthenticated, permissions } = useAuth();
  const { pathname } = useLocation();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  const routePath = pathname.replace(/^\/admin-dashboard\/?/, "");
  const isProfileRoute = routePath === "profile";
  if (!routePath && !hasPermission(permissions, "DASHBOARD", "VIEW")) {
    const firstAllowedPath = getFirstAccessiblePath(filterMenuByPermissions(routesConfig, permissions));
    return <Navigate to={`/admin-dashboard/${firstAllowedPath ?? "profile"}`} replace />;
  }

  const moduleKey = isProfileRoute ? null : getModuleKeyForPath(routePath, routesConfig);
  const requiredAction = getRequiredActionForPath(routePath);
  const hasAccess =
    isProfileRoute ||
    (moduleKey !== null &&
      hasAnyModuleAccess(permissions, moduleKey) &&
      (!requiredAction || hasPermission(permissions, moduleKey, requiredAction)));

  if (!hasAccess) {
    return (
      <main className="p-6" role="alert">
        <h1 className="text-xl font-semibold">Access denied</h1>
        <p className="mt-2 text-sm text-gray-600">
          Your role does not have permission to access this module or action.
        </p>
      </main>
    );
  }

  return <App />;
}
