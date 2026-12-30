import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSearch } from 'react-icons/fi';
import Layout from '../../components/Layout';
import PageLoader from '../../components/shared/PageLoader';
import StatusBadge from '../../components/shared/StatusBadge';
import { adminAPI } from '../../services/api';
import toast from 'react-hot-toast';

const AdminRecruiters = () => {
    const navigate = useNavigate();
    const [recruiters, setRecruiters] = useState([]);
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        adminAPI.getRecruiters()
            .then(res => setRecruiters(res.data))
            .catch(() => { toast.error('Failed to load recruiters'); })
            .finally(() => setLoading(false));
    }, []);

    const toggleVerify = async (id, currentStatus) => {
        try {
            await adminAPI.verifyRecruiter(id, !currentStatus);
            setRecruiters(recruiters.map(r => r._id === id ? { ...r, isApprovedByAdmin: !currentStatus } : r));
            toast.success(!currentStatus ? 'Recruiter approved' : 'Approval revoked');
        } catch {
            toast.error('Error updating approval status');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this recruiter account? This will also remove their job postings and associated applications.')) return;
        try {
            await adminAPI.deleteRecruiter(id);
            setRecruiters(recruiters.filter(r => r._id !== id));
            toast.success('Recruiter deleted successfully');
        } catch { toast.error('Error deleting recruiter'); }
    };

    if (loading) return <PageLoader title="Recruiters" />;

    const isDone = (s) => !!s.isApprovedByAdmin;
    const tabs = [
        ['all', 'All', recruiters.length],
        ['pending', 'Pending', recruiters.filter((s) => !isDone(s)).length],
        ['approved', 'Approved', recruiters.filter(isDone).length],
    ];
    const shown = recruiters.filter((s) => (filter === 'all' || isDone(s) === (filter === 'approved'))
        && `${s.name} ${s.email} ${s.recruiterProfile?.company || ''}`.toLowerCase().includes(query.trim().toLowerCase()));

    return (
        <Layout title="Recruiters">
            <div className="fade-in">
                <div className="toolbar">
                    <div className="tabs">
                        {tabs.map(([key, label, count]) => (
                            <button key={key} type="button" className={`tab ${filter === key ? 'active' : ''}`} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label} ({count})</button>
                        ))}
                    </div>
                    <div className="search">
                        <FiSearch aria-hidden="true" />
                        <input type="search" aria-label="Search name, email or company" placeholder="Search name, email or company" value={query} onChange={(e) => setQuery(e.target.value)} />
                    </div>
                </div>

                {shown.length === 0 ? <div className="empty-state"><h3>No recruiters here</h3>{query && <p>Nothing matches "{query}".</p>}</div> : (
                    <div className="table-container">
                        <table className="responsive-table">
                            <thead><tr><th>Recruiter</th><th>Company</th><th>Designation</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                            <tbody>
                                {shown.map((s) => (
                                    <tr key={s._id}>
                                        <td data-label="Recruiter">
                                            <div>
                                                <button type="button" className="link-cell" onClick={() => navigate(`/admin/recruiters/${s._id}`)}>{s.name}</button>
                                                <div className="muted">{s.email}</div>
                                            </div>
                                        </td>
                                        <td data-label="Company">{s.recruiterProfile?.company || <span className="muted">Not given</span>}</td>
                                        <td data-label="Designation">{s.recruiterProfile?.designation || <span className="muted">Not given</span>}</td>
                                        <td data-label="Status"><StatusBadge status={isDone(s) ? 'approved' : 'pending'} /></td>
                                        <td>
                                            <div className="row-actions">
                                                <button type="button" className={`btn btn-sm ${isDone(s) ? '' : 'btn-primary'}`} onClick={() => toggleVerify(s._id, s.isApprovedByAdmin)}>{isDone(s) ? 'Revoke' : 'Approve'}</button>
                                                <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => handleDelete(s._id)}>Delete</button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default AdminRecruiters;
