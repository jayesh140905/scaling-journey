import { Link } from "react-router-dom";
import { FolderKanban, LayoutDashboard, Users } from "lucide-react";

export default function Landing() {
    return (
        <div className="min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-100">
            <header className="border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 backdrop-blur">
                <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
                    <div className="flex items-center gap-2 font-semibold">
                        <LayoutDashboard className="size-6 text-blue-500" />
                        Project Management
                    </div>
                    <div className="flex items-center gap-3">
                        <Link
                            to="/login"
                            className="text-sm px-4 py-2 rounded-lg border border-zinc-300 dark:border-zinc-700 hover:bg-zinc-100 dark:hover:bg-zinc-900"
                        >
                            Sign in
                        </Link>
                        <Link
                            to="/register"
                            className="text-sm px-4 py-2 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white"
                        >
                            Get started
                        </Link>
                    </div>
                </div>
            </header>

            <main className="max-w-6xl mx-auto px-6 py-16 sm:py-24">
                <div className="max-w-2xl">
                    <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight mb-4">
                        Plan, track, and ship work with your team
                    </h1>
                    <p className="text-lg text-zinc-600 dark:text-zinc-400 mb-8">
                        Projects, tasks, roles, and analytics in one workspace. Sign in to open
                        your dashboard.
                    </p>
                    <div className="flex flex-wrap gap-3">
                        <Link
                            to="/login"
                            className="px-6 py-2.5 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 text-white text-sm font-medium"
                        >
                            Sign in to dashboard
                        </Link>
                        <Link
                            to="/register"
                            className="px-6 py-2.5 rounded-lg border border-zinc-300 dark:border-zinc-700 text-sm font-medium"
                        >
                            Create account
                        </Link>
                    </div>
                </div>

                <div className="grid sm:grid-cols-3 gap-6 mt-16">
                    {[
                        {
                            icon: FolderKanban,
                            title: "Projects",
                            text: "Create projects, set dates, and track progress.",
                        },
                        {
                            icon: Users,
                            title: "Team & roles",
                            text: "Invite members with Super Admin, Lead, Developer, or Client roles.",
                        },
                        {
                            icon: LayoutDashboard,
                            title: "Dashboard",
                            text: "Overview stats, recent activity, and task summaries at a glance.",
                        },
                    ].map(({ icon: Icon, title, text }) => (
                        <div
                            key={title}
                            className="p-6 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900"
                        >
                            <Icon className="size-8 text-blue-500 mb-3" />
                            <h2 className="font-medium mb-1">{title}</h2>
                            <p className="text-sm text-zinc-600 dark:text-zinc-400">{text}</p>
                        </div>
                    ))}
                </div>

                <p className="text-xs text-zinc-500 mt-12">
                    Demo (after seed): lead@example.com / demo1234
                </p>
            </main>
        </div>
    );
}
