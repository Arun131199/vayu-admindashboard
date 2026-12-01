import {
    CircleUserRound,
    FileQuestionMark,
    FileSearchCorner,
    type LucideIcon,
} from "lucide-react";

import { NavLink, Outlet, useNavigate } from "react-router-dom";

interface RouterConfig {
    id: number;
    icon: LucideIcon;
    path: string;
    moduleKey: string;
    name: string;
}

const routerConfig: RouterConfig[] = [
    {
        id: 1,
        icon: FileSearchCorner,
        moduleKey: "TEST",
        path: "exams",
        name: "Exams",
    },
    {
        id: 2,
        icon: FileQuestionMark,
        moduleKey: "TEST",
        path: "questions",
        name: "Questions",
    },
    {
        id: 3,
        icon: CircleUserRound,
        moduleKey: "TEST",
        path: "users",
        name: "Users",
    },
];

export default function MainPage() {
    const navigate = useNavigate();

    return (
        <section className="flex w-full min-h-screen bg-slate-50">

            {/* Sidebar */}
            <nav className="relative w-64 shrink-0 sticky top-0 h-screen p-4 flex flex-col
                            bg-gradient-to-b from-amber-950 via-yellow-900 to-black
                            shadow-2xl overflow-y-auto">

                {/* Glow effect */}
                <div className="absolute top-0 right-0 w-40 h-40 bg-indigo-500/20 blur-3xl rounded-full pointer-events-none" />
                <div className="absolute bottom-0 left-0 w-40 h-40 bg-fuchsia-500/20 blur-3xl rounded-full pointer-events-none" />

                

                {/* Nav Items */}
                <div className="relative flex flex-col gap-2">
                    {routerConfig.map((route) => (
                        <NavLink
                            key={route.id}
                            to={route.path}
                            className={({ isActive }) =>
                                `group relative flex items-center gap-3 px-4 py-3 rounded-xl
                                transition-all duration-300 ease-out
                                ${isActive
                                    ? "bg-gradient-to-r from-amber-500 to-yellow-900 text-white shadow-lg shadow-indigo-500/40"
                                    : "text-slate-300 hover:bg-white/10 hover:text-white hover:translate-x-1"
                                }`
                            }
                        >
                            {({ isActive }) => (
                                <>
                                    {/* Active indicator bar */}
                                    <span
                                        className={`absolute left-0 top-1/2 -translate-y-1/2 h-8 w-1 rounded-r-full
                                            bg-black-400 transition-all duration-300
                                            ${isActive ? "opacity-100" : "opacity-0 group-hover:opacity-60"}`
                                        }
                                    />
                                    <route.icon
                                        size={22}
                                        className="transition-transform duration-300 group-hover:scale-110"
                                    />
                                    <span className="text-base font-semibold tracking-wide">
                                        {route.name}
                                    </span>
                                </>
                            )}
                        </NavLink>
                    ))}
                </div>
            </nav>

            {/* Outlet */}
            <main className="flex-1 min-w-0 px-8 py-6 overflow-x-hidden">
                <Outlet />
            </main>

        </section>
    );
}