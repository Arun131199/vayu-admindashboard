import { useEffect, useState } from "react";
import ConfirmationPopup from "./ConfirmationPopup";
import { setConfirmHandler, type ConfirmRequest, type PromptOptions } from "./confirmDialog";

/** Shows the popups asked for with confirmDialog() and promptDialog(). Mounted once in main.tsx. */
export function ConfirmDialogHost() {
    const [request, setRequest] = useState<ConfirmRequest | null>(null);
    const [value, setValue] = useState("");
    const [busy, setBusy] = useState(false);

    useEffect(() => {
        setConfirmHandler((r) => {
            setRequest((current) => {
                // A second ask while one is open: the first counts as cancelled
                if (current?.kind === "confirm") current.resolve(false);
                else if (current) current.resolve(null);
                return r;
            });
            setValue(r.kind === "prompt" ? r.options.defaultValue ?? "" : "");
            setBusy(false);
        });
        return () => setConfirmHandler(null);
    }, []);

    if (!request) return null;
    const { options } = request;
    const isPrompt = request.kind === "prompt";
    const required = isPrompt && (request.options as PromptOptions).required;

    const close = () => {
        if (busy) return;
        if (request.kind === "confirm") request.resolve(false);
        else request.resolve(null);
        setRequest(null);
    };
    const confirm = async () => {
        if (busy) return;
        if (request.kind === "confirm" && request.options.action) {
            setBusy(true);
            try {
                await request.options.action();
                request.resolve(true);
            } catch (error) {
                request.reject(error);
            } finally {
                setBusy(false);
                setRequest((current) => (current === request ? null : current));
            }
            return;
        }
        if (request.kind === "confirm") request.resolve(true);
        else request.resolve(value.trim());
        setRequest(null);
    };

    return (
        <ConfirmationPopup
            open
            type={options.type ?? "warning"}
            title={options.title}
            message={options.message}
            confirmButtonText={options.confirmText ?? "Confirm"}
            closeButtonText={options.cancelText ?? "Cancel"}
            onClose={close}
            onConfirm={confirm}
            confirmDisabled={!!required && !value.trim()}
            loading={busy}
            zIndex={200}
        >
            {isPrompt && (
                <textarea
                    autoFocus
                    rows={3}
                    maxLength={500}
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && (e.ctrlKey || e.metaKey) && !(required && !value.trim())) confirm();
                    }}
                    placeholder={(request.options as PromptOptions).placeholder}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-yellow-500 focus:ring-1 focus:ring-yellow-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
            )}
        </ConfirmationPopup>
    );
}
