import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import Layout from '../../components/Layout';
import ATSScoreCard from '../../components/ATSScoreCard';
import CountUp from '../../components/motion/CountUp';
import ScoreLine from '../../components/motion/ScoreLine';
import VoiceWave from '../../components/motion/VoiceWave';
import Modal from '../../components/shared/Modal';
import PageLoader from '../../components/shared/PageLoader';
import StatusBadge from '../../components/shared/StatusBadge';
import StudentRecord from '../../components/shared/StudentRecord';
import { jobAPI, applicationAPI, FILE_BASE_URL } from '../../services/api';

const FILTERS = ['all', 'approved', 'pending', 'rejected'];

const formatDate = (value) => (value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const matchOf = (app) => app.aiEvaluation?.matchScore || app.aiEvaluation?.matchPercentage || 0;

/** The next decision for an application, or null when there is none. */
const nextDecision = (status) => {
    if (status === 'applied') return ['shortlisted', 'Shortlist'];
    if (status === 'shortlisted') return ['selected', 'Select'];
    return null;
};

const Evaluation = ({ app, busy, onCheck }) => {
    const ai = app.aiEvaluation;
    if (!app.atsEvaluation && !matchOf(app)) return null;
    return (
        <section className="detail">
            <div className="section-head">
                <h3>Match with this job {ai?.recommendation && <StatusBadge status={ai.recommendation} />}</h3>
                {app.atsEvaluation && <button type="button" className="btn-text" onClick={onCheck} disabled={busy}>{busy ? 'Checking...' : 'Check again'}</button>}
            </div>
            {app.atsEvaluation ? <ATSScoreCard result={app.atsEvaluation} /> : (
                <div className="ats">
                    <div className="big-score"><CountUp value={matchOf(app)} /><small> of 100</small></div>
                    <div className="ats-parts">
                        <ScoreLine label="Skills" score={ai.skillMatchScore || 0} max={100} />
                        <ScoreLine label="Experience" score={ai.experienceMatchScore || 0} max={100} delay={0.07} />
                    </div>
                    {ai.strengthSummary && <section><h4>Strengths</h4><p>{ai.strengthSummary}</p></section>}
                    {ai.riskFactors?.length > 0 && <section><h4>Risks</h4><ul>{ai.riskFactors.slice(0, 3).map((r, i) => <li key={i}>{r}</li>)}</ul></section>}
                </div>
            )}
        </section>
    );
};

const MyJobs = () => {
    const [jobs, setJobs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedJob, setSelectedJob] = useState(null);
    const [applicants, setApplicants] = useState([]);
    const [loadingApplicants, setLoadingApplicants] = useState(false);
    const [ranking, setRanking] = useState(false);
    const [selectedCandidate, setSelectedCandidate] = useState(null);
    const [reEvaluating, setReEvaluating] = useState(false);

    const [searchParams, setSearchParams] = useSearchParams();
    const filter = searchParams.get('filter') || 'all';

    useEffect(() => { loadJobs(); }, []);

    // The dashboard links here with ?job=<id> to open that job's applicants
    useEffect(() => {
        const wanted = jobs.find((j) => j._id === searchParams.get('job'));
        if (!wanted) return;
        viewApplicants(wanted);
        setSearchParams({}, { replace: true });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [jobs]);

    const loadJobs = async () => {
        try { const res = await jobAPI.getMyJobs(); setJobs(res.data); } catch { toast.error('Could not load your jobs'); } finally { setLoading(false); }
    };

    const viewApplicants = async (job) => {
        setSelectedJob(job);
        setSelectedCandidate(null);
        setApplicants([]);
        setLoadingApplicants(true);
        try {
            const res = await applicationAPI.getJobApplicants(job._id);
            setApplicants(res.data);
        } catch {
            toast.error('Could not load applicants');
        } finally {
            setLoadingApplicants(false);
        }
    };

    const handleAIRank = async () => {
        if (!selectedJob || ranking) return;
        setRanking(true);
        const toastId = toast.loading('Ranking candidates against the job');
        try {
            const res = await applicationAPI.aiRank(selectedJob._id);
            setApplicants(res.data);
            toast.success(`${res.data.length} candidates ranked`, { id: toastId });
        } catch (err) {
            toast.error(err.response?.data?.error || 'AI Ranking failed', { id: toastId });
        } finally {
            setRanking(false);
        }
    };

    const updateAppStatus = async (appId, status) => {
        try {
            await applicationAPI.updateStatus(appId, status);
            setApplicants(applicants.map(app => app._id === appId ? { ...app, status } : app));
            toast.success(`Status updated to ${status}`);
        } catch {
            toast.error('Failed to update status');
        }
    };

    const handleReEvaluate = async (candidateId) => {
        setReEvaluating(true);
        const toastId = toast.loading('Checking the resume again');
        try {
            const res = await applicationAPI.reEvaluateResume(candidateId);
            setApplicants(applicants.map(app => 
                app._id === candidateId 
                    ? { ...app, atsEvaluation: res.data.atsEvaluation, aiEvaluation: res.data.aiEvaluation }
                    : app
            ));
            setSelectedCandidate(prev => ({ 
                ...prev, 
                atsEvaluation: res.data.atsEvaluation,
                aiEvaluation: res.data.aiEvaluation 
            }));
            toast.success('Resume checked again', { id: toastId });
        } catch (err) {
            toast.error(err.response?.data?.error || 'Re-evaluation failed', { id: toastId });
        } finally {
            setReEvaluating(false);
        }
    };

    const deleteJob = async (id) => {
        if (!window.confirm('Delete this job?')) return;
        try { await jobAPI.delete(id); setJobs(jobs.filter(j => j._id !== id)); toast.success('Job deleted'); } catch { toast.error('Failed to delete'); }
    };

    if (loading) return <PageLoader title="My jobs" />;

    const shownJobs = filter === 'all' ? jobs : jobs.filter((j) => j.status === filter);
    const rankedCount = applicants.filter((a) => matchOf(a) > 0).length;
    const closeCandidate = () => setSelectedCandidate(null);
    const decide = (status) => { updateAppStatus(selectedCandidate._id, status); closeCandidate(); };
    const candidateStep = selectedCandidate && nextDecision(selectedCandidate.status);

    return (
        <Layout title="My jobs">
            <div className="fade-in">
                {jobs.length === 0 ? (
                    <div className="empty-state">
                        <h3>No jobs posted yet</h3>
                        <p>The placement office approves each job before students see it.</p>
                        <Link to="/recruiter/post-job" className="btn btn-primary mt-2">Post a job</Link>
                    </div>
                ) : (
                    <>
                        <div className="toolbar">
                            <div className="tabs">
                                {FILTERS.map((key) => {
                                    const count = key === 'all' ? jobs.length : jobs.filter((j) => j.status === key).length;
                                    return (
                                        <button key={key} type="button" className={`tab ${filter === key ? 'active' : ''}`} aria-pressed={filter === key} onClick={() => setSearchParams(key === 'all' ? {} : { filter: key }, { replace: true })}>
                                            {key.charAt(0).toUpperCase() + key.slice(1)} ({count})
                                        </button>
                                    );
                                })}
                            </div>
                            <Link to="/recruiter/post-job" className="btn btn-primary btn-sm">Post a job</Link>
                        </div>
                        {shownJobs.length === 0 ? <div className="empty-state"><h3>No {filter} jobs</h3></div> : (
                            <div className="table-container">
                                <table className="responsive-table">
                                    <thead><tr><th>Job</th><th>Type</th><th>Deadline</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                                    <tbody>
                                        {shownJobs.map((job) => (
                                            <tr key={job._id}>
                                                <td data-label="Job"><button type="button" className="link-cell" onClick={() => viewApplicants(job)}>{job.title}</button></td>
                                                <td data-label="Type">{job.type}</td>
                                                <td data-label="Deadline">{formatDate(job.deadline)}</td>
                                                <td data-label="Status"><StatusBadge status={job.status} /></td>
                                                <td>
                                                    <div className="row-actions">
                                                        <button type="button" className="btn btn-sm" onClick={() => viewApplicants(job)}>Applicants</button>
                                                        <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => deleteJob(job._id)}>Delete</button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </>
                )}
            </div>

            {selectedJob && !selectedCandidate && (
                <Modal wide title={selectedJob.title} subtitle={loadingApplicants ? 'Loading applicants' : `${applicants.length} ${applicants.length === 1 ? 'applicant' : 'applicants'}, ${rankedCount} ranked`} onClose={() => setSelectedJob(null)}>
                    {applicants.length > 0 && (
                        <div className="toolbar">
                            <button type="button" className="btn btn-primary btn-sm" onClick={handleAIRank} disabled={ranking}>{ranking ? 'Ranking...' : 'Rank with AI'}</button>
                            {ranking ? <VoiceWave mode="thinking" size="sm" /> : <span className="muted">Open an applicant to see the full profile and match report.</span>}
                        </div>
                    )}
                    {loadingApplicants ? (
                        <div className="stack">{[0, 1, 2].map((n) => <div key={n} className="skeleton" style={{ height: 52 }} />)}</div>
                    ) : applicants.length === 0 ? <p className="muted">No one has applied yet.</p> : (
                        <div className="table-container">
                            <table className="responsive-table">
                                <thead><tr><th>Candidate</th><th>Match</th><th className="hidden-mobile">Skills</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                                <tbody>
                                    {applicants.map((app) => {
                                        const match = matchOf(app);
                                        const step = nextDecision(app.status);
                                        const sp = app.student?.studentProfile || {};
                                        return (
                                            <tr key={app._id}>
                                                <td data-label="Candidate">
                                                    <div>
                                                        <button type="button" className="link-cell" onClick={() => setSelectedCandidate(app)}>{app.student?.name || 'Student removed'}</button>
                                                        <div className="muted hidden-mobile">{app.student?.email}</div>
                                                    </div>
                                                </td>
                                                <td data-label="Match">
                                                    {match > 0 ? (
                                                        <div className="match">
                                                            <span>{match}%</span>
                                                            <span className="meter" aria-hidden="true"><span className={match < 50 ? 'low' : ''} style={{ width: `${match}%` }} /></span>
                                                        </div>
                                                    ) : <span className="muted">Not ranked</span>}
                                                </td>
                                                <td data-label="Skills" className="hidden-mobile">{(sp.skills || []).slice(0, 3).join(', ')}</td>
                                                <td data-label="Status"><StatusBadge status={app.status} /></td>
                                                <td>
                                                    <div className="row-actions">
                                                        {sp.resumeUrl && <a href={`${FILE_BASE_URL}${sp.resumeUrl}`} target="_blank" rel="noreferrer" className="btn btn-sm">Resume</a>}
                                                        {step && <button type="button" className="btn btn-sm btn-primary" onClick={() => updateAppStatus(app._id, step[0])}>{step[1]}</button>}
                                                        {app.status !== 'rejected' && <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => updateAppStatus(app._id, 'rejected')}>Reject</button>}
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </Modal>
            )}

            {selectedCandidate && (
                <Modal
                    wide
                    title={selectedCandidate.student?.name || 'Applicant'}
                    subtitle={<>Applied {formatDate(selectedCandidate.appliedAt)} <StatusBadge status={selectedCandidate.status} /></>}
                    onClose={closeCandidate}
                    actions={(
                        <>
                            <button type="button" className="btn" onClick={closeCandidate}>Back to applicants</button>
                            {selectedCandidate.status !== 'rejected' && <button type="button" className="btn btn-outline-danger" onClick={() => decide('rejected')}>Reject</button>}
                            {candidateStep && <button type="button" className="btn btn-primary" onClick={() => decide(candidateStep[0])}>{candidateStep[1]}</button>}
                        </>
                    )}
                >
                    <StudentRecord student={selectedCandidate.student} />
                    <Evaluation app={selectedCandidate} busy={reEvaluating} onCheck={() => handleReEvaluate(selectedCandidate._id)} />
                </Modal>
            )}
        </Layout>
    );
};

export default MyJobs;
