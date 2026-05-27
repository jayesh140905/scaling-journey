import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import toast from "react-hot-toast";
import { clearAuthError, loginUser } from "../features/authSlice";

export default function Login() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();
    const { loading, error } = useSelector((state) => state.auth);
    const defaultHome = useSelector((state) => state.settings?.defaultHome) || "dashboard";

    const [form, setForm] = useState({ email: "", password: "" });

    const from =
        location.state?.from?.pathname ||
        `/${defaultHome === "projects" ? "projects" : "dashboard"}`;

    const handleSubmit = async (e) => {
        e.preventDefault();
        dispatch(clearAuthError());

        try {
            await dispatch(loginUser(form)).unwrap();
            toast.success("Welcome back!");
            navigate(from, { replace: true });
        } catch (err) {
            toast.error(err || "Login failed");
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-4">
            <div className="w-full max-w-md bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl p-8 shadow-sm">
                <h1 className="text-2xl font-semibold text-zinc-900 dark:text-white mb-1">
                    Sign in
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mb-6">
                    Access your project management workspace
                </p>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-sm mb-1 text-zinc-700 dark:text-zinc-300">
                            Email
                        </label>
                        <input
                            type="email"
                            value={form.email}
                            onChange={(e) => setForm({ ...form, email: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-950 text-sm"
                            required
                            autoComplete="email"
                        />
                    </div>
                    <div>
                        <label className="block text-sm mb-1 text-zinc-700 dark:text-zinc-300">
                            Password
                        </label>
                        <input
                            type="password"
                            value={form.password}
                            onChange={(e) => setForm({ ...form, password: e.target.value })}
                            className="w-full px-3 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 dark:bg-zinc-950 text-sm"
                            required
                            autoComplete="current-password"
                        />
                    </div>

                    {error && (
                        <p className="text-sm text-red-500">{error}</p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2.5 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white text-sm font-medium disabled:opacity-50"
                    >
                        {loading ? "Signing in..." : "Sign in"}
                    </button>
                </form>

                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-6 text-center">
                    No account?{" "}
                    <Link to="/register" className="text-blue-500 hover:underline">
                        Register
                    </Link>
                </p>

                <p className="text-xs text-zinc-400 dark:text-zinc-500 mt-4 text-center">
                    Demo: alexsmith@example.com / demo1234 (after seed)
                </p>
            </div>
        </div>
    );
}
