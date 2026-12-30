import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/Layout';
import CountUp from '../../components/motion/CountUp';
import PageLoader from '../../components/shared/PageLoader';
import StatusBadge from '../../components/shared/StatusBadge';
import { adminAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

const AdminDashboard = () => {
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        adminAPI.getDashboard()
            .then((res) => setData(res.data))
            .catch((error) => {
                console.error(error);
                toast.error('Could not load the overview');
            })
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <PageLoader title="Dashboard" />;

    const pendingJobs = data?.pendingJobs || 0;
    const pendingRecruiters = data?.pendingRecruiters || 0;
    const waiting = [
        pendingJobs && plural(pendingJobs, 'job', 'jobs'),
        pendingRecruiters && plural(pendingRecruiters, 'recruiter', 'recruiters'),
    ].filter(Boolean);
    const stats = [
        ['/admin/students', data?.totalStudents, 'Students'],
        ['/admin/reports', data?.placedStudents, 'Placed'],
        ['/admin/jobs', data?.totalJobs, 'Live jobs'],
        ['/admin/reports', data?.totalApplications, 'Applications'],
    ];

    return (
        <Layout title="Dashboard">
            <div className="fade-in">
                <div className="page-head"><h2 className="page-title">Welcome back, {user?.name?.split(' ')[0]}</h2></div>

                {waiting.length > 0 && (
                    <section className="next-step">
                        <div>
                            <h2>{waiting.join(' and ')} waiting for approval</h2>
                            <p>Students cannot see a job, and recruiters cannot post one, until you approve them.</p>
                        </div>
                        <div className="next-step-actions">
                            {pendingRecruiters > 0 && <Link to="/admin/recruiters" className={pendingJobs ? 'btn-plain' : 'btn'}>Review recruiters</Link>}
                            {pendingJobs > 0 && <Link to="/admin/jobs" className="btn">Review jobs</Link>}
                        </div>
                    </section>
                )}

                <div className="stats-grid">
                    {stats.map(([to, value, label]) => (
                        <Link key={label} to={to} className="stat-card">
                            <div className="stat-info"><h3><CountUp value={value || 0} /></h3><p>{label}</p></div>
                        </Link>
                    ))}
                </div>

                <section>
                    <div className="section-head"><h2>Latest applications</h2></div>
                    {data?.recentApplications?.length > 0 ? (
                        <div className="row-list">
                            {data.recentApplications.map((app) => (
                                <div key={app._id} className="row">
                                    <div>
                                        <strong>{app.student?.name || 'Student removed'}</strong>
                                        <span className="muted">{[app.job?.title, app.job?.company].filter(Boolean).join(', ') || 'Job removed'}</span>
                                    </div>
                                    {app.status && <StatusBadge status={app.status} />}
                                </div>
                            ))}
                        </div>
                    ) : <p className="muted">No applications yet.</p>}
                </section>
            </div>
        </Layout>
    );
};

export default AdminDashboard;
