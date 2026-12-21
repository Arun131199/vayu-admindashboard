import { errorText } from "../../utils/friendlyError";
import { Plus, Shield, Users, Users2, UserSquare2 } from "lucide-react";
import BreadCrump from "../../component/BreadCrump/BreadCrump";
import Button from "../../component/Buttons/Button";
import StatusCard from "../../component/Cards/StatusCard";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Table from "../../component/Table/Table";
import { defaultTableActionFeatures, type TableActionFeatures } from "../../utils/tableDataProps";
import type { ColumnDef } from "../../component/Table/tableTypes";
import {
    archiveCompanyUser,
    deleteCompanyUser,
    downloadCompanyUserImportTemplate,
    exportCompanyUsers,
    getAllCompanyUsers,
    importCompanyUsers,
    type CompanyUserExportType,
    getArchivedCompanyUsers,
    restoreCompanyUser,
    type CompanyUserRow,
} from "../../service/companyUserApi";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { hasPermission } from "../../utils/permissions";
import { confirmDialog } from "../../component/Popup/confirmDialog";


export interface modulePermission {
    id: string;
    module: string;
    canImport: string;
    canExport: string;
    canCreate: string;
    canRead: string;
    canDelete: string;
}

export interface userData {
    id: string;
    name: string;
    email: string;
    role: string;
    createdAt: string;
    status: string,
    isOnline: boolean;
    permissions: modulePermission[];
}

