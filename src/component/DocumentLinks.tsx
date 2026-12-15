import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Download, FileText, Loader2, X } from "lucide-react";
import { errorText } from "../utils/friendlyError";

export interface DocumentLink {
    label: string;
    load: (signal: AbortSignal) => Promise<Blob>;
}

type FileKind = { mime: string; ext: string };

// Uploaded documents are stored without a file type, so the browser cannot show them by itself.
// The first bytes tell what the file really is.
function detectKind(bytes: Uint8Array): FileKind | null {
    const starts = (...sig: number[]) => sig.every((b, i) => bytes[i] === b);
    if (starts(0xff, 0xd8, 0xff)) return { mime: "image/jpeg", ext: "jpg" };
    if (starts(0x89, 0x50, 0x4e, 0x47)) return { mime: "image/png", ext: "png" };
    if (starts(0x25, 0x50, 0x44, 0x46)) return { mime: "application/pdf", ext: "pdf" };
    return null;
}

function DocumentViewer({ label, load, onClose }: DocumentLink & { onClose: () => void }) {
    const [file, setFile] = useState<{ src: string; kind: FileKind | null } | null>(null);
    const [error, setError] = useState("");

    useEffect(() => {
        const controller = new AbortController();
        let src = "";
        (async () => {
            try {
                const data = await (await load(controller.signal)).arrayBuffer();
                if (controller.signal.aborted) return;
                const kind = detectKind(new Uint8Array(data, 0, Math.min(8, data.byteLength)));
                src = URL.createObjectURL(new Blob([data], { type: kind?.mime ?? "application/octet-stream" }));
                setFile({ src, kind });
            } catch (e) {
                if (!controller.signal.aborted) {
                    console.error("Document view failed", e);
                    setError(errorText(e, "This document could not be opened. Please try again"));
                }
            }
        })();
        return () => {
            controller.abort();
            if (src) URL.revokeObjectURL(src);
        };
    }, [load]);

    useEffect(() => {
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [onClose]);

    return createPortal(
        <div
            className="fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4"
            onClick={(e) => {
                e.stopPropagation();
                onClose();
            }}
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-label={label}
                className="flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl dark:bg-gray-900"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b px-4 py-3 dark:border-gray-700">
                    <h2 className="font-semibold text-gray-900 dark:text-white">{label}</h2>
                    <div className="flex items-center gap-2">
                        {file && (
                            <a
                                href={file.src}
                                download={`${label}${file.kind ? `.${file.kind.ext}` : ""}`}
                                className="inline-flex items-center gap-1 rounded-md border px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-800"
                            >
                                <Download size={15} /> Download
                            </a>
                        )}
                        <button
                            type="button"
                            aria-label="Close"
                            onClick={onClose}
                            className="cursor-pointer rounded-md p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
                        >
                            <X size={20} />
                        </button>
                    </div>
                </div>

                <div className="flex min-h-0 flex-1 items-center justify-center bg-gray-100 dark:bg-gray-950">
                    {error ? (
                        <p className="px-6 text-center text-sm text-red-500">{error}</p>
                    ) : !file ? (
                        <Loader2 className="animate-spin text-yellow-500" size={32} />
                    ) : !file.kind ? (
                        <p className="px-6 text-center text-sm text-gray-600 dark:text-gray-300">
                            This file type cannot be shown here. Please download it to open it
                        </p>
                    ) : file.kind.ext === "pdf" ? (
                        <iframe src={file.src} title={label} className="h-full w-full" />
                    ) : (
                        <img src={file.src} alt={label} className="max-h-full max-w-full object-contain" />
                    )}
                </div>
            </div>
        </div>,
        document.body
    );
}

/** Buttons that open uploaded documents in a popup instead of downloading them. */
export default function DocumentLinks({ documents }: { documents: DocumentLink[] }) {
    const [open, setOpen] = useState<DocumentLink | null>(null);

    return (
        <div className="flex gap-1 flex-wrap">
            {documents.map((doc) => (
                <button
                    key={doc.label}
                    type="button"
                    title={`View ${doc.label}`}
                    onClick={(e) => {
                        e.stopPropagation();
                        setOpen(doc);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-blue-100 px-2 py-1 text-xs font-medium text-blue-700 hover:bg-blue-200"
                >
                    <FileText size={13} />
                    {doc.label}
                </button>
            ))}
            {open && <DocumentViewer {...open} onClose={() => setOpen(null)} />}
        </div>
    );
}
