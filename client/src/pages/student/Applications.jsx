import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import Layout from '../../components/Layout';
import ATSScoreCard from '../../components/ATSScoreCard';
import JobDetails from '../../components/shared/JobDetails';
import Modal from '../../components/shared/Modal';
import PageLoader from '../../components/shared/PageLoader';
import StatusBadge from '../../components/shared/StatusBadge';
import { applicationAPI } from '../../services/api';

const STAGES = [['applied', 'Applied'], ['shortlisted', 'Shortlisted'], ['interview', 'Interview'], ['selected', 'Selected']];

const formatDate = (value) => (value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

/** Four-step track that fills up to the current stage. */
const StageTrack = ({ status, showLabels = false }) => {
    if (status === 'rejected') return null;
    const reached = STAGES.findIndex(([key]) => key === status);
    return (
        <div className={`stage-track ${showLabels ? 'labelled' : ''}`} role="img" aria-label={`Stage ${reached + 1} of 4: ${STAGES[reached]?.[1] || status}`}>
            {STAGES.map(([key, label], i) => (
                <div key={key}>
                    <span className="stage-bar">
                        {i <= reached && <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 0.45, delay: 0.1 + i * 0.16, ease: [0.22, 1, 0.36, 1] }} />}
                    </span>
                    {showLabels && <span className={i <= reached ? '' : 'muted'}>{label}</span>}
                </div>
            ))}
        </div>
    );
};

const ApplicationModal = ({ app, onClose, onReEvaluate }) => {
    const job = app.job || {};
    const recruiter = job.postedBy || {};
    const recruiterEmail = recruiter.email || recruiter.recruiterProfile?.contactEmail;
    const [isReEvaluating, setIsReEvaluating] = useState(false);
    const [atsResult, setAtsResult] = useState(app.atsEvaluation || null);

    const handleReEvaluate = async () => {
        setIsReEvaluating(true);
        try {
            const response = await applicationAPI.reEvaluateResume(app._id);
            if (response.data.atsEvaluation) {
                setAtsResult(response.data.atsEvaluation);
                onReEvaluate(response.data.atsEvaluation);
            }
        } catch (error) {
            console.error('Re-evaluation failed:', error);
            toast.error(error.response?.data?.error || 'Could not check the resume again');
        } finally {
            setIsReEvaluating(false);
        }
    };

    return (
        <Modal title={job.title || 'Job removed'} subtitle={job.company} onClose={onClose}>
            <div className="mb-3">
                {app.status === 'rejected' ? <StatusBadge status="rejected" /> : <StageTrack status={app.status} showLabels />}
            </div>
            <JobDetails job={job} showAttachment={false} extraFacts={[
                ['Applied on', formatDate(app.appliedAt)],
                ['Recruiter', recruiter.name],
                ['Recruiter email', recruiterEmail && <a href={`mailto:${recruiterEmail}`}>{recruiterEmail}</a>],
            ]} />
            {atsResult && (
                <section className="detail">
                    <div className="section-head">
                        <h3>How your resume matched</h3>
                        <button type="button" className="btn-text" onClick={handleReEvaluate} disabled={isReEvaluating}>{isReEvaluating ? 'Checking...' : 'Check again'}</button>
                    </div>
                    <ATSScoreCard result={atsResult} />
                </section>
            )}
        </Modal>
    );
};

const StudentApplications = () => {
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selected, setSelected] = useState(null);

    useEffect(() => {
        applicationAPI.getMyApplications()
            .then((res) => setApplications(res.data))
            .catch(() => toast.error('Could not load your applications'))
            .finally(() => setLoading(false));
    }, []);

    if (loading) return <PageLoader title="My applications" />;

    return (
        <Layout title="My applications">
            <div className="fade-in">
                {applications.length === 0 ? (
                    <div className="empty-state">
                        <h3>No applications yet</h3>
                        <p>Jobs you apply to appear here with their current stage.</p>
                        <Link to="/student/jobs" className="btn btn-primary mt-2">Browse jobs</Link>
                    </div>
                ) : (
                    <div className="row-list">
                        {applications.map((app) => (
                            <button key={app._id} type="button" className="row app-row" onClick={() => setSelected(app)}>
                                <div>
                                    <strong>{app.job?.title || 'Job removed'}</strong>
                                    <span className="muted">{[app.job?.company, `applied ${formatDate(app.appliedAt)}`].filter(Boolean).join(', ')}</span>
                                </div>
                                <StageTrack status={app.status} />
                                <span className="app-status"><StatusBadge status={app.status} /></span>
                            </button>
                        ))}
                    </div>
                )}
            </div>
            {selected && (
                <ApplicationModal
                    app={selected}
                    onClose={() => setSelected(null)}
                    onReEvaluate={(atsEvaluation) => setApplications((list) => list.map((a) => (a._id === selected._id ? { ...a, atsEvaluation } : a)))}
                />
            )}
        </Layout>
    );
};

export default StudentApplications;
