import { useState, useEffect } from 'react'
import Navbar from '../components/Navbar'
import Sidebar from '../components/Sidebar'
import { Outlet } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { loadTheme } from '../features/themeSlice'
import { loadSettings } from '../features/settingsSlice'
import { fetchWorkspaceData } from '../features/workspaceSlice'
import { Loader2Icon } from 'lucide-react'

const Layout = () => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false)
    const { loading, loaded } = useSelector((state) => state.workspace)
    const { isAuthenticated } = useSelector((state) => state.auth)
    const dispatch = useDispatch()

    useEffect(() => {
        dispatch(loadTheme())
        dispatch(loadSettings())
    }, [dispatch])

    useEffect(() => {
        if (isAuthenticated) {
            dispatch(fetchWorkspaceData())
        }
    }, [dispatch, isAuthenticated])

    if (loading && !loaded) return (
        <div className='flex items-center justify-center h-screen bg-white dark:bg-zinc-950'>
            <Loader2Icon className="size-7 text-blue-500 animate-spin" />
        </div>
    )

    return (
        <div className="flex bg-white dark:bg-zinc-950 text-gray-900 dark:text-slate-100">
            {isSidebarOpen && (
                <button
                    type="button"
                    aria-label="Close menu"
                    className="sm:hidden fixed inset-0 z-[9] bg-black/40 backdrop-blur-[1px]"
                    onClick={() => setIsSidebarOpen(false)}
                />
            )}
            <Sidebar isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
            <div className="flex-1 flex flex-col h-screen">
                <Navbar isSidebarOpen={isSidebarOpen} setIsSidebarOpen={setIsSidebarOpen} />
                <div className="flex-1 h-full p-6 xl:p-10 xl:px-16 overflow-y-scroll">
                    <Outlet />
                </div>
            </div>
        </div>
    )
}

export default Layout
