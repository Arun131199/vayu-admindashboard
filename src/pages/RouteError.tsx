import { useEffect } from "react";
import { isRouteErrorResponse, useRouteError } from "react-router-dom";

/** Shown instead of the router's developer error screen. */
export default function RouteError() {
    const error = useRouteError();
    // The "*" route renders this page without an error.
    const notFound = !error || (isRouteErrorResponse(error) && error.status === 404);

    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <main className="flex min-h-dvh flex-col items-center justify-center gap-3 bg-white p-6 text-center dark:bg-gray-900" role="alert">
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
                {notFound ? "Page not found" : "This page could not be opened"}
            </h1>
            <p className="max-w-md text-sm text-gray-600 dark:text-gray-300">
                {notFound
                    ? "The page you are looking for does not exist or was moved."
                    : "Something went wrong while showing this page. Please reload and try again."}
            </p>
            <div className="mt-2 flex gap-3">
                {!notFound && (
                    <button
                        type="button"
                        onClick={() => window.location.reload()}
                        className="cursor-pointer rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium dark:border-gray-600 dark:text-white"
                    >
                        Reload
                    </button>
                )}
                <a href="/admin-dashboard" className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white">
                    Go to dashboard
                </a>
            </div>
        </main>
    );
}
