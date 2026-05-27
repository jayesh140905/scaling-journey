import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
    Bell,
    Database,
    Home,
    LayoutGrid,
    Moon,
    RefreshCw,
    RotateCcw,
    Sun,
    User,
} from "lucide-react";
import { fetchWorkspaceData } from "../features/workspaceSlice";
import {
    loadSettings,
    resetSettings,
    setCompactTables,
    setDefaultHome,
    setEmailNotifications,
    setTaskReminders,
} from "../features/settingsSlice";
import { setTheme } from "../features/themeSlice";
import RoleBadge from "../components/RoleBadge";

function SettingsSection({ title, description, icon: Icon, children }) {
    return (
        <section className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-950 dark:bg-gradient-to-br dark:from-zinc-800/40 dark:to-zinc-900/40 overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-zinc-100 dark:border-zinc-800 flex items-start gap-3">
                {Icon && (
                    <div className="p-2 rounded-lg bg-zinc-100 dark:bg-zinc-800 shrink-0">
                        <Icon className="size-4 text-zinc-600 dark:text-zinc-300" />
                    </div>
                )}
                <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-zinc-900 dark:text-white">{title}</h2>
                    {description && (
                        <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{description}</p>
                    )}
                </div>
            </div>
            <div className="px-4 sm:px-6 py-4 space-y-4">{children}</div>
        </section>
    );
}

function ToggleRow({ label, hint, checked, onChange }) {
    return (
        <label className="flex items-start justify-between gap-4 cursor-pointer">
            <div className="min-w-0">
                <span className="text-sm text-zinc-800 dark:text-zinc-200">{label}</span>
                {hint && <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{hint}</p>}
            </div>
            <input
                type="checkbox"
                checked={checked}
                onChange={(e) => onChange(e.target.checked)}
                className="mt-1 shrink-0"
            />
        </label>
    );
}

export default function Settings() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { user } = useSelector((state) => state.auth);
    const { theme } = useSelector((state) => state.theme);
    const settings = useSelector((state) => state.settings);
    const { loading: workspaceLoading } = useSelector((state) => state.workspace);

    const apiBase = import.meta.env.VITE_API_URL || "(Vite proxy → local Django)";

    useEffect(() => {
        dispatch(loadSettings());
    }, [dispatch]);

    const handleRefreshData = async () => {
        try {
            await dispatch(fetchWorkspaceData()).unwrap();
            toast.success("Workspace data refreshed");
        } catch (e) {
            toast.error(e?.message || "Failed to refresh data");
        }
    };

    const handleReset = () => {
        dispatch(resetSettings());
        toast.success("Settings restored to defaults");
    };

    const inputClass =
        "w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100";

    return (
        <div className="max-w-3xl mx-auto space-y-6 pb-8">
            <div>
                <h1 className="text-xl sm:text-2xl font-semibold text-zinc-900 dark:text-white">
                    Settings
                </h1>
                <p className="text-sm text-zinc-500 dark:text-zinc-400 mt-1">
                    Global preferences for your workspace and account
                </p>
            </div>

            <SettingsSection
                title="Appearance"
                description="How the app looks on your device"
                icon={theme === "dark" ? Moon : Sun}
            >
                <div>
                    <p className="text-sm text-zinc-700 dark:text-zinc-300 mb-2">Theme</p>
                    <div className="flex flex-wrap gap-2">
                        {[
                            { id: "light", label: "Light", icon: Sun },
                            { id: "dark", label: "Dark", icon: Moon },
                        ].map(({ id, label, icon: Icon }) => (
                            <button
                                key={id}
                                type="button"
                                onClick={() => dispatch(setTheme(id))}
                                className={
                                    "flex items-center gap-2 px-4 py-2 rounded-lg text-sm border transition-colors " +
                                    (theme === id
                                        ? "border-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400"
                                        : "border-zinc-200 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800")
                                }
                            >
                                <Icon className="size-4" />
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
                <ToggleRow
                    label="Compact tables"
                    hint="Use denser row spacing in task lists"
                    checked={settings.compactTables}
                    onChange={(v) => dispatch(setCompactTables(v))}
                />
            </SettingsSection>

            <SettingsSection
                title="Account"
                description="Your signed-in profile"
                icon={User}
            >
                <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                        <label className="text-xs text-zinc-500 dark:text-zinc-400">Name</label>
                        <p className="text-sm font-medium text-zinc-900 dark:text-white mt-1">
                            {user?.name || "—"}
                        </p>
                    </div>
                    <div>
                        <label className="text-xs text-zinc-500 dark:text-zinc-400">Email</label>
                        <p className="text-sm font-medium text-zinc-900 dark:text-white mt-1 break-all">
                            {user?.email || "—"}
                        </p>
                    </div>
                </div>
                {user?.role && (
                    <div>
                        <label className="text-xs text-zinc-500 dark:text-zinc-400">Role</label>
                        <div className="mt-1">
                            <RoleBadge role={user.role} label={user.roleLabel} />
                        </div>
                    </div>
                )}
            </SettingsSection>

            <SettingsSection
                title="Notifications"
                description="In-app notification preferences (saved on this device)"
                icon={Bell}
            >
                <ToggleRow
                    label="Email notifications"
                    hint="Project updates and mentions"
                    checked={settings.emailNotifications}
                    onChange={(v) => dispatch(setEmailNotifications(v))}
                />
                <ToggleRow
                    label="Task reminders"
                    hint="Due date and overdue alerts"
                    checked={settings.taskReminders}
                    onChange={(v) => dispatch(setTaskReminders(v))}
                />
            </SettingsSection>

            <SettingsSection
                title="Workspace & data"
                description="Navigation and syncing with the API"
                icon={Database}
            >
                <div>
                    <label className="text-xs text-zinc-500 dark:text-zinc-400 block mb-1">
                        Default home page
                    </label>
                    <select
                        value={settings.defaultHome}
                        onChange={(e) => dispatch(setDefaultHome(e.target.value))}
                        className={inputClass}
                    >
                        <option value="dashboard">Dashboard</option>
                        <option value="projects">Projects</option>
                    </select>
                    <p className="text-xs text-zinc-500 mt-1 flex items-center gap-1">
                        <Home className="size-3" />
                        Used when you sign in from the landing page
                    </p>
                </div>
                <div>
                    <label className="text-xs text-zinc-500 dark:text-zinc-400">API endpoint</label>
                    <p className="text-xs font-mono mt-1 text-zinc-600 dark:text-zinc-400 break-all">
                        {apiBase}
                    </p>
                </div>
                <button
                    type="button"
                    onClick={handleRefreshData}
                    disabled={workspaceLoading}
                    className="flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50"
                >
                    <RefreshCw
                        className={`size-4 ${workspaceLoading ? "animate-spin" : ""}`}
                    />
                    {workspaceLoading ? "Refreshing…" : "Refresh workspace data"}
                </button>
            </SettingsSection>

            <SettingsSection
                title="Reset"
                description="Restore default preferences"
                icon={LayoutGrid}
            >
                <button
                    type="button"
                    onClick={handleReset}
                    className="flex items-center gap-2 px-4 py-2 text-sm rounded-lg border border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                >
                    <RotateCcw className="size-4" />
                    Reset all settings to defaults
                </button>
            </SettingsSection>

            <div className="flex flex-col-reverse sm:flex-row gap-3 sm:justify-end">
                <button
                    type="button"
                    onClick={() => navigate("/dashboard")}
                    className="px-4 py-2 text-sm rounded-lg border border-zinc-300 dark:border-zinc-700"
                >
                    Back to dashboard
                </button>
            </div>
        </div>
    );
}
