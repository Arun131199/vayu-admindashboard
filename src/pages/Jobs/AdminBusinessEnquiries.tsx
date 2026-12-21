import { reportLoadError } from "../../utils/friendlyError";
import { useCallback, useEffect, useMemo, useState } from "react";
import {  Eye, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage, request } from "../../utils/examApi";
import type { ColumnDef } from "../../component/Table/tableTypes";
import Table from "../../component/Table/Table";
import Modal from "../../component/Table/Modal";
import { hasPermission } from "../../utils/permissions";
import { archiveRecords, getArchivedIds, restoreRecord } from "../../service/archiveApi";
import { confirmDialog } from "../../component/Popup/confirmDialog";


export type BusinessEnquiryStatus =
    | "NEW"
    | "IN_REVIEW"
    | "QUOTATION_SENT"
    | "CLOSED"
    | "REJECTED";

export type BusinessEnquiryItem = {
    id: number;
    userId: number | null;
    contactName: string | null;
    contactEmail: string | null;
    contactMobile: string | null;
    serviceType: string;
    organisation: string;
    requirement: string;
    status: BusinessEnquiryStatus;
    adminNotes: string | null;
    createdAt: string;
    updatedAt: string;
    assignedToUserId?: number | null;
    assignedToName: string | null;
    assignedToEmail: string | null;
};

export type CompanyUserOption = {
    id: number;
    name: string;
    email?: string;
    roleName?: string;
};

