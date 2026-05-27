import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { fetchCurrentUser } from "../features/authSlice";

export default function ProtectedRoute() {
    const dispatch = useDispatch();
    const location = useLocation();
    const { isAuthenticated, loading, user } = useSelector((state) => state.auth);

    useEffect(() => {
        if (user && isAuthenticated) {
            return;
        }
        dispatch(fetchCurrentUser());
    }, [dispatch, user, isAuthenticated]);

    if (loading && !isAuthenticated) {
        return (
            <div className="flex items-center justify-center h-screen bg-white dark:bg-zinc-950">
                <Loader2 className="size-8 text-blue-500 animate-spin" />
            </div>
        );
    }

    if (!isAuthenticated) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return <Outlet />;
}
