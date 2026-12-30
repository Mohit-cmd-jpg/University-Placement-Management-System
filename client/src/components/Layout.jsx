import { useEffect, useState } from 'react';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

const Layout = ({ title, children }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);

    const closeSidebar = () => setIsSidebarOpen(false);

    useEffect(() => {
        if (!isSidebarOpen) return undefined;
        const onKeyDown = (e) => { if (e.key === 'Escape') closeSidebar(); };
        document.addEventListener('keydown', onKeyDown);
        return () => document.removeEventListener('keydown', onKeyDown);
    }, [isSidebarOpen]);

    return (
        <div className="app-layout">
            <div
                className={`sidebar-overlay ${isSidebarOpen ? 'active' : ''}`}
                onClick={closeSidebar}
                aria-hidden="true"
            />

            <Sidebar isOpen={isSidebarOpen} onClose={closeSidebar} />

            <div className="main-column">
                <Navbar title={title} onMenuClick={() => setIsSidebarOpen(true)} isMenuOpen={isSidebarOpen} />
                <main className="main-content">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default Layout;
