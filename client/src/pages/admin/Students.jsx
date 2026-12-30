import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiSearch } from 'react-icons/fi';
import Layout from '../../components/Layout';
import PageLoader from '../../components/shared/PageLoader';
import StatusBadge from '../../components/shared/StatusBadge';
import { studentAPI, adminAPI, FILE_BASE_URL } from '../../services/api';
import toast from 'react-hot-toast';

const AdminStudents = () => {
    const navigate = useNavigate();
    const [students, setStudents] = useState([]);
    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState('all');
    const [loading, setLoading] = useState(true);

    useEffect(() => { studentAPI.getAll().then(res => setStudents(res.data)).catch(() => { toast.error('Failed to load students'); }).finally(() => setLoading(false)); }, []);

    const toggleVerify = async (id, current) => {
        try {
            await adminAPI.verifyStudent(id, !current);
            setStudents(students.map(s => s._id === id ? { ...s, isVerified: !current } : s));
            toast.success(!current ? 'Student verified' : 'Verification revoked');
        } catch { toast.error('Error'); }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Are you sure you want to delete this student account? This will also remove their applications.')) return;
        try {
            await adminAPI.deleteStudent(id);
            setStudents(students.filter(s => s._id !== id));
            toast.success('Student deleted successfully');
        } catch { toast.error('Error deleting student'); }
    };

    if (loading) return <PageLoader title="Students" />;

    const isDone = (s) => !!s.isVerified;
    const tabs = [
        ['all', 'All', students.length],
        ['pending', 'Pending', students.filter((s) => !isDone(s)).length],
        ['verified', 'Verified', students.filter(isDone).length],
    ];
    const shown = students.filter((s) => (filter === 'all' || isDone(s) === (filter === 'verified'))
        && `${s.name} ${s.email} ${s.studentProfile?.department || ''}`.toLowerCase().includes(query.trim().toLowerCase()));

    return (
        <Layout title="Students">
            <div className="fade-in">
                <div className="toolbar">
                    <div className="tabs">
                        {tabs.map(([key, label, count]) => (
                            <button key={key} type="button" className={`tab ${filter === key ? 'active' : ''}`} aria-pressed={filter === key} onClick={() => setFilter(key)}>{label} ({count})</button>
                        ))}
                    </div>
                    <div className="search">
                        <FiSearch aria-hidden="true" />
                        <input type="search" aria-label="Search name, email or department" placeholder="Search name, email or department" value={query} onChange={(e) => setQuery(e.target.value)} />
                    </div>
                </div>

                {shown.length === 0 ? <div className="empty-state"><h3>No students here</h3>{query && <p>Nothing matches "{query}".</p>}</div> : (
                    <div className="table-container">
                        <table className="responsive-table">
                            <thead><tr><th>Student</th><th>Department</th><th>CGPA</th><th className="hidden-mobile">Batch</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                            <tbody>
                                {shown.map((s) => (
                                    <tr key={s._id}>
                                        <td data-label="Student">
                                            <div>
                                                <button type="button" className="link-cell" onClick={() => navigate(`/admin/students/${s._id}`)}>{s.name}</button>
                                                <div className="muted">{s.email}</div>
                                            </div>
                                        </td>
                                        <td data-label="Department">{s.studentProfile?.department || <span className="muted">Not given</span>}</td>
                                        <td data-label="CGPA">{s.studentProfile?.cgpa || <span className="muted">Not given</span>}</td>
                                        <td data-label="Batch" className="hidden-mobile">{s.studentProfile?.batch}</td>
                                        <td data-label="Status"><StatusBadge status={isDone(s) ? 'verified' : 'pending'} /></td>
                                        <td>
                                            <div className="row-actions">
                                                {s.studentProfile?.resumeUrl && <a href={`${FILE_BASE_URL}${s.studentProfile.resumeUrl}`} target="_blank" rel="noreferrer" className="btn btn-sm">Resume</a>}
                                                <button type="button" className={`btn btn-sm ${isDone(s) ? '' : 'btn-primary'}`} onClick={() => toggleVerify(s._id, s.isVerified)}>{isDone(s) ? 'Revoke' : 'Verify'}</button>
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

export default AdminStudents;
