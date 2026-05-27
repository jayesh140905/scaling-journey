import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { fetchCurrentUser } from "../features/authSlice";
import Landing from "./Landing";

/** Public entry at `/`: landing for guests, dashboard for signed-in users. */
export default function Root() {
    const dispatch = useDispatch();
    const { isAuthenticated, loading, user } = useSelector((state) => state.auth);

    useEffect(() => {
        if (!user && !isAuthenticated) {
            dispatch(fetchCurrentUser());
        }
    }, [dispatch, user, isAuthenticated]);

    if (loading && !isAuthenticated && !user) {
        return (
            <div className="flex items-center justify-center h-screen bg-white dark:bg-zinc-950">
                <Loader2 className="size-8 text-blue-500 animate-spin" />
            </div>
        );
    }

    if (isAuthenticated) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Landing />;
}
