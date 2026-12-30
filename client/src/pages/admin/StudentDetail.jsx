import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { FiArrowLeft } from 'react-icons/fi';
import Layout from '../../components/Layout';
import CountUp from '../../components/motion/CountUp';
import MessageModal from '../../components/shared/MessageModal';
import PageLoader from '../../components/shared/PageLoader';
import PersonHead from '../../components/shared/PersonHead';
import StatusBadge from '../../components/shared/StatusBadge';
import StudentRecord from '../../components/shared/StudentRecord';
import { studentAPI, applicationAPI } from '../../services/api';
import toast from 'react-hot-toast';

const StudentDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [student, setStudent] = useState(null);
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [appLoading, setAppLoading] = useState(true);
    const [showMessageModal, setShowMessageModal] = useState(false);

    useEffect(() => {
        const fetchStudentData = async () => {
            try {
                setLoading(true);
                // Fetch student profile by ID - using the general student endpoint and filter
                const allStudents = await studentAPI.getAll();
                const foundStudent = allStudents.data.find(s => s._id === id);
                if (foundStudent) {
                    setStudent(foundStudent);
                } else {
                    toast.error('Student not found');
                    navigate('/admin/students');
                }
            } catch (err) {
                toast.error('Error loading student profile');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        const fetchApplications = async () => {
            try {
                setAppLoading(true);
                // Get all applications and filter by student id
                const response = await applicationAPI.getAll();
                const studentApps = response.data.filter(app => app.student?._id === id);
                // Sort by appliedAt date descending
                studentApps.sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
                setApplications(studentApps);
            } catch (err) {
                console.error('Error loading applications:', err);
            } finally {
                setAppLoading(false);
            }
        };

        if (id) {
            fetchStudentData();
            fetchApplications();
        }
    }, [id, navigate]);

    if (loading) return <PageLoader title="Student" />;
    if (!student) return <Layout title="Student"><p className="muted">Student not found.</p></Layout>;

    const sp = student.studentProfile || {};
    const count = (status) => applications.filter((app) => app.status === status).length;
    const stats = [['Applications', applications.length], ['Shortlisted', count('shortlisted')], ['Interview', count('interview')], ['Selected', count('selected')], ['Rejected', count('rejected')]];

    return (
        <Layout title="Student">
            <div className="fade-in">
                <Link to="/admin/students" className="back-link"><FiArrowLeft aria-hidden="true" /> All students</Link>
                <PersonHead
                    name={student.name}
                    line={[sp.department, sp.batch && `batch of ${sp.batch}`].filter(Boolean).join(', ')}
                    profile={sp}
                    badges={(
                        <>
                            <StatusBadge status={student.isVerified ? 'verified' : 'pending'} />
                            {sp.isPlaced && <StatusBadge status="placed">{sp.placedAt ? `Placed at ${sp.placedAt}` : 'Placed'}</StatusBadge>}
                        </>
                    )}
                >
                    <button type="button" onClick={() => setShowMessageModal(true)} className="btn btn-primary">Send message</button>
                </PersonHead>

                <div className="stats-grid">
                    {stats.map(([label, value]) => (
                        <div key={label} className="stat-card"><div className="stat-info"><h3><CountUp value={value} /></h3><p>{label}</p></div></div>
                    ))}
                </div>

                <section className="section">
                    <div className="section-head"><h2>Applications</h2></div>
                    {appLoading ? <div className="skeleton" style={{ height: 120 }} /> : applications.length === 0 ? <p className="muted">No applications yet.</p> : (
                        <div className="table-container">
                            <table className="responsive-table">
                                <thead><tr><th>Job</th><th>Applied</th><th>Match</th><th>Status</th></tr></thead>
                                <tbody>
                                    {applications.map((app) => (
                                        <tr key={app._id}>
                                            <td data-label="Job">
                                                <div>
                                                    <strong>{app.job?.title || 'Job removed'}</strong>
                                                    <div className="muted">{app.job?.company || app.job?.postedBy?.recruiterProfile?.company || app.job?.postedBy?.name}</div>
                                                </div>
                                            </td>
                                            <td data-label="Applied">{new Date(app.appliedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                                            <td data-label="Match">{app.aiEvaluation?.matchScore ? `${app.aiEvaluation.matchScore}%${app.aiEvaluation.recommendation ? `, ${app.aiEvaluation.recommendation.toLowerCase()}` : ''}` : <span className="muted">Not ranked</span>}</td>
                                            <td data-label="Status"><StatusBadge status={app.status || 'applied'} /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                <section className="section">
                    <div className="section-head"><h2>Profile</h2></div>
                    <StudentRecord student={student} />
                </section>
            </div>
            {showMessageModal && <MessageModal user={student} onClose={() => setShowMessageModal(false)} />}
        </Layout>
    );
};

export default StudentDetail;
