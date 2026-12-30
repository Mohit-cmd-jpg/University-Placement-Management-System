import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { FiPlus } from 'react-icons/fi';
import toast from 'react-hot-toast';
import Layout from '../../components/Layout';
import CountUp from '../../components/motion/CountUp';
import Modal from '../../components/shared/Modal';
import ProfileNotice from '../../components/shared/ProfileNotice';
import StatusBadge from '../../components/shared/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { jobAPI, applicationAPI } from '../../services/api';
import { getProfileCompletion } from '../../services/profileCompletion';

const RecruiterDashboard = () => {
    const { user } = useAuth();
    const [jobs, setJobs] = useState([]);
    const [applicants, setApplicants] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showProfilePopup, setShowProfilePopup] = useState(true);
    const [showApplicants, setShowApplicants] = useState(false);
    const profileCompletion = getProfileCompletion(user);

    useEffect(() => {
        const load = async () => {
            try {
                const { data: myJobs } = await jobAPI.getMyJobs();
                const lists = await Promise.all(myJobs.map((job) => applicationAPI.getJobApplicants(job._id)
                    .then((res) => res.data.map((app) => ({ ...app, jobTitle: job.title, jobId: job._id })))));
                setJobs(myJobs);
                setApplicants(lists.flat().sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt)));
            } catch (error) {
                console.error('Error fetching dashboard stats:', error);
                toast.error('Error loading dashboard stats');
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    const waiting = applicants.filter((a) => a.status === 'applied').length;

    return (
        <Layout title="Dashboard">
            <div className="fade-in">
                <div className="page-head">
                    <div>
                        <h2 className="page-title">Welcome back, {user?.name?.split(' ')[0]}</h2>
                        {user?.recruiterProfile?.company && <p>{user.recruiterProfile.company}</p>}
                    </div>
                    <Link to="/recruiter/post-job" className="btn btn-primary"><FiPlus aria-hidden="true" /> Post a job</Link>
                </div>

                {!profileCompletion.isComplete && showProfilePopup && (
                    <ProfileNotice completion={profileCompletion} to="/recruiter/profile" onDismiss={() => setShowProfilePopup(false)} />
                )}

                <div className="stats-grid">
                    <Link to="/recruiter/my-jobs" className="stat-card">
                        <div className="stat-info"><h3><CountUp value={jobs.length} /></h3><p>Jobs posted</p></div>
                    </Link>
                    <Link to="/recruiter/my-jobs?filter=approved" className="stat-card">
                        <div className="stat-info"><h3><CountUp value={jobs.filter((j) => j.status === 'approved').length} /></h3><p>Approved and live</p></div>
                    </Link>
                    <button type="button" className="stat-card" onClick={() => setShowApplicants(true)}>
                        <div className="stat-info"><h3><CountUp value={applicants.length} /></h3><p>Applicants</p></div>
                    </button>
                    <button type="button" className="stat-card" onClick={() => setShowApplicants(true)}>
                        <div className="stat-info"><h3><CountUp value={waiting} /></h3><p>Waiting for your decision</p></div>
                    </button>
                </div>

                <section>
                    <div className="section-head">
                        <h2>Latest applicants</h2>
                        {applicants.length > 0 && <button type="button" className="btn-text" onClick={() => setShowApplicants(true)}>View all</button>}
                    </div>
                    {loading ? (
                        <div className="stack">{[0, 1, 2].map((n) => <div key={n} className="skeleton" style={{ height: 52 }} />)}</div>
                    ) : applicants.length === 0 ? (
                        <div className="empty-state">
                            <h3>No applicants yet</h3>
                            <p>{jobs.length ? 'Students can apply once your job is approved.' : 'Post your first job to start receiving applications.'}</p>
                        </div>
                    ) : (
                        <div className="row-list">
                            {applicants.slice(0, 5).map((app) => (
                                <Link key={app._id} to={`/recruiter/my-jobs?job=${app.jobId}`} className="row">
                                    <div>
                                        <strong>{app.student?.name || 'Student removed'}</strong>
                                        <span className="muted">{app.jobTitle}</span>
                                    </div>
                                    <StatusBadge status={app.status} />
                                </Link>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {showApplicants && (
                <Modal wide title="All applicants" subtitle={`${applicants.length} across ${jobs.length} ${jobs.length === 1 ? 'job' : 'jobs'}`} onClose={() => setShowApplicants(false)}>
                    {applicants.length === 0 ? <p className="muted">No applicants yet.</p> : (
                        <div className="table-container">
                            <table className="responsive-table">
                                <thead><tr><th>Student</th><th>Email</th><th>Applied for</th><th>Status</th></tr></thead>
                                <tbody>
                                    {applicants.map((app) => (
                                        <tr key={app._id}>
                                            <td data-label="Student"><strong>{app.student?.name || 'Student removed'}</strong></td>
                                            <td data-label="Email">{app.student?.email}</td>
                                            <td data-label="Applied for">{app.jobTitle}</td>
                                            <td data-label="Status"><StatusBadge status={app.status} /></td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Modal>
            )}
        </Layout>
    );
};

export default RecruiterDashboard;
