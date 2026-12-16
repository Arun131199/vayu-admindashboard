import { useEffect, useState } from "react";
import SkeletonBlock from "../../component/Skeleton/SkeletonBlock";
import { getDashboardPeriod, type DashboardPeriod } from "../../service/dashboardApi";
import { reportLoadError } from "../../utils/friendlyError";
import { Empty, Figure, Panel } from "./DashboardParts";
import { COUNT_LABELS, SALES_LABELS, money, words } from "./dashboardFormat";

type Choice = "today" | "week" | "month" | "custom";

const CHOICES: { key: Choice; label: string }[] = [
    { key: "today", label: "Today" },
    { key: "week", label: "Last 7 days" },
    { key: "month", label: "This month" },
    { key: "custom", label: "Custom" },
];

// The server counts Indian days, whatever time zone this computer uses
const todayInIndia = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const daysBefore = (day: string, days: number) => {
    const d = new Date(`${day}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() - days);
    return d.toISOString().slice(0, 10);
};

const dateInput =
    "rounded-md border border-gray-300 bg-white px-2 py-1.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:[color-scheme:dark]";

export default function PeriodSummary() {
    const today = todayInIndia();
    const [choice, setChoice] = useState<Choice>("today");
    const [from, setFrom] = useState(today);
    const [to, setTo] = useState(today);
    const [data, setData] = useState<DashboardPeriod | null>(null);
    const [loading, setLoading] = useState(true);

    const invalid = !from || !to ? "Choose both dates." : from > to ? "The start date must be on or before the end date." : "";

    const choose = (key: Choice) => {
        setChoice(key);
        if (key === "custom") return; // keeps the current dates, ready to change
        setFrom(key === "today" ? today : key === "week" ? daysBefore(today, 6) : `${today.slice(0, 8)}01`);
        setTo(today);
    };

    useEffect(() => {
        if (invalid) return;
        let current = true; // a slow answer for old dates must not replace the new ones
        const load = async () => {
            setLoading(true);
            try {
                const result = await getDashboardPeriod(from, to);
                if (current) setData(result);
            } catch (err) {
                if (!current) return;
                setData(null);
                reportLoadError(err, "Figures for these dates could not be loaded. Please try again");
            } finally {
                if (current) setLoading(false);
            }
        };
        load();
        return () => {
            current = false;
        };
    }, [from, to, invalid]);

    return (
        <Panel title="Summary">
            <div className="mb-4 flex flex-wrap items-center gap-2">
                {CHOICES.map(({ key, label }) => (
                    <button
                        key={key}
                        type="button"
                        aria-pressed={choice === key}
                        onClick={() => choose(key)}
                        className={`cursor-pointer rounded-md px-3 py-1.5 text-sm font-medium ${choice === key
                            ? "bg-yellow-500 text-gray-900"
                            : "bg-gray-100 text-gray-700 hover:bg-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:hover:bg-gray-700"
                            }`}
                    >
                        {label}
                    </button>
                ))}
                {choice === "custom" && (
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                        <label className="flex items-center gap-2">
                            From
                            <input type="date" className={dateInput} value={from} max={today} onChange={(e) => setFrom(e.target.value)} />
                        </label>
                        <label className="flex items-center gap-2">
                            To
                            <input type="date" className={dateInput} value={to} max={today} onChange={(e) => setTo(e.target.value)} />
                        </label>
                    </div>
                )}
            </div>

            {invalid ? (
                <p className="text-sm text-red-600 dark:text-red-400">{invalid}</p>
            ) : loading && !data ? (
                <SkeletonBlock className="h-32 rounded-md" />
            ) : !data ? (
                <Empty>These figures could not be loaded.</Empty>
            ) : data.total === null && data.counts.length === 0 ? (
                <Empty>Your role has no access to sales or booking figures.</Empty>
            ) : (
                <div className={`flex flex-col gap-4 ${loading ? "opacity-50" : ""}`} aria-busy={loading}>
                    {data.total !== null && (
                        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
                            <Figure label="Total sales" value={money(data.total)} />
                            {data.sales.map((s) => (
                                <Figure key={s.key} label={SALES_LABELS[s.key] ?? words(s.key)} value={money(s.amount)} />
                            ))}
                        </div>
                    )}
                    {data.counts.length > 0 && (
                        <div className="grid grid-cols-2 gap-4 border-t border-gray-200 pt-4 md:grid-cols-3 xl:grid-cols-6 dark:border-gray-700">
                            {data.counts.map((c) => (
                                <Figure key={c.key} label={COUNT_LABELS[c.key] ?? words(c.key)} value={c.count} />
                            ))}
                        </div>
                    )}
                </div>
            )}
        </Panel>
    );
}
