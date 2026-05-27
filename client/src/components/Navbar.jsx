import { SearchIcon, PanelLeft, LogOut } from 'lucide-react'
import { useDispatch, useSelector } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import toast from 'react-hot-toast'
import { toggleTheme } from '../features/themeSlice'
import RoleBadge from './RoleBadge'
import { logoutUser } from '../features/authSlice'
import { MoonIcon, SunIcon } from 'lucide-react'

const Navbar = ({ setIsSidebarOpen }) => {

    const dispatch = useDispatch();
    const navigate = useNavigate();
    const { theme } = useSelector(state => state.theme);
    const { user } = useSelector(state => state.auth);

    const handleLogout = async () => {
        try {
            await dispatch(logoutUser()).unwrap();
            toast.success("Logged out");
            navigate("/login");
        } catch {
            toast.error("Logout failed");
        }
    };

    const avatarStyle = user?.avatar_color
        ? { backgroundColor: user.avatar_color }
        : { backgroundColor: "#3b82f6" };

    return (
        <div className="w-full bg-white dark:bg-zinc-900 border-b border-gray-200 dark:border-zinc-800 px-6 xl:px-16 py-3 flex-shrink-0">
            <div className="flex items-center justify-between max-w-6xl mx-auto">
                <div className="flex items-center gap-4 min-w-0 flex-1">
                    <button onClick={() => setIsSidebarOpen((prev) => !prev)} className="sm:hidden p-2 rounded-lg transition-colors text-gray-700 dark:text-white hover:bg-gray-100 dark:hover:bg-zinc-800" >
                        <PanelLeft size={20} />
                    </button>

                    <div className="relative flex-1 max-w-sm">
                        <SearchIcon className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400 dark:text-zinc-400 size-3.5" />
                        <input
                            type="text"
                            placeholder="Search projects, tasks..."
                            className="pl-8 pr-4 py-2 w-full bg-white dark:bg-zinc-900 border border-gray-300 dark:border-zinc-700 rounded-md text-sm text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-zinc-400 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 transition"
                        />
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button onClick={() => dispatch(toggleTheme())} className="size-8 flex items-center justify-center bg-white dark:bg-zinc-800 shadow rounded-lg transition hover:scale-105 active:scale-95">
                        {
                            theme === "light"
                                ? (<MoonIcon className="size-4 text-gray-800 dark:text-gray-200" />)
                                : (<SunIcon className="size-4 text-yellow-400" />)
                        }
                    </button>

                    <div className="hidden sm:flex items-center gap-2 text-sm text-zinc-700 dark:text-zinc-300">
                        <div
                            className="size-7 rounded-full flex items-center justify-center text-white text-xs font-medium"
                            style={avatarStyle}
                        >
                            {user?.avatar_initials || user?.name?.slice(0, 2)?.toUpperCase() || "?"}
                        </div>
                        <span className="max-w-[100px] truncate">{user?.name}</span>
                        {user?.role && <RoleBadge role={user.role} label={user.roleLabel} />}
                    </div>

                    <button
                        onClick={handleLogout}
                        title="Log out"
                        className="p-2 rounded-lg text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                    >
                        <LogOut className="size-4" />
                    </button>
                </div>
            </div>
        </div>
    )
}

export default Navbar
