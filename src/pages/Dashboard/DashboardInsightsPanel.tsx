import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, PackageOpen } from "lucide-react";
import ReusableChart from "../../component/Chart/ReusableChart";
import SkeletonBlock from "../../component/Skeleton/SkeletonBlock";
import { useAuth } from "../../context/AuthContext";
import { hasAnyModuleAccess } from "../../utils/permissions";
import { Empty, Figure, Panel } from "./DashboardParts";
import { SALES_LABELS, money, shortMoney, words } from "./dashboardFormat";
import type { DashboardInsights, DashboardProduct } from "../../service/dashboardApi";

const BASE = "/admin-dashboard/";
const BOOKINGS = "booking_enquiry?view=";

// module: the permission the linked page itself asks for
const ATTENTION: Record<string, { label: string; path: string; module: string }> = {
    ORDERS_TO_SHIP: { label: "Orders to ship", path: `${BOOKINGS}products`, module: "ORDER" },
    REPLACEMENTS: { label: "Replacement requests", path: `${BOOKINGS}replacements`, module: "ORDER" },
    BOOKINGS_WITHOUT_PILOT: { label: "Paid bookings without a pilot", path: `${BOOKINGS}services`, module: "ORDER" },
    PILOT_CANCELLED_JOBS: { label: "Cancelled by the pilot, needs a new one", path: `${BOOKINGS}services`, module: "ORDER" },
    FAILED_ORDER_REFUNDS: { label: "Failed order refunds", path: `${BOOKINGS}products`, module: "ORDER" },
    FAILED_REFUNDS: { label: "Failed service refunds", path: `${BOOKINGS}services`, module: "ORDER" },
    RPC_REVIEW: { label: "RPC registrations to review", path: `${BOOKINGS}rpc`, module: "ORDER" },
    PILOT_KYC: { label: "Pilot documents to check", path: "pilots", module: "SERVICE_ENROLLMENT" },
    PAYOUT_ACCOUNTS: { label: "Pilot payout accounts to verify", path: "pilots", module: "SERVICE_ENROLLMENT" },
    LOW_STOCK: { label: "Products low on stock", path: "products", module: "PRODUCT" },
    REPAIRS: { label: "New repair requests", path: "drone-repair-requests", module: "REPAIR" },
    BUSINESS_ENQUIRIES: { label: "New business enquiries", path: "business-requests", module: "BUSINESS_ENQUIRY" },
    JOB_APPLICATIONS: { label: "New job applications", path: "create-jobs", module: "JOB" },
    OVERDUE_TASKS: { label: "Overdue tasks", path: "tasks", module: "TASK" },
};

const date = (value: string) =>
    new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

function ProductList({ items, value }: { items: DashboardProduct[]; value: (p: DashboardProduct) => ReactNode }) {
    return (
        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
            {items.map((p) => (
                <li key={p.id} className="flex items-center gap-3 py-2">
                    {p.image ? (
                        <img src={p.image} alt="" className="h-9 w-9 shrink-0 rounded-md object-cover" />
                    ) : (
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-gray-100 text-gray-400 dark:bg-gray-800">
                            <PackageOpen size={16} />
                        </span>
                    )}
                    <span className="min-w-0 flex-1 truncate text-sm" title={p.name}>{p.name}</span>
                    <span className="shrink-0 text-sm font-semibold tabular-nums">{value(p)}</span>
                </li>
            ))}
        </ul>
    );
}

