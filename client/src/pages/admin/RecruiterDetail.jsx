import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import { FiArrowLeft, FiChevronDown } from 'react-icons/fi';
import Layout from '../../components/Layout';
import CountUp from '../../components/motion/CountUp';
import Facts from '../../components/shared/Facts';
import MessageModal from '../../components/shared/MessageModal';
import PageLoader from '../../components/shared/PageLoader';
import PersonHead from '../../components/shared/PersonHead';
import StatusBadge from '../../components/shared/StatusBadge';
import { adminAPI, applicationAPI, jobAPI } from '../../services/api';
import toast from 'react-hot-toast';

const RecruiterDetail = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [recruiter, setRecruiter] = useState(null);
    const [jobs, setJobs] = useState([]);
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [expandedJob, setExpandedJob] = useState(null);
    const [showMessageModal, setShowMessageModal] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                // Fetch recruiter
                const recruitersRes = await adminAPI.getRecruiters();
                const foundRecruiter = recruitersRes.data.find(r => r._id === id);
                if (foundRecruiter) {
                    setRecruiter(foundRecruiter);
                } else {
                    toast.error('Recruiter not found');
                    navigate('/admin/recruiters');
                }

                // Fetch all applications
                const allApps = await applicationAPI.getAll();
                setApplications(allApps.data);
            } catch (err) {
                toast.error('Error loading recruiter details');
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        if (id) fetchData();
    }, [id, navigate]);

    // Filter jobs posted by this recruiter
    useEffect(() => {
        if (recruiter) {
            const fetchJobs = async () => {
                try {
                    // Fetch all jobs for admin
                    const jobsRes = await jobAPI.getAllForAdmin();
                    // Filter by recruiter's ID (postedBy is populated object, so use _id)
                    const recruiterJobs = jobsRes.data.filter(job => job.postedBy?._id === recruiter._id);
                    setJobs(recruiterJobs);
                } catch (err) {
                    console.error(err);
                    toast.error('Error loading jobs');
                }
            };
            fetchJobs();
        }
    }, [recruiter]);

    if (loading) return <PageLoader title="Recruiter" />;
    if (!recruiter) return <Layout title="Recruiter"><p className="muted">Recruiter not found.</p></Layout>;

    const rp = recruiter.recruiterProfile || {};
    const applicationsFor = (jobId) => applications
        .filter((app) => app.job?._id === jobId)
        .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt));
    const jobIds = new Set(jobs.map((j) => j._id));
    const selected = applications.filter((app) => app.status === 'selected' && jobIds.has(app.job?._id));
    const stats = [
        ['Jobs posted', jobs.length],
        ['Approved', jobs.filter((j) => j.status === 'approved').length],
        ['Pending', jobs.filter((j) => j.status === 'pending').length],
        ['Rejected', jobs.filter((j) => j.status === 'rejected').length],
        ['Students selected', selected.length],
    ];

    return (
        <Layout title="Recruiter">
            <div className="fade-in">
                <Link to="/admin/recruiters" className="back-link"><FiArrowLeft aria-hidden="true" /> All recruiters</Link>
                <PersonHead
                    name={recruiter.name}
                    line={[rp.designation, rp.company].filter(Boolean).join(', ')}
                    profile={rp}
                    badges={<StatusBadge status={recruiter.isApprovedByAdmin ? 'approved' : 'pending'} />}
                >
                    <button type="button" onClick={() => setShowMessageModal(true)} className="btn btn-primary">Send message</button>
                </PersonHead>

                <div className="stats-grid">
                    {stats.map(([label, value]) => (
                        <div key={label} className="stat-card"><div className="stat-info"><h3><CountUp value={value} /></h3><p>{label}</p></div></div>
                    ))}
                </div>

                <section className="section">
                    <div className="section-head"><h2>Company</h2></div>
                    <Facts items={[
                        ['Email', <a key="email" href={`mailto:${recruiter.email}`}>{recruiter.email}</a>],
                        ['Mobile', rp.phone && `${rp.phoneCountryCode || '+91'} ${rp.phone}`],
                        ['Industry', rp.industry],
                        ['Website', rp.companyWebsite && <a key="site" href={rp.companyWebsite} target="_blank" rel="noreferrer">{rp.companyWebsite.replace(/^https?:\/\//, '')}</a>],
                    ]} />
                    {rp.companyDescription && <p className="mt-2 pre-wrap" style={{ maxWidth: '75ch' }}>{rp.companyDescription}</p>}
                </section>

                <section className="section">
                    <div className="section-head"><h2>Jobs</h2></div>
                    {jobs.length === 0 ? <p className="muted">No jobs posted yet.</p> : (
                        <div className="row-list">
                            {jobs.map((job) => {
                                const jobApps = applicationsFor(job._id);
                                const isOpen = expandedJob === job._id;
                                const chosen = jobApps.filter((a) => a.status === 'selected').length;
                                return (
                                    <div key={job._id} className="phase">
                                        <button type="button" aria-expanded={isOpen} onClick={() => setExpandedJob(isOpen ? null : job._id)}>
                                            <span>
                                                <strong>{job.title}</strong>
                                                <span className="muted">{[job.location, job.type, `${jobApps.length} ${jobApps.length === 1 ? 'applicant' : 'applicants'}`, chosen && `${chosen} selected`].filter(Boolean).join(', ')}</span>
                                            </span>
                                            <StatusBadge status={job.status || 'pending'} />
                                            <FiChevronDown aria-hidden="true" />
                                        </button>
                                        <AnimatePresence initial={false}>
                                            {isOpen && (
                                                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }} style={{ overflow: 'hidden' }}>
                                                    <div style={{ paddingBottom: 20 }}>
                                                        {jobApps.length === 0 ? <p className="muted">No applicants yet.</p> : (
                                                            <div className="table-container">
                                                                <table className="responsive-table">
                                                                    <thead><tr><th>Student</th><th>Department</th><th>CGPA</th><th>Applied</th><th>Status</th></tr></thead>
                                                                    <tbody>
                                                                        {jobApps.map((app) => (
                                                                            <tr key={app._id}>
                                                                                <td data-label="Student"><strong>{app.student?.name || 'Student removed'}</strong></td>
                                                                                <td data-label="Department">{app.student?.studentProfile?.department}</td>
                                                                                <td data-label="CGPA">{app.student?.studentProfile?.cgpa}</td>
                                                                                <td data-label="Applied">{new Date(app.appliedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                                                                                <td data-label="Status"><StatusBadge status={app.status || 'applied'} /></td>
                                                                            </tr>
                                                                        ))}
                                                                    </tbody>
                                                                </table>
                                                            </div>
                                                        )}
                                                    </div>
                                                </motion.div>
                                            )}
                                        </AnimatePresence>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>
            {showMessageModal && <MessageModal user={recruiter} onClose={() => setShowMessageModal(false)} />}
        </Layout>
    );
};

export default RecruiterDetail;