export default function AdminBusinessEnquiries() {
    const { permissions } = useAuth();
    const canUpdate = hasPermission(permissions, "BUSINESS_ENQUIRY", "UPDATE");
    const canDelete = hasPermission(permissions, "BUSINESS_ENQUIRY", "DELETE");
    const [enquiries, setEnquiries] = useState<BusinessEnquiryItem[]>([]);
    const [loading, setLoading] = useState(false);
    const [viewingEnquiry, setViewingEnquiry] = useState<BusinessEnquiryItem | null>(null);
    const [editingEnquiry, setEditingEnquiry] = useState<BusinessEnquiryItem | null>(null);
    const [statusInput, setStatusInput] = useState<BusinessEnquiryStatus>("NEW");
    const [notesInput, setNotesInput] = useState("");
    const [saving, setSaving] = useState(false);
    const [companyUsers, setCompanyUsers] = useState<CompanyUserOption[]>([]);
    const [assigneeInput, setAssigneeInput] = useState<string>("");
    const [confirmingAssign, setConfirmingAssign] = useState(false);

    const loadEnquiries = useCallback(async () => {
        setLoading(true);
        try {
            const list = await request<BusinessEnquiryItem[]>("/admin/business-enquiries");
            setEnquiries(list ?? []);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadEnquiries();
    }, [loadEnquiries]);

    const [viewMode, setViewMode] = useState<"live" | "archived">("live");
    const [archivedIds, setArchivedIds] = useState<Set<number>>(new Set());

    const loadArchivedIds = useCallback(async () => {
        try {
            const ids = await getArchivedIds("BUSINESS");
            setArchivedIds(new Set(ids));
        } catch (err) {
            reportLoadError(err, "Archived enquiries could not be loaded. Please refresh and try again");
        }
    }, []);

    useEffect(() => {
        loadArchivedIds();
    }, [loadArchivedIds]);

    const handleArchiveSelected = async (rows: BusinessEnquiryItem[]) => {
        await archiveRecords("BUSINESS", rows.map((r) => r.id));
        await loadArchivedIds();
    };

    const handleRestore = async (row: BusinessEnquiryItem) => {
        if (!(await confirmDialog({ title: "Restore?", message: "Restore this business enquiry back to active enquiries?", type: "info", confirmText: "Restore" }))) return;
        try {
            await restoreRecord("BUSINESS", row.id);
            toast.success("Business enquiry restored");
            await loadArchivedIds();
        } catch (err) {
            toast.error(getErrorMessage(err));
        }
    };

    const visibleEnquiries = useMemo(
        () => enquiries.filter((e) => (viewMode === "archived") === archivedIds.has(e.id)),
        [enquiries, archivedIds, viewMode]
    );

    const handleSaveUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingEnquiry) return;
        setSaving(true);
        try {
            const updated = await request<BusinessEnquiryItem>(
                `/admin/business-enquiries/${editingEnquiry.id}`,
                {
                    method: "PATCH",
                    body: JSON.stringify({
                        status: statusInput,
                        adminNotes: notesInput.trim() || null,
                    }),
                }
            );
            setEnquiries((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
            setEditingEnquiry(null);
            toast.success("Business enquiry updated");
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteRow = async (item: BusinessEnquiryItem) => {
        await request<void>(`/admin/business-enquiries/${item.id}`, { method: "DELETE" });
        setEnquiries((prev) => prev.filter((e) => e.id !== item.id));
        if (viewingEnquiry?.id === item.id) setViewingEnquiry(null);
    };

    const loadCompanyUsers = useCallback(async () => {
        try {
            const list = await request<CompanyUserOption[]>("/admin/business-enquiries/assignees");
            setCompanyUsers(list ?? []);
        } catch (err) {
            reportLoadError(err, "Staff list could not be loaded. Please refresh and try again");
        }
    }, []);

    const columns = useMemo<ColumnDef<BusinessEnquiryItem>[]>(
        () => [
            {
                key: "id",
                header: "ID",
                accessor: "id",
                cell: (row) => <span className="font-semibold">#{row.id}</span>,
            },
            {
                key: "organisation",
                header: "Organisation",
                accessor: "organisation",
                cell: (row) => (
                    <div>
                        <p className="font-semibold text-gray-900 dark:text-white">
                            {row.organisation}
                        </p>
                        <p className="text-xs text-gray-500">
                            {row.contactName || "User"} · {row.contactMobile || row.contactEmail || "-"}
                        </p>
                    </div>
                ),
            },
            {
                key: "serviceType",
                header: "Service Type",
                accessor: "serviceType",
            },
            {
                key: "requirement",
                header: "Requirement",
                accessor: "requirement",
                cell: (row) => (
                    <span className="line-clamp-2 max-w-xs text-xs text-gray-700 dark:text-gray-300">
                        {row.requirement}
                    </span>
                ),
            },
            {
                key: "status",
                header: "Status",
                accessor: "status",
                cell: (row) => (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                        {row.status.replace("_", " ")}
                    </span>
                ),
            },
            {
                key: "assignedToName",
                header: "Assigned To",
                accessor: "assignedToName",
                cell: (row) => (
                    <span className="text-xs font-medium text-gray-800 dark:text-gray-200">
                        {row.assignedToName || "Unassigned"}
                    </span>
                ),
            },
        ],
        []
    );

    const openEditModal = (item: BusinessEnquiryItem) => {
        setEditingEnquiry(item);
        setStatusInput(item.status);
        setNotesInput(item.adminNotes || "");
        setAssigneeInput(item.assignedToUserId ? String(item.assignedToUserId) : "");
    };

    const handleConfirmAssign = async () => {
        const targetEnquiry = editingEnquiry ?? viewingEnquiry;
        if (!targetEnquiry) {
            toast.error("No enquiry selected");
            return;
        }
        if (!assigneeInput) {
            toast.error("Please select a company user first");
            return;
        }

        setConfirmingAssign(true);
        try {
            const updated = await request<BusinessEnquiryItem>(
                `/admin/business-enquiries/${targetEnquiry.id}`,
                {
                    method: "PATCH",
                    body: JSON.stringify({
                        assignedToUserId: Number(assigneeInput),
                    }),
                }
            );
            setEnquiries((prev) =>
                prev.map((item) => (item.id === updated.id ? updated : item))
            );
            if (viewingEnquiry?.id === updated.id) setViewingEnquiry(updated);
            if (editingEnquiry?.id === updated.id) setEditingEnquiry(updated);
            toast.success(`Assigned to ${updated.assignedToName}`);
        } catch (err) {
            toast.error(getErrorMessage(err));
        } finally {
            setConfirmingAssign(false);
        }
    };

    useEffect(() => {
        loadEnquiries();
        loadCompanyUsers();
    }, [loadEnquiries, loadCompanyUsers]);

    return (
        <main className="space-y-6">
            {viewMode === "archived" && (
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Archived Business Requests</h2>
                    <button
                        type="button"
                        onClick={() => setViewMode("live")}
                        className="rounded-lg bg-gray-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-gray-600"
                    >
                        ← Back to Active
                    </button>
                </div>
            )}
            <section>
                <Table<BusinessEnquiryItem>
                    key={viewMode}
                    mode="client"
                    data={visibleEnquiries}
                    columns={columns}
                    rowKey={(row) => String(row.id)}
                    dateFilterAccessor="createdAt"
                    loading={loading}
                    onRefresh={async () => { await loadEnquiries(); await loadArchivedIds(); }}
                    onDeleteRow={canDelete && viewMode === "live" ? handleDeleteRow : undefined}
                    showRowActions
                    tableActionFeatures={{
                        showImport: false,
                        showExport: false,
                        showArchive: viewMode === "live" && canUpdate,
                    }}
                    onArchiveSelected={viewMode === "live" && canUpdate ? handleArchiveSelected : undefined}
                    onShowArchive={() => setViewMode("archived")}
                    renderRowActions={(row) => (
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={() => setViewingEnquiry(row)}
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
                                        toast.success("Enquiry deleted");
                                    } catch (err) {
                                        toast.error(getErrorMessage(err));
                                    }
                                }}
                                className="rounded-lg p-1.5 text-red-500 hover:bg-red-50"
                                title="Delete Enquiry"
                            >
                                <Trash2 size={15} />
                            </button>}
                        </div>
                    )}
                />
            </section>

            <Modal
                open={Boolean(viewingEnquiry)}
                title={`Business Enquiry #${viewingEnquiry?.id || ""}`}
                onClose={() => setViewingEnquiry(null)}
                size="md"
            >
                {viewingEnquiry && (
                    <div className="space-y-3 text-sm">
                        <p>
                            <span className="font-semibold">Organisation: </span>
                            {viewingEnquiry.organisation}
                        </p>
                        <p>
                            <span className="font-semibold">Service Type: </span>
                            {viewingEnquiry.serviceType}
                        </p>
                        <p>
                            <span className="font-semibold">Contact: </span>
                            {viewingEnquiry.contactName || "-"} ({viewingEnquiry.contactMobile || "-"} ·{" "}
                            {viewingEnquiry.contactEmail || "-"})
                        </p>
                        <div>
                            <p className="font-semibold mb-1">Requirement Details</p>
                            <p className="rounded-xl bg-gray-50 p-3 text-gray-700 whitespace-pre-line">
                                {viewingEnquiry.requirement}
                            </p>
                        </div>
                        {canUpdate && (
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
                                            {user.name} ({user.email})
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
                            {viewingEnquiry?.assignedToName && (
                                <p className="mt-1.5 text-xs text-green-700 font-medium">
                                    Currently assigned to: {viewingEnquiry.assignedToName}{" "}
                                    {viewingEnquiry.assignedToEmail ? `(${viewingEnquiry.assignedToEmail})` : ""}
                                </p>
                            )}
                        </div>
                        )}
                        {viewingEnquiry.adminNotes && (
                            <div>
                                <p className="font-semibold mb-1">Admin Notes</p>
                                <p className="rounded-xl bg-amber-50 p-3 text-gray-800 whitespace-pre-line">
                                    {viewingEnquiry.adminNotes}
                                </p>
                            </div>
                        )}
                    </div>
                )}
            </Modal>

            <Modal
                open={canUpdate && Boolean(editingEnquiry)}
                title={`Update Enquiry #${editingEnquiry?.id || ""}`}
                onClose={() => setEditingEnquiry(null)}
                size="md"
            >
                {editingEnquiry && (
                    <form onSubmit={handleSaveUpdate} className="space-y-4 text-sm">
                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Status
                            </label>
                            <select
                                value={statusInput}
                                onChange={(e) => setStatusInput(e.target.value as BusinessEnquiryStatus)}
                                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                            >
                                <option value="NEW">NEW</option>
                                <option value="IN_REVIEW">IN REVIEW</option>
                                <option value="QUOTATION_SENT">QUOTATION SENT</option>
                                <option value="CLOSED">CLOSED</option>
                                <option value="REJECTED">REJECTED</option>
                            </select>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-gray-700 mb-1">
                                Admin Notes
                            </label>
                            <textarea
                                rows={3}
                                value={notesInput}
                                onChange={(e) => setNotesInput(e.target.value)}
                                placeholder="Quotation details, follow-up date, assigned team..."
                                className="w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
                            />
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setEditingEnquiry(null)}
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