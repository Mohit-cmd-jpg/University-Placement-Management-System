import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import PageLoader from '../../components/shared/PageLoader';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

const AdminAnnouncements = () => {
    const [announcements, setAnnouncements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ title: '', content: '', priority: 'medium', targetAudience: 'all' });

    useEffect(() => { adminAPI.getAnnouncements().then(res => setAnnouncements(res.data)).catch(() => toast.error('Could not load announcements')).finally(() => setLoading(false)); }, []);

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            const res = await adminAPI.createAnnouncement(form);
            setAnnouncements([res.data, ...announcements]);
            toast.success('Announcement sent!');
            setShowForm(false);
            setForm({ title: '', content: '', priority: 'medium', targetAudience: 'all' });
        } catch { toast.error('Could not send the announcement'); }
    };

    const deleteAnn = async (id) => {
        try { await adminAPI.deleteAnnouncement(id); setAnnouncements(announcements.filter(a => a._id !== id)); toast.success('Deleted'); } catch { toast.error('Could not delete it'); }
    };

    const priorityTone = { low: 'badge-secondary', medium: 'badge-primary', high: 'badge-danger' };
    const audienceLabel = { all: 'everyone', students: 'students', recruiters: 'recruiters' };

    if (loading) return <PageLoader title="Announcements" />;

    return (
        <Layout title="Announcements">
            <div className="fade-in narrow">
                <div className="toolbar">
                    <p className="muted">People get each announcement as a notification.</p>
                    <button type="button" className={`btn ${showForm ? '' : 'btn-primary'}`} onClick={() => setShowForm(!showForm)}>{showForm ? 'Cancel' : 'New announcement'}</button>
                </div>

                {showForm && (
                    <form className="card mb-4 fade-in" onSubmit={handleSubmit}>
                        <div className="form-group"><label htmlFor="ann-title">Title</label><input id="ann-title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required /></div>
                        <div className="form-group"><label htmlFor="ann-content">Message</label><textarea id="ann-content" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} rows="4" required /></div>
                        <div className="form-row">
                            <div className="form-group"><label htmlFor="ann-audience">Send to</label>
                                <select id="ann-audience" value={form.targetAudience} onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}>
                                    <option value="all">Everyone</option><option value="students">Students</option><option value="recruiters">Recruiters</option>
                                </select>
                            </div>
                            <div className="form-group"><label htmlFor="ann-priority">Priority</label>
                                <select id="ann-priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                                    <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
                                </select>
                            </div>
                        </div>
                        <button type="submit" className="btn btn-primary">Send announcement</button>
                    </form>
                )}

                {announcements.length === 0 ? <div className="empty-state"><h3>Nothing announced yet</h3><p>Announcements reach people as notifications.</p></div> : (
                    <div className="row-list">
                        {announcements.map((ann) => (
                            <article key={ann._id} className="row post">
                                <div>
                                    <h2>{ann.title} {ann.priority && <span className={`badge ${priorityTone[ann.priority]}`}>{ann.priority.charAt(0).toUpperCase() + ann.priority.slice(1)}</span>}</h2>
                                    <p className="pre-wrap">{ann.content}</p>
                                    <span className="muted">Sent to {audienceLabel[ann.targetAudience] || ann.targetAudience} on {new Date(ann.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                </div>
                                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deleteAnn(ann._id)} aria-label={`Delete ${ann.title}`}>Delete</button>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default AdminAnnouncements;
