import { Routes, Route, Navigate } from "react-router-dom";
import { useSelector } from "react-redux";
import { Loader2 } from "lucide-react";
import Layout from "./pages/Layout";
import { Toaster } from "react-hot-toast";
import Dashboard from "./pages/Dashboard";
import Projects from "./pages/Projects";
import Team from "./pages/Team";
import ProjectDetails from "./pages/ProjectDetails";
import TaskDetails from "./pages/TaskDetails";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Root from "./pages/Root";
import Settings from "./pages/Settings";
import ProtectedRoute from "./components/ProtectedRoute";

function PublicOnlyRoute({ children }) {
    const { isAuthenticated, loading } = useSelector((state) => state.auth);
    if (loading) {
        return (
            <div className="flex items-center justify-center h-screen bg-white dark:bg-zinc-950">
                <Loader2 className="size-8 text-blue-500 animate-spin" />
            </div>
        );
    }
    if (isAuthenticated) return <Navigate to="/dashboard" replace />;
    return children;
}

const App = () => {
    return (
        <>
            <Toaster />
            <Routes>
                <Route path="/" element={<Root />} />

                <Route
                    path="/login"
                    element={
                        <PublicOnlyRoute>
                            <Login />
                        </PublicOnlyRoute>
                    }
                />
                <Route
                    path="/register"
                    element={
                        <PublicOnlyRoute>
                            <Register />
                        </PublicOnlyRoute>
                    }
                />

                <Route element={<ProtectedRoute />}>
                    <Route element={<Layout />}>
                        <Route path="/dashboard" element={<Dashboard />} />
                        <Route path="/team" element={<Team />} />
                        <Route path="/projects" element={<Projects />} />
                        <Route path="/projectsDetail" element={<ProjectDetails />} />
                        <Route path="/taskDetails" element={<TaskDetails />} />
                        <Route path="/settings" element={<Settings />} />
                    </Route>
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
        </>
    );
};

export default App;
