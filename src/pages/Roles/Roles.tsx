import { errorText } from "../../utils/friendlyError";
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plus, Trash2, Pencil, RotateCcw } from "lucide-react";
import BreadCrump from "../../component/BreadCrump/BreadCrump";
import Button from "../../component/Buttons/Button";
import Table from "../../component/Table/Table";
import type { ColumnDef } from "../../component/Table/tableTypes";
import { defaultTableActionFeatures, type TableActionFeatures } from "../../utils/tableDataProps";
import {
    getAllRoles,
    getArchivedRoles,
    archiveRole,
    restoreRole,
    deleteRole,
    type RoleRow,
} from "../../service/roleApi";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { hasPermission } from "../../utils/permissions";
import { confirmDialog } from "../../component/Popup/confirmDialog";

export default function Roles() {
    const { permissions } = useAuth();
    const canWrite = hasPermission(permissions, "ROLE", "WRITE");
    const canUpdate = hasPermission(permissions, "ROLE", "UPDATE");
    const canDelete = hasPermission(permissions, "ROLE", "DELETE");
    const navigate = useNavigate();
    const [roles, setRoles] = useState<RoleRow[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<"live" | "archived">("live");

    const loadRoles = async (mode: "live" | "archived" = viewMode) => {
        setLoading(true);
        try {
            const data = mode === "live" ? await getAllRoles() : await getArchivedRoles();
            setRoles(data);
        } catch {
            toast.error(mode === "live" ? "Failed to load roles" : "Failed to load archived roles");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadRoles(viewMode);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [viewMode]);

    const tableActionFeatures: TableActionFeatures = {
        ...defaultTableActionFeatures,
        showDateFilter: false,
        showExport: false,
        showImport: false,
        showCustomButton: false,
        showArchive: viewMode === "live" && canUpdate,
        showView: false,
        showDelete: false,
        showEdit: false,
    };

    const columns = useMemo<ColumnDef<RoleRow>[]>(() => [
        {
            key: "id",
            header: "Role ID",
            accessor: "id",
            sortable: true,
            widthClassName: "w-24",
        },
        {
            key: "name",
            header: "Role Name",
            accessor: "name",
            sortable: true,
            widthClassName: "min-w-[220px]",
        },
        {
            key: "permissions",
            header: "Permissions",
            accessor: "permissions",
            sortable: true,
            widthClassName: "min-w-[240px]",
            cell: (row) => {
                const visiblePermissions = row.permissions?.slice(0, 3) ?? [];
                const remaining = (row.permissions?.length ?? 0) - visiblePermissions.length;

                return (
                    <div className="flex flex-wrap gap-2">
                        {visiblePermissions.map((permission) => (
                            <span
                                key={permission}
                                className="rounded-full bg-blue-100 px-2.5 py-1 text-[10px] font-medium text-blue-700"
                            >
                                {permission}
                            </span>
                        ))}
                        {remaining > 0 && (
                            <span className="rounded-full bg-gray-100 px-2 py-1 text-[10px] font-medium text-gray-700">
                                +{remaining}
                            </span>
                        )}
                    </div>
                );
            },
        },
        {
            key: "status",
            header: "Status",
            accessor: (row) => (row.archived ? "Archived" : "Active"),
            sortable: true,
            widthClassName: "w-32",
            cell: (row) => (
                <span
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${row.archived
                        ? "bg-gray-100 text-gray-700"
                        : "bg-green-100 text-green-700"}
                    `}
                >
                    {row.archived ? "Archived" : "Active"}
                </span>
            ),
        },
    ], []);

    const handleDelete = async (id: number) => {
        if (!(await confirmDialog({ title: "Delete?", message: "Delete this role? This cannot be undone.", type: "danger", confirmText: "Delete" }))) return;
        try {
            const res = await deleteRole(id);
            if (res?.success) {
                loadRoles();
            } else {
                toast.error(res?.message || "Failed to delete role");
            }
        } catch (err: any) {
            toast.error(errorText(err, "Failed to delete role"));
        }
    };

    const handleArchiveSelected = async (selectedRows: RoleRow[]) => {
        const results = await Promise.allSettled(selectedRows.map((row) => archiveRole(row.id)));
        const failed = results.filter((r) => r.status === "rejected" || !r.value?.success).length;
        await loadRoles("live");
        if (failed > 0) {
            throw new Error(`${failed} of ${selectedRows.length} role(s) could not be archived. A role that is in use cannot be archived`);
        }
    };

    const handleRestore = async (row: RoleRow) => {
        if (!(await confirmDialog({ title: "Restore?", message: `Restore "${row.name}" back to active roles?`, type: "info", confirmText: "Restore" }))) return;
        try {
            const res = await restoreRole(row.id);
            if (res?.success) {
                toast.success(`Role "${row.name}" restored`);
                loadRoles("archived");
            } else {
                toast.error(res?.message || "Failed to restore role");
            }
        } catch (err: unknown) {
            toast.error(errorText(err, "Failed to restore role"));
        }
    };



    return (
        <main className="space-y-4">
            <section className="flex items-center justify-between">
                <BreadCrump
                    title={viewMode === "live" ? "Roles" : "Archived Roles"}
                    subtitles={
                        viewMode === "live"
                            ? "Manage reusable permission roles"
                            : "Roles removed from active list — restore or delete permanently"
                    }
                />
                {viewMode === "live" && canWrite && (
                    <Button buttonText="Add New Role" icon={Plus} onClick={() => navigate("add_role")} />
                )}
                {viewMode === "archived" && (
                    <Button buttonText="Back to Roles" varient="secondary" onClick={() => setViewMode("live")} />
                )}
            </section>

            <section>
                {viewMode === "archived" ? (
                    <Table<RoleRow>
                        key="archived"
                        data={roles}
                        columns={columns}
                        rowKey={(row) => String(row.id)}
                        mode="client"
                        loading={loading}
                        tableActionFeatures={tableActionFeatures}
                        showRowActions={true}
                        onRefresh={() => loadRoles("archived")}
                        renderRowActions={(row) => (
                            <div className="flex items-center justify-end gap-2">
                                {canUpdate && (
                                    <button
                                        type="button"
                                        onClick={() => handleRestore(row)}
                                        className="rounded-md border border-green-200 bg-green-50 p-2 text-green-600 transition hover:bg-green-100"
                                        title="Restore role"
                                    >
                                        <RotateCcw size={14} />
                                    </button>
                                )}
                                {canDelete && (
                                    <button
                                        type="button"
                                        onClick={() => handleDelete(row.id)}
                                        className="rounded-md border border-red-200 bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
                                        title="Delete role permanently"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                )}
                            </div>
                        )}
                    />
                ) : (
                <Table<RoleRow>
                    key="live"
                    data={roles}
                    columns={columns}
                    rowKey={(row) => String(row.id)}
                    mode="client"
                    loading={loading}
                    tableActionFeatures={tableActionFeatures}
                    showRowActions={true}
                    onRefresh={() => loadRoles("live")}
                    onArchiveSelected={canUpdate ? handleArchiveSelected : undefined}
                    onShowArchive={() => setViewMode("archived")}
                    onViewRow={canUpdate ? (row) => navigate(`edit_role/${row.id}`, { state: row }) : undefined}
                    onEditRow={canUpdate ? (row) => navigate(`edit_role/${row.id}`, { state: row }) : undefined}
                    renderRowActions={(row) => (
                        <div className="flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => navigate(`edit_role/${row.id}`, { state: row })}
                                className="rounded-md border border-blue-200 bg-blue-50 p-2 text-blue-600 transition hover:bg-blue-100"
                                title="Edit role"
                            >
                                <Pencil size={14} />
                            </button>

                            {canDelete && <button
                                type="button"
                                onClick={() => handleDelete(row.id)}
                                className="rounded-md border border-red-200 bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
                                title="Delete role"
                            >
                                <Trash2 size={14} />
                            </button>}
                        </div>
                    )}
                />
                )}
            </section>
        </main>
    );
}