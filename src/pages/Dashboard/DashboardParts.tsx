import type { ReactNode } from "react";

export function Panel({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
    return (
        <section className="min-w-0 rounded-xl bg-white p-4 shadow-lg dark:bg-gray-900 dark:text-white">
            <h2 className="text-lg font-semibold">{title}</h2>
            {note && <p className="text-sm text-gray-500 dark:text-gray-400">{note}</p>}
            <div className="mt-3">{children}</div>
        </section>
    );
}

export const Empty = ({ children }: { children: ReactNode }) => (
    <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-400">{children}</p>
);

export function Figure({ label, value }: { label: string; value: string | number }) {
    return (
        <div className="min-w-0">
            <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
            <p className="text-xl font-semibold tabular-nums dark:text-white">{value}</p>
        </div>
    );
}
