import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { FiHome, FiUser, FiBriefcase, FiFileText, FiBook, FiUsers, FiCheckSquare, FiBarChart2, FiCalendar, FiBell, FiLogOut, FiHelpCircle, FiEdit, FiX, FiSettings, FiMessageSquare, FiMic, FiShield, FiVolume2 } from 'react-icons/fi';
import Logo from './Logo';

const Sidebar = ({ isOpen, onClose }) => {
    const { user, logout } = useAuth();
    const location = useLocation();

    const isActive = (path) => location.pathname === path ? 'sidebar-link active' : 'sidebar-link';

    // Auto-close sidebar on mobile when a link is clicked
    const handleLinkClick = () => {
        if (window.innerWidth <= 900) {
            onClose();
        }
    };

    const studentLinks = [
        { path: '/student/dashboard', icon: <FiHome />, label: 'Dashboard' },
        { path: '/student/profile', icon: <FiUser />, label: 'My profile' },
        { path: '/student/jobs', icon: <FiBriefcase />, label: 'Jobs' },
        { path: '/student/applications', icon: <FiFileText />, label: 'My applications' },
        { path: '/student/preparation', icon: <FiBook />, label: 'Preparation' },
        { path: '/student/ai-assistant', icon: <FiMessageSquare />, label: 'AI assistant' },
        { path: '/student/notifications', icon: <FiBell />, label: 'Notifications' },
    ];

    const practiceLinks = [
        { path: '/student/preparation/mock-test', icon: <FiCheckSquare />, label: 'Mock tests' },
        { path: '/student/preparation/ai-mock', icon: <FiMic />, label: 'AI mock interview' },
        { path: '/student/preparation/tips', icon: <FiHelpCircle />, label: 'Interview questions' },
    ];

    const recruiterLinks = [
        { path: '/recruiter/dashboard', icon: <FiHome />, label: 'Dashboard' },
        { path: '/recruiter/profile', icon: <FiUser />, label: 'Profile' },
        { path: '/recruiter/post-job', icon: <FiEdit />, label: 'Post a job' },
        { path: '/recruiter/my-jobs', icon: <FiBriefcase />, label: 'My jobs' },
        { path: '/recruiter/notifications', icon: <FiBell />, label: 'Notifications' },
    ];

    const adminLinks = [
        { path: '/admin/dashboard', icon: <FiHome />, label: 'Dashboard' },
        { path: '/admin/students', icon: <FiUsers />, label: 'Students' },
        { path: '/admin/recruiters', icon: <FiBriefcase />, label: 'Recruiters' },
        { path: '/admin/jobs', icon: <FiCheckSquare />, label: 'Job approvals' },
        { path: '/admin/drives', icon: <FiCalendar />, label: 'Placement drives' },
        { path: '/admin/announcements', icon: <FiVolume2 />, label: 'Announcements' },
        { path: '/admin/admins', icon: <FiShield />, label: 'Admins' },
        { path: '/admin/reports', icon: <FiBarChart2 />, label: 'Reports' },
        { path: '/admin/ats-settings', icon: <FiSettings />, label: 'Resume scoring' },
        { path: '/admin/ai-assistant', icon: <FiMessageSquare />, label: 'AI assistant' },
        { path: '/admin/notifications', icon: <FiBell />, label: 'Notifications' },
    ];

    const links = user?.role === 'admin' ? adminLinks : user?.role === 'recruiter' ? recruiterLinks : studentLinks;

    const roleLabel = user?.role === 'admin' ? 'Placement officer' : user?.role === 'recruiter' ? 'Recruiter' : 'Student';

    const renderLink = (link) => (
        <Link
            key={link.path}
            to={link.path}
            className={isActive(link.path)}
            aria-current={location.pathname === link.path ? 'page' : undefined}
            onClick={handleLinkClick}
        >
            {link.icon}
            <span>{link.label}</span>
        </Link>
    );

    return (
        <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
            <div className="sidebar-header">
                <Link to={links[0].path} className="brand" onClick={handleLinkClick}>
                    <Logo size={26} />
                </Link>
                <button type="button" className="icon-btn sidebar-close" onClick={onClose} aria-label="Close menu">
                    <FiX />
                </button>
            </div>
            <nav className="sidebar-nav" aria-label="Main">
                <div className="sidebar-section">
                    {links.map(renderLink)}
                </div>
                {user?.role === 'student' && (
                    <div className="sidebar-section">
                        <div className="sidebar-section-title">Practice</div>
                        {practiceLinks.map(renderLink)}
                    </div>
                )}
            </nav>
            <div className="sidebar-footer">
                <div className="sidebar-user">
                    <strong>{user?.name}</strong>
                    <span>{roleLabel}</span>
                </div>
                <button type="button" className="logout-btn" onClick={logout}>
                    <FiLogOut /> <span>Log out</span>
                </button>
            </div>
        </aside>
    );
};

export default Sidebar;