export default function DashboardInsightsPanel({ data, loading }: { data: DashboardInsights | null; loading: boolean }) {
    const { permissions } = useAuth();
    const can = (module: string) => hasAnyModuleAccess(permissions, module);

    if (loading) {
        return (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3" aria-busy="true">
                <SkeletonBlock className="h-80 rounded-xl lg:col-span-2" />
                <SkeletonBlock className="h-80 rounded-xl" />
            </div>
        );
    }
    if (!data) return null;

    const { sales, attention, topProducts, lowStock, upcomingBatches, recentOrders, pilots } = data;

    return (
        <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
                {sales && (
                    <div className="lg:col-span-2">
                        <Panel
                            title="Sales by month"
                            note="Cash on delivery counts as paid once delivered. Courses and RPC use today's price, before coupons."
                        >
                            <div className="mb-2 flex flex-wrap gap-x-10 gap-y-2">
                                <Figure label="This month" value={money(sales.thisMonth)} />
                                <Figure label="Last month" value={money(sales.lastMonth)} />
                            </div>
                            <ReusableChart
                                bare
                                stacked
                                type="bar"
                                height={260}
                                series={sales.series.map((s) => ({ name: SALES_LABELS[s.key] ?? words(s.key), data: s.values }))}
                                categories={sales.months}
                                formatAxis={shortMoney}
                                formatValue={money}
                            />
                        </Panel>
                    </div>
                )}

                <Panel title="Needs attention">
                    {attention.length === 0 ? (
                        <Empty>Nothing is waiting right now.</Empty>
                    ) : (
                        <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                            {attention.map((item) => {
                                const info = ATTENTION[item.key];
                                const row = (
                                    <>
                                        <span className="min-w-0 flex-1 text-sm">{info?.label ?? words(item.key)}</span>
                                        <span className="min-w-8 rounded-full bg-amber-100 px-2 py-0.5 text-center text-sm font-semibold tabular-nums text-amber-800">
                                            {item.count}
                                        </span>
                                    </>
                                );
                                return (
                                    <li key={item.key}>
                                        {info && can(info.module) ? (
                                            <Link
                                                to={BASE + info.path}
                                                className="flex items-center gap-2 rounded-md px-1 py-2.5 hover:bg-gray-100 dark:hover:bg-gray-800"
                                            >
                                                {row}
                                                <ChevronRight size={16} className="shrink-0 text-gray-400" />
                                            </Link>
                                        ) : (
                                            <div className="flex items-center gap-2 px-1 py-2.5">{row}</div>
                                        )}
                                    </li>
                                );
                            })}
                        </ul>
                    )}
                </Panel>

                {pilots && (
                    <Panel title="Pilots">
                        <div className="grid grid-cols-3 gap-4">
                            <Figure label="Approved" value={pilots.approved} />
                            <Figure label="Online now" value={pilots.online} />
                            <Figure label="Active jobs" value={pilots.onJob} />
                        </div>
                    </Panel>
                )}

                {can("PRODUCT") && (
                    <>
                        <Panel title="Best-selling products">
                            {topProducts.length === 0
                                ? <Empty>No products sold yet.</Empty>
                                : <ProductList items={topProducts} value={(p) => `${p.sold} sold`} />}
                        </Panel>
                        <Panel title="Low stock" note="5 or fewer left">
                            {lowStock.length === 0
                                ? <Empty>All products have enough stock.</Empty>
                                : (
                                    <ProductList
                                        items={lowStock}
                                        value={(p) => (
                                            <span className={p.stock <= 0 ? "text-red-600 dark:text-red-400" : ""}>
                                                {p.stock <= 0 ? "Out of stock" : `${p.stock} left`}
                                            </span>
                                        )}
                                    />
                                )}
                        </Panel>
                    </>
                )}
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                {can("ORDER") && (
                    <Panel title="Recent orders">
                        {recentOrders.length === 0 ? <Empty>No orders yet.</Empty> : (
                            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                                {recentOrders.map((o) => (
                                    <li key={o.id} className="flex items-center gap-3 py-2">
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium">{o.customer}</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">{o.orderId} · {date(o.orderedAt)}</p>
                                        </div>
                                        <div className="shrink-0 text-right">
                                            <p className="text-sm font-semibold tabular-nums">{money(o.amount)}</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                                {words(o.status)}{o.paymentType === "CASH_ON_DELIVERY" ? " · COD" : ""}
                                            </p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Panel>
                )}

                {(can("RPC") || can("COURSE_ENROLLMENT")) && (
                    <Panel title="Upcoming batches">
                        {upcomingBatches.length === 0 ? <Empty>No upcoming batches.</Empty> : (
                            <ul className="divide-y divide-gray-200 dark:divide-gray-700">
                                {upcomingBatches.map((b) => (
                                    <li key={`${b.type}-${b.id}`} className="flex items-center gap-3 py-2">
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-medium" title={b.name}>{b.name}</p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">{date(b.date)}</p>
                                        </div>
                                        <div className="w-28 shrink-0">
                                            <p className="text-right text-sm tabular-nums">{b.booked} of {b.capacity} seats</p>
                                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
                                                <div
                                                    className="h-full rounded-full bg-amber-500"
                                                    style={{ width: `${b.capacity ? Math.min(100, (b.booked / b.capacity) * 100) : 0}%` }}
                                                />
                                            </div>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Panel>
                )}
            </div>
        </div>
    );
}
