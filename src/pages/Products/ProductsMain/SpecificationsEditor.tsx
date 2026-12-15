import { useState } from "react";
import { ClipboardPaste, Plus, Trash2 } from "lucide-react";

export type SpecRow = { key: string; value: string };

export function parseSpecText(text: string): { rows: SpecRow[]; skipped: string[] } {
    const rows: SpecRow[] = [];
    const skipped: string[] = [];
    text
        .split(/\r?\n/)
        .map((l) => l.replace(/^[\s•\-*·]+/, "").trim())
        .filter(Boolean)
        .forEach((line) => {
            const m =
                line.match(/^(.+?)\s*[:：=|]\s*(.+)$/) ||
                line.match(/^(.+?)\t+(.+)$/) ||
                line.match(/^(.+?)\s+[–—-]\s+(.+)$/) ||
                line.match(/^(.+?)\s{2,}(.+)$/);
            if (m && m[1].trim() && m[2].trim()) rows.push({ key: m[1].trim(), value: m[2].trim() });
            else skipped.push(line);
        });
    return { rows, skipped };
}

export function specsToRows(specs?: Record<string, string> | null): SpecRow[] {
    return Object.entries(specs ?? {}).map(([key, value]) => ({ key, value }));
}

export function rowsToSpecs(rows: SpecRow[]): Record<string, string> {
    const out: Record<string, string> = {};
    rows.forEach(({ key, value }) => {
        const k = key.trim();
        const v = value.trim();
        if (k && v) out[k] = v;
    });
    return out;
}

export default function SpecificationsEditor({ rows, onChange }: { rows: SpecRow[]; onChange: (rows: SpecRow[]) => void }) {
    const [bulkOpen, setBulkOpen] = useState(false);
    const [bulk, setBulk] = useState("");
    const [skipped, setSkipped] = useState<string[]>([]);

    const update = (i: number, field: keyof SpecRow, v: string) =>
        onChange(rows.map((r, idx) => (idx === i ? { ...r, [field]: v } : r)));

    const applyBulk = () => {
        const { rows: parsed, skipped: bad } = parseSpecText(bulk);
        const kept = rows.filter((r) => r.key.trim() || r.value.trim());
        const merged = [...kept];
        parsed.forEach((p) => {
            const existing = merged.findIndex((r) => r.key.trim().toLowerCase() === p.key.toLowerCase());
            if (existing >= 0) merged[existing] = p;
            else merged.push(p);
        });
        onChange(merged);
        setSkipped(bad);
        if (bad.length === 0) {
            setBulk("");
            setBulkOpen(false);
        } else {
            setBulk(bad.join("\n"));
        }
    };

    const filled = rows.filter((r) => r.key.trim() && r.value.trim()).length;
    const half = rows.filter((r) => (r.key.trim() && !r.value.trim()) || (!r.key.trim() && r.value.trim())).length;

    return (
        <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-gray-700">
                    Specifications <span className="text-xs font-normal text-gray-500">({filled} added)</span>
                </label>
                <button
                    type="button"
                    onClick={() => setBulkOpen((o) => !o)}
                    className="flex items-center gap-1 rounded-md border border-gray-300 px-2 py-1 text-xs hover:bg-gray-50"
                >
                    <ClipboardPaste size={14} /> Paste from sheet
                </button>
            </div>

            {bulkOpen && (
                <div className="rounded-lg border border-dashed border-gray-300 bg-gray-50 p-3">
                    <p className="mb-2 text-xs text-gray-600">
                        Paste one spec per line. Works with <b>Key: Value</b>, <b>Key = Value</b>, <b>Key - Value</b>, or two columns copied
                        from Excel / a datasheet table.
                    </p>
                    <textarea
                        value={bulk}
                        onChange={(e) => setBulk(e.target.value)}
                        rows={6}
                        placeholder={"Processor: STM32H743 ARM Cortex-M7 @ 480 MHz\nRAM\t1 MB\nFlash = 2 MB\nPWM Outputs - 14"}
                        className="w-full rounded-md border border-gray-300 p-2 font-mono text-xs"
                    />
                    {skipped.length > 0 && (
                        <p className="mt-1 text-xs text-red-600">
                            {skipped.length} line(s) had no separator, so they were not added. They are left in the box above. Add a ":"
                            between the name and the value and click Add again.
                        </p>
                    )}
                    <div className="mt-2 flex gap-2">
                        <button
                            type="button"
                            onClick={applyBulk}
                            disabled={!bulk.trim()}
                            className="rounded-md bg-gray-900 px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50"
                        >
                            Add to list
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setBulkOpen(false);
                                setSkipped([]);
                            }}
                            className="rounded-md px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-100"
                        >
                            Cancel
                        </button>
                    </div>
                </div>
            )}

            <div className="overflow-hidden rounded-lg border border-gray-200">
                {rows.length === 0 && <p className="p-3 text-center text-xs text-gray-500">No specifications yet.</p>}
                {rows.map((r, i) => (
                    <div key={i} className="flex items-center gap-2 border-b border-gray-100 p-2 last:border-b-0">
                        <input
                            value={r.key}
                            onChange={(e) => update(i, "key", e.target.value)}
                            placeholder="Name (eg: Processor)"
                            className="w-2/5 rounded-md border border-gray-300 px-2 py-1.5 text-sm"
                        />
                        <input
                            value={r.value}
                            onChange={(e) => update(i, "value", e.target.value)}
                            placeholder="Value (eg: STM32H743 @ 480 MHz)"
                            className="flex-1 rounded-md border border-gray-300 px-2 py-1.5 text-sm"
                        />
                        <button
                            type="button"
                            onClick={() => onChange(rows.filter((_, idx) => idx !== i))}
                            className="rounded-md p-1.5 text-gray-400 hover:bg-red-50 hover:text-red-600"
                            aria-label="Remove specification"
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                ))}
            </div>

            {half > 0 && <p className="text-xs text-amber-700">{half} row(s) need both a name and a value, otherwise they will not be saved.</p>}

            <button
                type="button"
                onClick={() => onChange([...rows, { key: "", value: "" }])}
                className="flex w-fit items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-yellow-700 hover:bg-yellow-50"
            >
                <Plus size={14} /> Add specification
            </button>
        </div>
    );
}