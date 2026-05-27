import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { useSelector } from 'react-redux'
import MyTasksSidebar from './MyTasksSidebar'
import ProjectSidebar from './ProjectsSidebar'
import WorkspaceDropdown from './WorkspaceDropdown'
import RoleBadge from './RoleBadge'
import { FolderOpenIcon, LayoutDashboardIcon, SettingsIcon, UsersIcon, Shield } from 'lucide-react'
import { can } from '../utils/permissions'

const navLinkClass = (isActive) =>
    `flex items-center gap-3 py-2 px-4 text-gray-800 dark:text-zinc-100 cursor-pointer rounded transition-all  ${
        isActive
            ? 'bg-gray-100 dark:bg-zinc-900 dark:bg-gradient-to-br dark:from-zinc-800 dark:to-zinc-800/50  dark:ring-zinc-800'
            : 'hover:bg-gray-50 dark:hover:bg-zinc-800/60'
    }`

const Sidebar = ({ isSidebarOpen, setIsSidebarOpen }) => {
    const { user } = useSelector((state) => state.auth)
    const location = useLocation()

    const menuItems = [
        { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboardIcon, show: true },
        { name: 'Projects', href: '/projects', icon: FolderOpenIcon, show: true },
        {
            name: 'Team',
            href: '/team',
            icon: UsersIcon,
            show: can(user, 'canViewTeam'),
            isActive: (_, loc) =>
                loc.pathname === '/team' && !loc.search.includes('tab=roles'),
        },
        {
            name: 'Roles & access',
            href: '/team?tab=roles',
            icon: Shield,
            show: can(user, 'canManageRoles'),
            isActive: (_, loc) =>
                loc.pathname === '/team' && loc.search.includes('tab=roles'),
        },
        {
            name: 'Settings',
            href: '/settings',
            icon: SettingsIcon,
            show: true,
        },
    ].filter((item) => item.show)

    const sidebarRef = useRef(null);

    useEffect(() => {
        function handleClickOutside(event) {
            if (sidebarRef.current && !sidebarRef.current.contains(event.target)) {
                setIsSidebarOpen(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, [setIsSidebarOpen]);

    // Close mobile drawer after navigation
    useEffect(() => {
        setIsSidebarOpen(false);
    }, [location.pathname, location.search, setIsSidebarOpen]);

    return (
        <div
            ref={sidebarRef}
            className={`z-10 bg-white dark:bg-zinc-900 w-68 max-w-[85vw] shrink-0 flex flex-col h-screen border-r border-gray-200 dark:border-zinc-800 max-sm:fixed max-sm:inset-y-0 max-sm:left-0 max-sm:shadow-xl transition-transform duration-200 ease-out ${
                isSidebarOpen ? 'max-sm:translate-x-0' : 'max-sm:-translate-x-full'
            }`}
        >
            <WorkspaceDropdown />
            {user && (
                <div className="px-4 py-2 flex items-center gap-2 border-b border-gray-100 dark:border-zinc-800">
                    <RoleBadge role={user.role} label={user.roleLabel} />
                    <span className="text-xs text-zinc-500 truncate">{user.email}</span>
                </div>
            )}
            <hr className='border-gray-200 dark:border-zinc-800' />
            <div className='flex-1 overflow-y-auto no-scrollbar flex flex-col min-h-0'>
                <div>
                    <nav className='p-4 space-y-0.5' aria-label="Main">
                        {menuItems.map((item) => (
                            <NavLink
                                to={item.href}
                                key={item.name}
                                isActive={item.isActive}
                                className={({ isActive }) => navLinkClass(isActive)}
                            >
                                <item.icon size={16} className="shrink-0" />
                                <p className='text-sm truncate'>{item.name}</p>
                            </NavLink>
                        ))}
                    </nav>
                    {!can(user, 'isReadOnly') && <MyTasksSidebar />}
                    <ProjectSidebar />
                </div>
            </div>
        </div>
    )
}

export default Sidebar
