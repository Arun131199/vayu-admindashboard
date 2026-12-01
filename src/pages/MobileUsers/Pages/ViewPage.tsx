
import axios from "axios";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import type { MobileAppUsers } from "./MainPage";
import { getReferralById } from "../../../service/referralCode";

const USERS_API_URL = "http://localhost:8083/api/auth/users";

export default function ViewPage() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();

    const [user, setUser] = useState<MobileAppUsers | null>(null);
    const [loading, setLoading] = useState(true);
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        if (!id) {
            setErrorMessage("User ID is missing.");
            setLoading(false);
            return;
        }

        const controller = new AbortController();

        const fetchUser = async () => {
            setLoading(true);
            setErrorMessage("");

            try {
                const response = await getReferralById(Number(id))
                const userData = response;

                if (!userData) {
                    throw new Error("User details not found");
                }

                const formattedUser: MobileAppUsers = {
                    id: userData.id,
                    usrId: `USR-${userData.id}`,
                    userName: userData.name,
                    userEmail: userData.email,
                    userPhone: userData.mobile,
                    profileImage: userData.profileImage,
                    referralCode: userData.referralCode,
                    referralCount: userData.referralCount ?? 0,
                    referredById: userData.referredById,
                    createdAt: userData.createdAt,
                };

                setUser(formattedUser);

            } catch (error) {
                if (axios.isCancel(error)) return;

                console.error("Error fetching mobile user details:", error);
                setErrorMessage("Unable to load user details. Please try again.");
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        void fetchUser();

        return () => controller.abort();
    }, [id]);

    return (
        <main className="space-y-4 p-4">
            <button
                type="button"
                onClick={() => navigate(-1)}
                className="rounded-md border border-gray-300 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-white dark:hover:bg-gray-800"
            >
                Back
            </button>

            <h1 className="text-xl font-semibold">
                Mobile User Details
            </h1>

            {loading && (
                <p className="text-sm text-gray-600">
                    Loading user details...
                </p>
            )}

            {!loading && errorMessage && (
                <p role="alert" className="text-sm text-red-600">
                    {errorMessage}
                </p>
            )}

            {!loading && user && (
                <section className="max-w-2xl space-y-5 rounded-lg border border-gray-200 bg-white p-6 dark:border-gray-700 dark:bg-gray-900">

                    {user.profileImage && (
                        <img
                            src={user.profileImage}
                            alt={user.userName}
                            className="h-24 w-24 rounded-full object-cover"
                        />
                    )}

                    <dl className="grid gap-4 sm:grid-cols-2">
                        <div>
                            <dt className="text-sm text-gray-500">User ID</dt>
                            <dd className="font-medium">{user.usrId}</dd>
                        </div>

                        <div>
                            <dt className="text-sm text-gray-500">Name</dt>
                            <dd className="font-medium">{user.userName}</dd>
                        </div>

                        <div>
                            <dt className="text-sm text-gray-500">Email</dt>
                            <dd className="font-medium">{user.userEmail}</dd>
                        </div>

                        <div>
                            <dt className="text-sm text-gray-500">Phone</dt>
                            <dd className="font-medium">{user.userPhone}</dd>
                        </div>

                        <div>
                            <dt className="text-sm text-gray-500">Referral Code</dt>
                            <dd className="font-semibold text-yellow-600">
                                {user.referralCode || "Not Generated"}
                            </dd>
                        </div>

                        <div>
                            <dt className="text-sm text-gray-500">Referred Users</dt>
                            <dd className="font-semibold">
                                {user.referralCount}
                            </dd>
                        </div>

                        <div>
                            <dt className="text-sm text-gray-500">Referred By User ID</dt>
                            <dd className="font-medium">
                                {user.referredById ?? "N/A"}
                            </dd>
                        </div>

                        <div>
                            <dt className="text-sm text-gray-500">Created At</dt>
                            <dd className="font-medium">
                                {user.createdAt
                                    ? new Date(user.createdAt).toLocaleString()
                                    : "N/A"}
                            </dd>
                        </div>
                    </dl>
                </section>
            )}
        </main>
    );
}
