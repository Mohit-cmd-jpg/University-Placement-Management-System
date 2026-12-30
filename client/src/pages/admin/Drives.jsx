import { useState, useEffect } from 'react';
import { FiCalendar, FiMapPin } from 'react-icons/fi';
import Layout from '../../components/Layout';
import PageLoader from '../../components/shared/PageLoader';
import StatusBadge from '../../components/shared/StatusBadge';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

const AdminDrives = () => {
    const [drives, setDrives] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ title: '', company: '', date: '', venue: '', description: '', batch: '', minCGPA: 0, branches: '' });

    useEffect(() => { loadDrives(); }, []);

    const loadDrives = async () => {
        try { const res = await adminAPI.getDrives(); setDrives(res.data); } catch { toast.error('Could not load drives'); } finally { setLoading(false); }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            await adminAPI.createDrive({
                title: form.title, company: form.company, date: form.date, venue: form.venue,
                description: form.description,
                eligibility: { minCGPA: parseFloat(form.minCGPA), batch: form.batch, branches: form.branches.split(',').map(s => s.trim()).filter(Boolean) }
            });
            toast.success('Drive created!');
            setShowForm(false);
            setForm({ title: '', company: '', date: '', venue: '', description: '', batch: '', minCGPA: 0, branches: '' });
            loadDrives();
        } catch { toast.error('Error creating drive'); }
    };

    const deleteDrive = async (id) => {
        if (!confirm('Delete this drive?')) return;
        try { await adminAPI.deleteDrive(id); setDrives(drives.filter(d => d._id !== id)); toast.success('Deleted'); } catch { toast.error('Could not delete the drive'); }
    };

    const field = (name, label, props = {}) => (
        <div className="form-group">
            <label htmlFor={`d-${name}`}>{label}</label>
            <input id={`d-${name}`} value={form[name]} onChange={(e) => setForm({ ...form, [name]: e.target.value })} {...props} />
        </div>
    );

    if (loading) return <PageLoader title="Placement drives" />;

    return (
        <Layout title="Placement drives">
            <div className="fade-in">
                <div className="toolbar">
                    <p className="muted">{drives.length} {drives.length === 1 ? 'drive' : 'drives'}</p>
                    <button type="button" className={`btn ${showForm ? '' : 'btn-primary'}`} onClick={() => setShowForm(!showForm)}>{showForm ? 'Cancel' : 'New drive'}</button>
                </div>

                {showForm && (
                    <form className="card mb-4 fade-in narrow" onSubmit={handleSubmit}>
                        <div className="form-row">
                            {field('title', 'Title', { required: true })}
                            {field('company', 'Company', { required: true })}
                        </div>
                        <div className="form-row">
                            {field('date', 'Date', { type: 'date', required: true })}
                            {field('venue', 'Venue', { required: true })}
                        </div>
                        <div className="form-group">
                            <label htmlFor="d-description">Description (optional)</label>
                            <textarea id="d-description" rows="2" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
                        </div>
                        <div className="form-row">
                            {field('batch', 'Batch (optional)')}
                            {field('branches', 'Branches, separated by commas (optional)')}
                        </div>
                        <button type="submit" className="btn btn-primary">Create drive</button>
                    </form>
                )}

                {drives.length === 0 ? <div className="empty-state"><h3>No drives scheduled</h3></div> : (
                    <div className="jobs-grid">
                        {drives.map((drive) => (
                            <article key={drive._id} className="job-card">
                                <div className="flex justify-between items-start gap-1">
                                    <h3>{drive.title}</h3>
                                    <StatusBadge status={drive.status || 'upcoming'} />
                                </div>
                                <p className="company">{drive.company}</p>
                                <div className="meta">
                                    <span><FiCalendar aria-hidden="true" /> {new Date(drive.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                    <span><FiMapPin aria-hidden="true" /> {drive.venue}</span>
                                </div>
                                {drive.description && <p className="job-foot">{drive.description}</p>}
                                <div className="actions">
                                    <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deleteDrive(drive._id)}>Delete</button>
                                </div>
                            </article>
                        ))}
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default AdminDrives;
