import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { useAuth } from "../../context/AuthContext";
import { formatDateTime, getErrorMessage } from "../../utils/examApi";
import { hasPermission } from "../../utils/permissions";
import {
    SEGMENTS,
    getRules,
    runAutomation,
    updateRule,
    type AutoRunResult,
    type NotificationRule,
    type RulePayload,
} from "../../utils/notificationApi";
import { confirmDialog } from "../../component/Popup/confirmDialog";

interface RuleCardProps {
    rule: NotificationRule;
    onSaved: () => void;
    canUpdate: boolean;
}

const toPayload = (rule: NotificationRule): RulePayload => ({
    enabled: rule.enabled,
    title: rule.title,
    body: rule.body,
    delayHours: rule.delayHours,
    repeatHours: rule.repeatHours,
    maxReminders: rule.maxReminders,
    maxAgeHours: rule.maxAgeHours,
});

function RuleCard({ rule, onSaved, canUpdate }: RuleCardProps) {
    const [draft, setDraft] = useState<RulePayload>(toPayload(rule));
    const [saving, setSaving] = useState<boolean>(false);

    useEffect(() => {
        setDraft(toPayload(rule));
    }, [rule]);

    const option = SEGMENTS.find((item) => item.value === rule.segment);
    const dirty = JSON.stringify(draft) !== JSON.stringify(toPayload(rule));

    const handleSave = async () => {
        setSaving(true);
        try {
            await updateRule(rule.segment, draft);
            toast.success(`${option?.label ?? rule.segment} rule saved`);
            onSaved();
        } catch (error) {
            console.error(error);
            toast.error(getErrorMessage(error));
        } finally {
            setSaving(false);
        }
    };

    const numberField = (label: string, key: "delayHours" | "repeatHours" | "maxReminders" | "maxAgeHours") => (
        <div className="flex flex-col gap-1">
            <label className="text-xs font-semibold text-gray-600">{label}</label>
            <input
                type="number"
                min={0}
                value={draft[key]}
                disabled={!canUpdate}
                onChange={(e) => setDraft((prev) => ({ ...prev, [key]: Number(e.target.value) }))}
                className="w-28 rounded-md border border-gray-300 px-2 py-1"
            />
        </div>
    );

    return (
        <div
            className={`flex flex-col gap-3 rounded-md border p-4 shadow ${draft.enabled ? "border-green-300 bg-white" : "border-gray-200 bg-gray-50"
                }`}
        >
            <div className="flex items-center justify-between">
                <div>
                    <h3 className="font-semibold">{option?.label ?? rule.segment}</h3>
                    <p className="text-xs text-gray-500">
                        {option?.group} · last updated {formatDateTime(rule.updatedAt)} by {rule.updatedBy ?? "-"}
                    </p>
                </div>
                <label className="flex items-center gap-2 text-sm font-semibold">
                    <input
                        type="checkbox"
                        checked={draft.enabled}
                        disabled={!canUpdate}
                        onChange={(e) => setDraft((prev) => ({ ...prev, enabled: e.target.checked }))}
                    />
                    {draft.enabled ? "Enabled" : "Disabled"}
                </label>
            </div>

            <input
                type="text"
                maxLength={100}
                value={draft.title}
                disabled={!canUpdate}
                onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                className="rounded-md border border-gray-300 px-3 py-2"
                placeholder="Notification title"
            />
            <textarea
                rows={2}
                maxLength={500}
                value={draft.body}
                disabled={!canUpdate}
                onChange={(e) => setDraft((prev) => ({ ...prev, body: e.target.value }))}
                className="rounded-md border border-gray-300 px-3 py-2"
                placeholder="Message ({name} = user's first name)"
            />

            <div className="flex flex-wrap gap-4">
                {numberField("Send after (hours)", "delayHours")}
                {numberField("Repeat every (hours)", "repeatHours")}
                {numberField("Max reminders", "maxReminders")}
                {numberField("Stop after (hours)", "maxAgeHours")}
            </div>

            {canUpdate && <div>
                <button
                    type="button"
                    disabled={!dirty || saving}
                    onClick={handleSave}
                    className="rounded-md bg-amber-500 px-5 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {saving ? "Saving..." : "Save"}
                </button>
            </div>}
        </div>
    );
}

export default function NotificationRules() {
    const { permissions } = useAuth();
    const canWrite = hasPermission(permissions, "NOTIFICATION_RULE", "WRITE");
    const canUpdate = hasPermission(permissions, "NOTIFICATION_RULE", "UPDATE");
    const [rules, setRules] = useState<NotificationRule[]>([]);
    const [result, setResult] = useState<AutoRunResult | null>(null);
    const [running, setRunning] = useState<boolean>(false);

    const loadRules = useCallback(async () => {
        try {
            const data = await getRules();
            setRules(data ?? []);
        } catch (error) {
            console.error(error);
            toast.error(getErrorMessage(error));
        }
    }, []);

    useEffect(() => {
        loadRules();
    }, [loadRules]);

    const handleRun = async (dryRun: boolean) => {
        if (!dryRun) {
            const confirmed = await confirmDialog({
                title: "Run the cycle now?",
                message: "Eligible users will get a real push notification.",
                type: "warning",
                confirmText: "Run now",
            });
            if (!confirmed) return;
        }
        setRunning(true);
        try {
            const data = await runAutomation(dryRun, dryRun);
            setResult(data);
            toast.success(data.message);
        } catch (error) {
            console.error(error);
            toast.error(getErrorMessage(error));
        } finally {
            setRunning(false);
        }
    };

    return (
        <main className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold">Automatic Notifications</h1>
                    <p className="text-sm text-gray-500">
                        Runs every 15 minutes between 9 AM and 9 PM IST. Max 2 automatic notifications per user per day.
                    </p>
                </div>
                <div className="flex gap-2">
                    <button
                        type="button"
                        disabled={running}
                        onClick={() => handleRun(true)}
                        className="rounded-md border border-amber-500 bg-white px-4 py-2 text-sm font-semibold text-amber-600 hover:bg-amber-50 disabled:opacity-50"
                    >
                        Preview (dry run)
                    </button>
                    {canWrite && <button
                        type="button"
                        disabled={running}
                        onClick={() => handleRun(false)}
                        className="rounded-md bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
                    >
                        Run now
                    </button>}
                </div>
            </div>

            {result && (
                <div className="rounded-md border border-gray-200 bg-gray-100 p-4">
                    <p className="font-semibold">
                        {result.message} · {result.queued} user(s)
                    </p>
                    {Object.keys(result.perSegment).length > 0 && (
                        <ul className="mt-2 text-sm text-gray-700">
                            {Object.entries(result.perSegment).map(([segment, count]) => (
                                <li key={segment}>
                                    {SEGMENTS.find((item) => item.value === segment)?.label ?? segment}: {count}
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {rules.map((rule) => (
                    <RuleCard key={rule.segment} rule={rule} onSaved={loadRules} canUpdate={canUpdate} />
                ))}
            </div>
        </main>
    );
}