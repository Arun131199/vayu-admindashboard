import { reportLoadError } from "../../utils/friendlyError";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage, request } from "../../utils/examApi";
import Table from "../../component/Table/Table";
import Modal from "../../component/Table/Modal";
import type { ColumnDef } from "../../component/Table/tableTypes";
import { hasPermission } from "../../utils/permissions";
import { archiveRecords, getArchivedIds, restoreRecord } from "../../service/archiveApi";
import { confirmDialog } from "../../component/Popup/confirmDialog";

export type RepairStatus =
    | "PENDING"
    | "ESTIMATE_SENT"
    | "IN_PROGRESS"
    | "COMPLETED"
    | "CANCELLED";

export type RepairAssigneeOption = {
    id: number;
    name: string;
    email?: string;
};

export type DroneRepairItem = {
    id: number;
    userId: number | null;
    customerName: string | null;
    customerEmail: string | null;
    customerMobile: string | null;
    droneModel: string;
    problemType: string;
    description: string | null;
    serviceMethod: string;
    status: RepairStatus;
    estimatedCost: number | null;
    adminRemarks: string | null;
    assignedToUserId?: number | null;
    assignedToName?: string | null;
    assignedToEmail?: string | null;
    createdAt: string;
    updatedAt: string;
};

export default function AdminRepairRequests() {
    const { permissions } = useAuth();
    const canUpdate = hasPermission(permissions, "REPAIR", "UPDATE");
    const canDelete = hasPermission(permissions, "REPAIR", "DELETE");
    const [repairs, setRepairs] = useState<DroneRepairItem[]>([]);
    const [loading, setLoading] = useState(false);

    const [viewingRepair, setViewingRepair] = useState<DroneRepairItem | null>(null);
    const [editRepair, setEditRepair] = useState<DroneRepairItem | null>(null);
    const [statusInput, setStatusInput] = useState<RepairStatus>("PENDING");
    const [costInput, setCostInput] = useState("");
    const [remarksInput, setRemarksInput] = useState("");
    const [saving, setSaving] = useState(false);

    const [companyUsers, setCompanyUsers] = useState<RepairAssigneeOption[]>([]);
    const [assigneeInput, setAssigneeInput] = useState<string>("");
    const [confirmingAssign, setConfirmingAssign] = useState(false);

    const loadRepairs = useCallback(async () => {
        setLoading(true);
        try {
            const list = await request<DroneRepairItem[]>("/admin/repairs");
            setRepairs(list ?? []);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    const [viewMode, setViewMode] = useState<"live" | "archived">("live");
    const [archivedIds, setArchivedIds] = useState<Set<number>>(new Set());

    const loadArchivedIds = useCallback(async () => {
        try {
            const ids = await getArchivedIds("REPAIR");
            setArchivedIds(new Set(ids));
        } catch (err) {
            reportLoadError(err, "Archived requests could not be loaded. Please refresh and try again");
        }
    }, []);

    useEffect(() => {
        loadArchivedIds();
    }, [loadArchivedIds]);

    const handleArchiveSelected = async (rows: DroneRepairItem[]) => {
        await archiveRecords("REPAIR", rows.map((r) => r.id));
        await loadArchivedIds();
    };

    const handleRestore = async (row: DroneRepairItem) => {
        if (!(await confirmDialog({ title: "Restore?", message: "Restore this repair request back to active requests?", type: "info", confirmText: "Restore" }))) return;
        try {
            await restoreRecord("REPAIR", row.id);
            toast.success("Repair request restored");
            await loadArchivedIds();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const visibleRepairs = useMemo(
        () => repairs.filter((r) => (viewMode === "archived") === archivedIds.has(r.id)),
        [repairs, archivedIds, viewMode]
    );

    const loadCompanyUsers = useCallback(async () => {
        try {
            const list = await request<RepairAssigneeOption[]>("/admin/repairs/assignees");
            setCompanyUsers(list ?? []);
        } catch (err) {
            reportLoadError(err, "Staff list could not be loaded. Please refresh and try again");
        }
    }, []);

    useEffect(() => {
        loadRepairs();
        loadCompanyUsers();
    }, [loadRepairs, loadCompanyUsers]);

    const openViewModal = (item: DroneRepairItem) => {
        setViewingRepair(item);
        setAssigneeInput(item.assignedToUserId ? String(item.assignedToUserId) : "");
    };

    const openEditModal = (item: DroneRepairItem) => {
        setEditRepair(item);
        setStatusInput(item.status);
        setCostInput(item.estimatedCost != null ? String(item.estimatedCost) : "");
        setRemarksInput(item.adminRemarks || "");
        setAssigneeInput(item.assignedToUserId ? String(item.assignedToUserId) : "");
    };

    const handleConfirmAssign = async () => {
        const target = editRepair ?? viewingRepair;
        if (!target) {
            toast.error("No repair request selected");
            return;
        }
        if (!assigneeInput) {
            toast.error("Please select a company user first");
            return;
        }

        setConfirmingAssign(true);
        try {
            const updated = await request<DroneRepairItem>(
                `/admin/repairs/${target.id}/status`,
                {
                    method: "PATCH",
                    body: JSON.stringify({
                        assignedToUserId: Number(assigneeInput),
                    }),
                }
            );
            setRepairs((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
            if (viewingRepair?.id === updated.id) setViewingRepair(updated);
            if (editRepair?.id === updated.id) setEditRepair(updated);
            toast.success(`Assigned to ${updated.assignedToName}`);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setConfirmingAssign(false);
        }
    };

    const handleSaveUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editRepair) return;
        setSaving(true);
        try {
            const updated = await request<DroneRepairItem>(
                `/admin/repairs/${editRepair.id}/status`,
                {
                    method: "PATCH",
                    body: JSON.stringify({
                        status: statusInput,
                        estimatedCost: costInput.trim() ? Number(costInput) : null,
                        adminRemarks: remarksInput.trim() || null,
                        assignedToUserId: assigneeInput ? Number(assigneeInput) : null,
                    }),
                }
            );
            setRepairs((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
            setEditRepair(null);
            toast.success("Repair request updated");
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteRow = async (item: DroneRepairItem) => {
        await request<void>(`/admin/repairs/${item.id}`, { method: "DELETE" });
        setRepairs((prev) => prev.filter((r) => r.id !== item.id));
        if (viewingRepair?.id === item.id) setViewingRepair(null);
    };

    const columns = useMemo<ColumnDef<DroneRepairItem>[]>(
        () => [
            {
                key: "id",
                header: "ID",
                accessor: "id",
                render: (row: any) => <span className="font-semibold">#{row.id}</span>,
            },
            {
                key: "customerName",
                header: "Customer",
                accessor: "customerName",
                render: (row: any) => (
                    <div>
                        <p className="font-semibold text-gray-900 dark:text-white">
                            {row.customerName || "Guest / User"}
                        </p>
                        <p className="text-xs text-gray-500">
                            {row.customerMobile || row.customerEmail || "-"}
                        </p>
                    </div>
                ),
            },
            {
                key: "droneModel",
                header: "Drone Model",
                accessor: "droneModel",
            },
            {
                key: "problemType",
                header: "Problem",
                accessor: "problemType",
            },
            {
                key: "serviceMethod",
                header: "Service Method",
                accessor: "serviceMethod",
            },
            {
                key: "estimatedCost",
                header: "Estimate",
                accessor: "estimatedCost",
                render: (row: any) =>
                    row.estimatedCost != null ? `₹${row.estimatedCost}` : "-",
            },
            {
                key: "assignedToName",
                header: "Assigned To",
                accessor: "assignedToName",
                render: (row: any) => (
                    <span className="text-xs font-medium text-gray-800 dark:text-gray-200">
                        {row.assignedToName || "Unassigned"}
                    </span>
                ),
            },
            {
                key: "status",
                header: "Status",
                accessor: "status",
                render: (row: any) => (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        {row.status.replace("_", " ")}
                    </span>
                ),
            },
        ],
        []
    );

    const renderAssignBlock = (currentAssignedName?: string | null, currentAssignedEmail?: string | null) => (
        <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
                Assign to Company User
            </label>
            <div className="flex gap-2">
                <select
                    value={assigneeInput}
                    onChange={(e) => setAssigneeInput(e.target.value)}
                    className="flex-1 rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                >
                    <option value="">-- Select Company User --</option>
                    {companyUsers.map((user) => (
                        <option key={user.id} value={String(user.id)}>
                            {user.name} {user.email ? `(${user.email})` : ""}
                        </option>
                    ))}
                </select>
                <button
                    type="button"
                    disabled={!assigneeInput || confirmingAssign}
                    onClick={handleConfirmAssign}
                    className="rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                    {confirmingAssign ? "Assigning..." : "Confirm Assign"}
                </button>
            </div>
            {currentAssignedName && (
                <p className="mt-1.5 text-xs text-green-700 font-medium">
                    Currently assigned to: {currentAssignedName}{" "}
                    {currentAssignedEmail ? `(${currentAssignedEmail})` : ""}
                </p>
            )}
        </div>
    );

    return (
        <main className="space-y-6">
            {viewMode === "archived" && (
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Archived Repair Requests</h2>
                    <button
                        type="button"
                        onClick={() => setViewMode("live")}
                        className="rounded-lg bg-gray-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-600"
                    >
                        ← Back to Active
                    </button>
                </div>
            )}
            <section >
                <Table<DroneRepairItem>
                    key={viewMode}
                    mode="client"
                    data={visibleRepairs}
                    columns={columns}
                    rowKey={(row: any) => String(row.id)}
                    dateFilterAccessor="createdAt"
                    loading={loading}
                    onRefresh={async () => { await loadRepairs(); await loadArchivedIds(); }}
                    onDeleteRow={canDelete && viewMode === "live" ? handleDeleteRow : undefined}
                    showRowActions
                    tableActionFeatures={{
                        showImport: false,
                        showExport: false,
                        showArchive: viewMode === "live" && canUpdate,
                    }}
                    onArchiveSelected={viewMode === "live" && canUpdate ? handleArchiveSelected : undefined}
                    onShowArchive={() => setViewMode("archived")}
                    renderRowActions={(row: any) => (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => openViewModal(row)}
                                className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                                <Eye size={14} />
                                View
                            </button>
                            {viewMode === "archived" && canUpdate && <button
                                type="button"
                                onClick={() => handleRestore(row)}
                                className="rounded-lg bg-green-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-green-600"
                            >
                                Restore
                            </button>}
                            {viewMode === "live" && canUpdate && <button
                                type="button"
                                onClick={() => openEditModal(row)}
                                className="rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-600"
                            >
                                Update
                            </button>}
                            {canDelete && <button
                                type="button"
                                onClick={async () => {
                                    try {
                                        await handleDeleteRow(row);
                                        toast.success("Repair request deleted");
                                    } catch (err) {
                                        toast.error(getErrorMessage(err));
                                    }
                                }}
                                className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                                title="Delete Request"
                            >
                                <Trash2 size={15} />
                            </button>}
                        </div>
                    )}
                />
            </section>

            <Modal
                open={Boolean(viewingRepair)}
                title={`Repair Request #${viewingRepair?.id || ""}`}
                onClose={() => setViewingRepair(null)}
                size="md"
            >
                {viewingRepair && (
                    <div className="space-y-3 text-sm">
                        <p>
                            <span className="font-semibold">Customer: </span>
                            {viewingRepair.customerName || "-"} ({viewingRepair.customerMobile || "-"} ·{" "}
                            {viewingRepair.customerEmail || "-"})
                        </p>
                        <p>
                            <span className="font-semibold">Drone Model: </span>
                            {viewingRepair.droneModel}
                        </p>
                        <p>
                            <span className="font-semibold">Problem Type: </span>
                            {viewingRepair.problemType}
                        </p>
                        <p>
                            <span className="font-semibold">Service Method: </span>
                            {viewingRepair.serviceMethod}
                        </p>
                        <p>
                            <span className="font-semibold">Estimated Cost: </span>
                            {viewingRepair.estimatedCost != null ? `₹${viewingRepair.estimatedCost}` : "-"}
                        </p>
                        <div>
                            <p className="font-semibold mb-1">Issue Description</p>
                            <p className="rounded-xl bg-gray-50 p-3 text-gray-700 whitespace-pre-line">
                                {viewingRepair.description || "No description provided."}
                            </p>
                        </div>
                        {canUpdate && renderAssignBlock(viewingRepair.assignedToName, viewingRepair.assignedToEmail)}
                        {viewingRepair.adminRemarks && (
                            <div>
                                <p className="font-semibold mb-1">Admin Remarks</p>
                                <p className="rounded-xl bg-amber-50 p-3 text-gray-800 whitespace-pre-line">
                                    {viewingRepair.adminRemarks}
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            <Modal
                open={canUpdate && Boolean(editRepair)}
                title={`Update Repair #${editRepair?.id || ""}`}
                onClose={() => setEditRepair(null)}
                size="md"
            >
                {editRepair && (
                    <form onSubmit={handleSaveUpdate} className="space-y-4 text-sm">
                        {renderAssignBlock(editRepair.assignedToName, editRepair.assignedToEmail)}

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Status
                            </label>
                            <select
                                value={statusInput}
                                onChange={(e) => setStatusInput(e.target.value as RepairStatus)}
                                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                            >
                                <option value="PENDING">PENDING</option>
                                <option value="ESTIMATE_SENT">ESTIMATE SENT</option>
                                <option value="IN_PROGRESS">IN PROGRESS</option>
                                <option value="COMPLETED">COMPLETED</option>
                                <option value="CANCELLED">CANCELLED</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Estimated Cost (₹)
                            </label>
                            <input
                                type="number"
                                step="0.01"
                                value={costInput}
                                onChange={(e) => setCostInput(e.target.value)}
                                placeholder="e.g., 2500"
                                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Admin Remarks
                            </label>
                            <textarea
                                rows={3}
                                value={remarksInput}
                                onChange={(e) => setRemarksInput(e.target.value)}
                                placeholder="Parts required, technician visit notes..."
                                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setEditRepair(null)}
                                className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-700"
                            >
                                Cancel
                            </button>
                            <button
                                type="submit"
                                disabled={saving}
                                className="rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600 disabled:opacity-50"
                            >
                                {saving ? "Saving..." : "Save Update"}
                            </button>
                        </div>
                    </form>
                )}
            </Modal>
        </main>
    );
}