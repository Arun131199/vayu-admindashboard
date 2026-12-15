
import { reportLoadError } from "../../../utils/friendlyError";
import { useEffect, useMemo, useState } from "react";
import Table from "../../../component/Table/Table";
import type { ColumnDef } from "../../../component/Table/tableTypes";
import { useNavigate } from "react-router-dom";
import {
    downloadMobileUserImportTemplate,
    exportMobileUsers,
    getMobileUsers,
    importMobileUsers,
    type MobileUserExportType,
} from "../../../service/referralCode";
import { toast } from "sonner";
import { useAuth } from "../../../context/AuthContext";
import { hasPermission } from "../../../utils/permissions";

export interface MobileAppUsers {
    id: number;
    userName: string;
    usrId: string;
    userEmail: string;
    userPhone: string;
    profileImage: string | null;
    referralCode: string | null;
    referralCount: number;
    referredById: number | null;
    createdAt: string;
}

export default function MainPage() {
    const navigate = useNavigate();
    const { permissions } = useAuth();
    const canImport = hasPermission(permissions, "USER", "WRITE");

    const [mobileUsers, setMobileUsers] = useState<MobileAppUsers[]>([]);
    const [loading, setLoading] = useState(false);

    const liveColumns = useMemo<ColumnDef<MobileAppUsers>[]>(() => [
        {
            header: "User ID",
            accessor: "id",
            key: "id",
            cell: (row) => <span>{row.id}</span>,
            sortable: true
        },
        {
            header: "User Name",
            accessor: "userName",
            key: "name",
            cell: (row) => <span>{row.userName}</span>,
            sortable: true
        },
        {
            header: "User Email",
            accessor: "userEmail",
            key: "email",
            cell: (row) => <span>{row.userEmail}</span>,
            sortable: true
        },
        {
            header: "User Phone",
            accessor: "userPhone",
            key: "mobile",
            cell: (row) => <span>{row.userPhone}</span>,
            sortable: true
        },
        {
            key: "referralCode",
            header: "Referral Code",
            accessor: "referralCode",
            cell: (row: MobileAppUsers) => (
                <span className="font-medium text-yellow-600">
                    {row.referralCode || "Not Generated"}
                </span>
            )
        },
        {
            key: "referralCount",
            header: "Referred Users",
            accessor: "referralCount",
            cell: (row: MobileAppUsers) => (
                <span className="font-semibold">
                    {row.referralCount}
                </span>
            )
        },
        {
            header: "Profile Image",
            accessor: "profileImage",
            key: "profileImage",
            cell: (row) => (
                <div className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-gray-300">
                    <img
                        src={row.profileImage || "/default-avatar.png"}
                        alt={row.userName}
                        className="h-full w-full rounded-full object-cover"
                        loading="lazy"
                    />
                </div>
            )
        }
    ], []);

    const fetchMobileUsers = async () => {
        try {
            setLoading(true);
            const response = await getMobileUsers();;
            const users = response ?? [];
            const formattedUsers: MobileAppUsers[] = users.map(
                (user: any) => ({
                    id: user.id,
                    usrId: `USR-${user.id}`,
                    userName: user.name,
                    userEmail: user.email,
                    userPhone: user.mobile,
                    profileImage: user.profileImage,
                    referralCode: user.referralCode,
                    referralCount: user.referralCount ?? 0,
                    referredById: user.referredById,
                    createdAt: user.createdAt,
                })
            );

            setMobileUsers(formattedUsers);

        } catch (error) {
            reportLoadError(error, "Mobile users could not be loaded. Please refresh and try again");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMobileUsers();
    }, []);

    // Table passes the selected row keys (String(row.id)); none selected = export everything.
    const handleExportFile = async (format: string, selectedIds: string[]) => {
        await exportMobileUsers(
                format.toUpperCase() as MobileUserExportType,
                selectedIds.map(Number)
            );
    };

    const handleImportFile = async (file: File) => {
        const summary = await importMobileUsers(file);
        await fetchMobileUsers();
        return summary;
    };

    return (
        <main className="flex flex-col gap-4 p-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <h1 className="text-xl font-semibold">Mobile Users</h1>
                {canImport && (
                    <button
                        type="button"
                        onClick={() => downloadMobileUserImportTemplate().catch(() => toast.error("Failed to download template"))}
                        className="rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    >
                        Download Import Template
                    </button>
                )}
            </div>

            <Table
                data={mobileUsers}
                columns={liveColumns}
                rowKey={(row) => String(row.id)}
                mode="client"
                onRefresh={fetchMobileUsers}
                loading={loading}
                showRowActions
                tableActionFeatures={{
                    showView: true,
                    showEdit: false,
                    showDelete: false,
                    showExport: true,
                    showImport: canImport,
                }}
                onExportFile={handleExportFile}
                onImportFile={canImport ? handleImportFile : undefined}

                onViewRow={(row) => navigate(`view/${row.id}`, {
                    state: mobileUsers
                })}
            />
        </main>
    );
}