export default function UserManagement() {
    const { permissions } = useAuth();
    const canWrite = hasPermission(permissions, "COMPANY_USER", "WRITE");
    const canUpdate = hasPermission(permissions, "COMPANY_USER", "UPDATE");
    const canDelete = hasPermission(permissions, "COMPANY_USER", "DELETE");
    const navigate = useNavigate();
    const [companyUsers, setCompanyUsers] = useState<CompanyUserRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<"live" | "archived">("live");

    const loadUsers = async (mode: "live" | "archived" = viewMode) => {
        setLoading(true);
        try {
            const data = mode === "live" ? await getAllCompanyUsers() : await getArchivedCompanyUsers();
            setCompanyUsers(data);
        } catch (err) {
            toast.error(errorText(err, "Users could not be loaded. Please refresh and try again"));
        } finally {
            setLoading(false);
        }
    };

    const handleArchiveSelected = async (rows: userData[]) => {
        const results = await Promise.allSettled(rows.map((r) => archiveCompanyUser(parseInt(r.id))));
        const failed = results.filter((r) => r.status === "rejected" || !r.value?.success);
        if (failed.length > 0) {
            const first = failed[0];
            const reason = first.status === "fulfilled" ? first.value?.message : undefined;
            await loadUsers("live");
            const detail = reason ?? (first.status === "rejected" ? errorText(first.reason, "") : "");
            throw new Error(`${failed.length} of ${rows.length} user(s) could not be archived. ${detail}`.trim());
        }
        await loadUsers("live");
    };

    const handleRestore = async (row: userData) => {
        if (!(await confirmDialog({ title: "Restore?", message: `Restore "${row.name}"? Their login will be activated again.`, type: "info", confirmText: "Restore" }))) return;
        try {
            const res = await restoreCompanyUser(parseInt(row.id));
            if (res?.success) {
                toast.success(`User "${row.name}" restored`);
                await loadUsers("archived");
            } else {
                toast.error(res?.message || "Failed to restore user");
            }
        } catch {
            toast.error("Failed to restore user");
        }
    };

    const tableData: userData[] = useMemo(() => companyUsers.map((u) => ({
        id: String(u.id),
        name: u.name,
        email: u.email,
        role: u.roleName,
        createdAt: u.createdAt?.slice(0, 10) ?? "",
        status: u.active ? "Active" : "Inactive",
        isOnline: u.isOnline,
        permissions: u.permissions.map((p) => ({
            id: p.module,
            module: p.module,
            canImport: String(p.canImport),
            canExport: String(p.canExport),
            canCreate: String(p.canCreate),
            canRead: String(p.canRead),
            canDelete: String(p.canDelete),
        })),
    })), [companyUsers]);

    const statusData = useMemo(() => {
        const total = companyUsers.length;
        const active = companyUsers.filter((u) => u.active).length;
        const superAdmins = companyUsers.filter((u) => u.roleName?.toUpperCase().includes("SUPER")).length;
        const staff = total - superAdmins;
        return [
            { id: 1, title: "Total Users", value: String(total), icon: Users2 },
            { id: 2, title: "Active Users", value: String(active), icon: Users },
            { id: 3, title: "Super Admins", value: String(superAdmins), icon: Shield },
            { id: 4, title: "Staff Members", value: String(staff), icon: UserSquare2 },
        ];
    }, [companyUsers]);

    // Table passes the selected row keys (row.id); none selected = export all active users.
    const handleExportFile = async (format: string, selectedIds: string[]) => {
        await exportCompanyUsers(
                format.toUpperCase() as CompanyUserExportType,
                selectedIds.map(Number)
            );
    };

    const handleImportFile = async (file: File) => {
        const summary = await importCompanyUsers(file);
        await loadUsers("live");
        return summary;
    };

    const tableActionFeatures: TableActionFeatures = {
        ...defaultTableActionFeatures,
        showExport: true,
        showImport: canWrite && viewMode === "live",
        showDateFilter: true,
        showEdit: canUpdate && viewMode === "live",
        showDelete: canDelete,
        showArchive: canUpdate && viewMode === "live",
    };

    const columns: ColumnDef<userData>[] = [
        {
            key: "id",
            header: "User ID",
            accessor: "id",
            sortable: true,
            widthClassName: "w-20",
        },
        {
            key: "name",
            header: "Name",
            accessor: "name",
            sortable: true,
        },
        {
            key: "email",
            header: "Email",
            accessor: "email",
            sortable: true,
        },
        {
            key: "role",
            header: "Role",
            accessor: "role",
            sortable: true,
            cell: (row) => (
                <p className="flex items-center gap-2 ">
                    <span className="text-green-500"><Shield size={16} /></span>
                    <span>{row.role}</span>
                </p>
            )
        },
        {
            key: "createdAt",
            header: "Created Date",
            accessor: "createdAt",
            sortable: true,
        },
        {
            key: "isOnline",
            header: "Active",
            accessor: (row) => (row.isOnline ? "Online" : "Offline"),
            widthClassName: "w-24",
            cell: (row) => (
                <div className="flex items-center gap-2">
                    <span className={`h - 2.5 w - 2.5 rounded - full ${row.isOnline ? "bg-green-500" : "bg-gray-400"}`} />
                    <span className="text-sm text-gray-600 dark:text-gray-400">{row.isOnline ? "Online" : "Offline"}</span>
                </div>
            )
        },
        {
            key: "status",
            header: "Status",
            accessor: "status",
            sortable: true,
            cell: (row) => (
                <span className={`px - 2 py - 1 rounded - full text - xs font - semibold ${row.status === "Active" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"
                    }`}>
                    {row.status}
                </span>
            ),
        },
        {
            key: "permissions",
            header: "Permissions",
            accessor: "permissions",
            sortable: true,
            cell: (row) => {
                const uniqueModules = Array.from(new Set(row.permissions.map((p) => p.module)));
                const displayModules = uniqueModules.slice(0, 2);
                const remainingCount = uniqueModules.length - 2;
                return (
                    <div className="flex items-center gap-2 flex-wrap">
                        {displayModules.map((module) => (
                            <span key={module} className="px-4 py-0.5 bg-blue-100 text-blue-700 rounded-md text-xs font-medium">
                                {module.toUpperCase()}
                            </span>
                        ))}
                        {remainingCount > 0 && (
                            <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded-full text-xs font-medium">
                                +{remainingCount}
                            </span>
                        )}
                    </div>
                );
            },
        }
    ];

    // The table shows the result popup, so a failure must reach it as an error.
    const deleteUsers = async (id: number) => {
        await deleteCompanyUser(id);
        await loadUsers();
    };

    useEffect(() => {
        loadUsers(viewMode);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [viewMode]);
    return (
        <main className="space-y-4">
            <section className="flex items-center justify-between">
                <BreadCrump
                    title={viewMode === "live" ? "User Management" : "Archived Users"}
                    subtitles={viewMode === "live"
                        ? "Manage user accounts, roles, and permissions"
                        : "Archived users cannot sign in — restore to re-activate them"}
                />
                {viewMode === "live" && canWrite && <div className="flex items-center gap-2">
                    <Button
                        buttonText="Import Template"
                        varient="secondary"
                        onClick={() => downloadCompanyUserImportTemplate().catch(() => toast.error("Failed to download template"))}
                    />
                    <Button
                        buttonText="Add New User"
                        icon={Plus}
                        onClick={() => navigate("../user_management/add_user")}
                    />
                </div>}
                {viewMode === "archived" && <Button
                    buttonText="Back to Users"
                    varient="secondary"
                    onClick={() => setViewMode("live")}
                />}
            </section>
            {viewMode === "live" && <section>
                <StatusCard
                    data={statusData}
                    gridcount={4}
                    loading={loading}
                />
            </section>}
            <section>
                <Table
                    key={viewMode}
                    data={tableData}
                    rowKey={(row) => row.id}
                    columns={columns}
                    dateFilterAccessor="createdAt"
                    mode="client"
                    loading={loading}
                    tableActionFeatures={tableActionFeatures}
                    showRowActions={true}
                    onViewRow={(row) => navigate(`../user_management/view_user/${row.id}`, { state: row })}
                    onEditRow={canUpdate && viewMode === "live" ? (row) => navigate(`../user_management/edit_user/${row.id}`, { state: row }) : undefined}
                    onRefresh={() => loadUsers(viewMode)}
                    onDeleteRow={canDelete ? (row) => deleteUsers(parseInt(row.id)) : undefined}
                    onArchiveSelected={canUpdate && viewMode === "live" ? handleArchiveSelected : undefined}
                    onExportFile={handleExportFile}
                    onImportFile={canWrite && viewMode === "live" ? handleImportFile : undefined}
                    onShowArchive={() => setViewMode("archived")}
                    renderRowActions={viewMode === "archived" ? (row) => (
                        <div className="flex items-center gap-2">
                            {canUpdate && <Button buttonText="Restore" varient="primary" onClick={() => handleRestore(row)} />}
                            {canDelete && <Button
                                buttonText="Delete Permanently"
                                varient="danger"
                                onClick={async () => {
                                    if (await confirmDialog({ title: "Delete permanently?", message: `Permanently delete "${row.name}"? This cannot be undone.`, type: "danger", confirmText: "Delete" })) {
                                        deleteUsers(parseInt(row.id));
                                    }
                                }}
                            />}
                        </div>
                    ) : undefined}
                />
            </section>
        </main>
    )
}
