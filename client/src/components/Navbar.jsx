import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notificationAPI } from '../services/api';
import { FiBell, FiMenu } from 'react-icons/fi';

const Navbar = ({ title, onMenuClick, isMenuOpen }) => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [showDropdown, setShowDropdown] = useState(false);
    const dropdownRef = useRef(null);

    useEffect(() => {
        const fetchUnreadCount = async () => {
            try {
                const res = await notificationAPI.getUnreadCount();
                setUnreadCount(res.data.count);
            } catch { /* keep the last count and try again in 30 seconds */ }
        };
        fetchUnreadCount();
        const interval = setInterval(fetchUnreadCount, 30000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const handleClick = (e) => {
            if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
                setShowDropdown(false);
            }
        };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const handleBellClick = async () => {
        setShowDropdown(!showDropdown);
        if (!showDropdown) {
            try {
                const res = await notificationAPI.getAll();
                setNotifications(res.data.slice(0, 10));
            } catch (error) { console.error('Could not load notifications:', error); }
        }
    };

    const markAsRead = async (id) => {
        try {
            await notificationAPI.markRead(id);
            setNotifications(notifications.map(n => n._id === id ? { ...n, isRead: true } : n));
            setUnreadCount(Math.max(0, unreadCount - 1));
        } catch (error) { console.error('Could not mark the notification as read:', error); }
    };

    const resolveNotificationRoute = (notification) => {
        if (notification?.link) return notification.link;

        const text = `${notification?.title || ''} ${notification?.message || ''}`.toLowerCase();

        if (user?.role === 'student') {
            if (text.includes('job')) return '/student/jobs';
            if (text.includes('application')) return '/student/applications';
            if (text.includes('profile')) return '/student/profile';
            if (text.includes('interview') || text.includes('prep')) return '/student/preparation/tips';
            return '/student/notifications';
        }

        if (user?.role === 'recruiter') {
            if (text.includes('application') || text.includes('job')) return '/recruiter/my-jobs';
            if (text.includes('profile') || text.includes('approval')) return '/recruiter/profile';
            return '/recruiter/notifications';
        }

        if (user?.role === 'admin') {
            if (text.includes('job')) return '/admin/jobs';
            if (text.includes('report') || text.includes('shortlisted')) return '/admin/reports';
            if (text.includes('student')) return '/admin/students';
            if (text.includes('recruiter')) return '/admin/recruiters';
            if (text.includes('announcement')) return '/admin/announcements';
            return '/admin/notifications';
        }

        return '/';
    };

    const handleNotificationClick = async (notification) => {
        if (!notification.isRead) {
            await markAsRead(notification._id);
        }
        setShowDropdown(false);
        navigate(resolveNotificationRoute(notification));
    };

    const timeAgo = (date) => {
        const seconds = Math.floor((new Date() - new Date(date)) / 1000);
        if (seconds < 60) return 'just now';
        if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
        if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
        return `${Math.floor(seconds / 86400)}d ago`;
    };

    const handleProfileClick = () => {
        if (user?.role === 'student') navigate('/student/profile');
        else if (user?.role === 'recruiter') navigate('/recruiter/profile');
        else if (user?.role === 'admin') navigate('/admin/profile');
    };

    return (
        <header className="navbar">
            <div className="navbar-title">
                <button type="button" className="hamburger-btn" onClick={onMenuClick} aria-label="Open menu" aria-expanded={isMenuOpen}>
                    <FiMenu />
                </button>
                <h1>{title}</h1>
            </div>
            <div className="navbar-actions">
                <div ref={dropdownRef} style={{ position: 'relative' }}>
                    <button
                        type="button"
                        className="notification-btn"
                        onClick={handleBellClick}
                        aria-expanded={showDropdown}
                        aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
                    >
                        <FiBell />
                        {unreadCount > 0 && <span key={unreadCount} className="notification-badge">{unreadCount > 99 ? '99+' : unreadCount}</span>}
                    </button>
                    {showDropdown && (
                        <div className="notification-dropdown">
                            <div className="notification-dropdown-title">Notifications</div>
                            {notifications.length === 0 ? (
                                <p style={{ padding: '32px 16px', textAlign: 'center', color: 'var(--text-muted)' }}>You have no notifications.</p>
                            ) : (
                                notifications.map((n) => (
                                    <button type="button" key={n._id} className={`notification-item ${!n.isRead ? 'unread' : ''}`} onClick={() => handleNotificationClick(n)}>
                                        <h4>{n.title}</h4>
                                        <p>{n.message}</p>
                                        <div className="time">{timeAgo(n.createdAt)}</div>
                                    </button>
                                ))
                            )}
                        </div>
                    )}
                </div>
                <button type="button" className="user-menu" onClick={handleProfileClick} title="View profile">
                    <span className="user-avatar" aria-hidden="true">{user?.name?.[0]?.toUpperCase()}</span>
                    <span className="user-name">{user?.name}</span>
                </button>
            </div>
        </header>
    );
};

export default Navbar;
