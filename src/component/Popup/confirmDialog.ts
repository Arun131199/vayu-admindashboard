import type { ConfirmationPopupType } from "./ConfirmationPopup";

export interface BaseOptions {
    title: string;
    message: string;
    type?: ConfirmationPopupType;
    confirmText?: string;
    cancelText?: string;
}

export interface ConfirmOptions extends BaseOptions {
    /**
     * Work to do after Confirm. The popup stays open with a spinner until it finishes, so staff can see
     * something is happening. If it fails, the popup closes and confirmDialog throws that error.
     */
    action?: () => Promise<unknown>;
}

export interface PromptOptions extends BaseOptions {
    defaultValue?: string;
    placeholder?: string;
    /** Confirm stays disabled until something is typed. */
    required?: boolean;
}

export type ConfirmRequest =
    | { kind: "confirm"; options: ConfirmOptions; resolve: (ok: boolean) => void; reject: (error: unknown) => void }
    | { kind: "prompt"; options: PromptOptions; resolve: (value: string | null) => void };

let show: ((r: ConfirmRequest) => void) | null = null;

/** Used by ConfirmDialogHost only. */
export function setConfirmHandler(handler: ((r: ConfirmRequest) => void) | null) {
    show = handler;
}

export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
    return new Promise((resolve, reject) => {
        if (!show) {
            // Host not mounted: never block the action
            if (!window.confirm(options.message)) return resolve(false);
            return void Promise.resolve(options.action?.()).then(() => resolve(true), reject);
        }
        show({ kind: "confirm", options, resolve, reject });
    });
}

export function promptDialog(options: PromptOptions): Promise<string | null> {
    return new Promise((resolve) => {
        if (!show) return resolve(window.prompt(options.message, options.defaultValue ?? ""));
        show({ kind: "prompt", options, resolve });
    });
}
