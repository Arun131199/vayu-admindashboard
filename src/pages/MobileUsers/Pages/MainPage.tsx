
import { useEffect, useMemo, useState } from "react";
import Table from "../../../component/Table/Table";
import type { ColumnDef } from "../../../component/Table/tableTypes";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { getMobileUsers } from "../../../service/referralCode";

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

const USERS_API_URL = "http://localhost:8083/api/auth/users";

export default function MainPage() {
    const navigate = useNavigate();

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
            console.error("Failed to fetch mobile users:", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchMobileUsers();
    }, []);

    return (
        <main className="flex flex-col gap-4 p-2">
            <h1 className="text-xl font-semibold">Mobile Users</h1>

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
                    showDelete: false
                }}
                
                onViewRow={(row) => navigate(`view/${row.id}`, {
                    state: mobileUsers
                })}
            />
        </main>
    );
}
