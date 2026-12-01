import { Outlet } from "react-router-dom";

export default function TestPage() {
    return (
        <div className="w-full h-screen">
            <Outlet />
        </div>
    )
}