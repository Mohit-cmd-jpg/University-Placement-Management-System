import { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import PageLoader from '../components/shared/PageLoader';
import { notificationAPI } from '../services/api';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Notifications = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [notifications, setNotifications] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        notificationAPI.getAll().then(res => setNotifications(res.data)).catch(() => { }).finally(() => setLoading(false));
    }, []);

    const markAllRead = async () => {
        try {
            await notificationAPI.markAllRead();
            setNotifications(notifications.map(n => ({ ...n, isRead: true })));
            toast.success('All marked as read');
        } catch { toast.error('Could not mark them as read'); }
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
        try {
            if (!notification.isRead) {
                await notificationAPI.markRead(notification._id);
                setNotifications((prev) => prev.map((n) => (n._id === notification._id ? { ...n, isRead: true } : n)));
            }
        } catch {
            // Non-blocking; still navigate even if mark-read fails.
        }

        navigate(resolveNotificationRoute(notification));
    };

    if (loading) return <PageLoader title="Notifications" />;

    const unread = notifications.filter((n) => !n.isRead).length;

    return (
        <Layout title="Notifications">
            <div className="fade-in narrow">
                {notifications.length === 0 ? (
                    <div className="empty-state"><h3>No notifications</h3><p>Updates about jobs, applications and announcements appear here.</p></div>
                ) : (
                    <>
                        <div className="section-head">
                            <h2>{unread ? `${unread} unread` : 'All read'}</h2>
                            {unread > 0 && <button type="button" className="btn-text" onClick={markAllRead}>Mark all as read</button>}
                        </div>
                        <div className="row-list">
                            {notifications.map((n) => (
                                <button key={n._id} type="button" className={`note ${n.isRead ? '' : 'unread'}`} onClick={() => handleNotificationClick(n)}>
                                    <strong>{n.title}{!n.isRead && <span className="sr-only"> (unread)</span>}</strong>
                                    <time dateTime={n.createdAt}>{new Date(n.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</time>
                                    <p>{n.message}</p>
                                </button>
                            ))}
                        </div>
                    </>
                )}
            </div>
        </Layout>
    );
};

export default Notifications;
