import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import { FiChevronDown, FiSearch } from 'react-icons/fi';
import toast from 'react-hot-toast';
import Layout from '../../components/Layout';
import CountUp from '../../components/motion/CountUp';
import ScoreLine from '../../components/motion/ScoreLine';
import VoiceWave from '../../components/motion/VoiceWave';
import Modal from '../../components/shared/Modal';
import ProfileNotice from '../../components/shared/ProfileNotice';
import StatusBadge from '../../components/shared/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { jobAPI, applicationAPI, studentAPI, FILE_BASE_URL } from '../../services/api';
import { getProfileCompletion } from '../../services/profileCompletion';
import { prepStateFor } from '../../utils/jobPrep';

const CRITERIA = [
    ['technicalSkills', 'Technical skills', 'technicalSkillsScore'],
    ['projects', 'Projects', 'projectsScore'],
    ['experience', 'Experience', 'experienceScore'],
    ['ats', 'ATS format', 'atsScore'],
    ['clarity', 'Clarity and impact', 'clarityScore'],
];

const DAY = 24 * 60 * 60 * 1000;
const EASE = [0.22, 1, 0.36, 1];

const greeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    return hour < 17 ? 'Good afternoon' : 'Good evening';
};

const daysLeft = (deadline) => Math.ceil((new Date(deadline).getTime() - Date.now()) / DAY);

const phaseProgress = (phase) => {
    const items = [...(phase.topics || []), ...(phase.tasks || [])];
    return { total: items.length, done: items.filter((t) => t.completed).length };
};

const Checklist = ({ title, items = [], onToggle }) => (
    <div>
        <h4>{title}</h4>
        {items.map((item, i) => (
            <label key={i} className="check">
                <input type="checkbox" checked={!!item.completed} onChange={() => onToggle(i, !!item.completed)} />
                <span>{item.name || item}</span>
            </label>
        ))}
    </div>
);

const StudentDashboard = () => {
    const { user, updateUser } = useAuth();
    const navigate = useNavigate();
    const [jobs, setJobs] = useState([]);
    const [applications, setApplications] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingReco, setLoadingReco] = useState(false);
    const [targetRole, setTargetRole] = useState('');
    const [showRecoInput, setShowRecoInput] = useState(false);
    const [openPhase, setOpenPhase] = useState(0);
    const [showAnalysis, setShowAnalysis] = useState(false);
    const [showProfilePopup, setShowProfilePopup] = useState(true);
    const [query, setQuery] = useState('');

    useEffect(() => {
        Promise.all([jobAPI.getAll(), applicationAPI.getMyApplications()])
            .then(([jobsRes, appsRes]) => {
                setJobs(jobsRes.data);
                setApplications(appsRes.data);
            })
            .catch(() => toast.error('Could not load your jobs and applications'))
            .finally(() => setLoading(false));
    }, []);

    const handleGetRecommendations = async (e) => {
        e.preventDefault();
        if (!targetRole.trim()) {
            toast.error('Enter the job role you are aiming for');
            return;
        }

        setLoadingReco(true);
        try {
            await studentAPI.getRecommendations(targetRole);
            const profileRes = await studentAPI.getProfile();
            updateUser(profileRes.data);
            setShowRecoInput(false);
            setTargetRole('');
            setOpenPhase(0);
            toast.success('Your study plan is ready');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to generate recommendations');
        } finally {
            setLoadingReco(false);
        }
    };

    const handleToggleTopic = async (phaseIndex, index, currentStatus, isTask = false) => {
        try {
            const res = await studentAPI.updateRecommendationProgress({
                phaseIndex,
                [isTask ? 'taskIndex' : 'topicIndex']: index,
                completed: !currentStatus,
                isTask,
            });
            const updatedUser = JSON.parse(JSON.stringify(user));
            updatedUser.studentProfile.aiRecommendations.roadmap = res.data.roadmap;
            updateUser(updatedUser);
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to update progress');
        }
    };

    const profile = user?.studentProfile || {};
    const resume = profile.aiResumeAnalysis;
    const resumeScore = resume?.resumeScore || resume?.score || 0;
    const hasResume = resumeScore > 0;
    const scores = CRITERIA.map(([key, label, field]) => ({ key, label, score: resume?.[field] || 0, ...(resume?.criteriaBreakdown?.[key] || {}) }));
    const weakest = scores.reduce((low, c) => (c.score < low.score ? c : low), scores[0]);
    const completion = getProfileCompletion(user);
    const plan = profile.aiRecommendations;
    const roadmap = Array.isArray(plan?.roadmap) ? plan.roadmap : [];

    const appliedIds = new Set(applications.map((a) => a.job?._id));
    const closing = jobs
        .filter((j) => j.deadline && daysLeft(j.deadline) >= 0 && !appliedIds.has(j._id))
        .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))
        .slice(0, 3);

    const interview = applications.find((a) => a.status === 'interview' && a.job);
    const nextPhase = roadmap.find((p) => { const { total, done } = phaseProgress(p); return total > done; });
    const nextStep = (() => {
        if (interview) {
            return {
                title: `Get ready for your ${interview.job.company} interview`,
                text: `Practise questions for ${interview.job.title} with the AI interviewer first.`,
                action: 'Start practice', to: '/student/preparation/ai-mock', state: prepStateFor(interview.job),
            };
        }
        if (!hasResume) return { title: 'Upload your resume', text: 'You get a score out of 100, the skills you are missing and what to fix first.', action: 'Upload resume', to: '/student/profile' };
        if (nextPhase) {
            const item = [...(nextPhase.topics || []), ...(nextPhase.tasks || [])].find((t) => !t.completed);
            return { title: `Next in your plan: ${item.name || nextPhase.title}`, text: `Part of "${nextPhase.title}" for your ${plan.targetRole || 'target'} goal.`, action: 'Practise it', to: '/student/preparation' };
        }
        return { title: 'Practise an interview', text: 'Answer out loud, get follow-up questions and a scored report at the end.', action: 'Start practice', to: '/student/preparation/ai-mock' };
    })();

    const handleSearch = (e) => {
        e.preventDefault();
        navigate(`/student/jobs${query.trim() ? `?q=${encodeURIComponent(query.trim())}` : ''}`);
    };

    return (
        <Layout title="Dashboard">
            <div className="fade-in">
                <div className="page-head">
                    <div>
                        <h2 className="page-title">{greeting()}, {user?.name?.split(' ')[0]}</h2>
                        {!user?.isVerified && <p>The placement office has not verified your profile yet.</p>}
                    </div>
                    <form className="search" role="search" onSubmit={handleSearch}>
                        <FiSearch aria-hidden="true" />
                        <input type="search" aria-label="Search jobs or companies" placeholder="Search jobs or companies" value={query} onChange={(e) => setQuery(e.target.value)} />
                    </form>
                </div>

                {!completion.isComplete && showProfilePopup ? (
                    <ProfileNotice completion={completion} to="/student/profile" onDismiss={() => setShowProfilePopup(false)} />
                ) : !loading && (
                    <section className="next-step fade-in">
                        <div>
                            <h2>{nextStep.title}</h2>
                            <p>{nextStep.text}</p>
                        </div>
                        <Link to={nextStep.to} state={nextStep.state} className="btn">{nextStep.action}</Link>
                    </section>
                )}

                <div className="home-grid">
                    <div>
                        <section className="section">
                            <div className="section-head">
                                <h2>Your applications</h2>
                                {applications.length > 0 && <Link to="/student/applications">View all {applications.length}</Link>}
                            </div>
                            {loading ? (
                                <div className="stack">{[0, 1, 2].map((n) => <div key={n} className="skeleton" style={{ height: 52 }} />)}</div>
                            ) : applications.length === 0 ? (
                                <div className="empty-state">
                                    <h3>No applications yet</h3>
                                    <p>Jobs you apply to appear here with their current stage.</p>
                                    <Link to="/student/jobs" className="btn btn-text">Browse jobs</Link>
                                </div>
                            ) : (
                                <div className="row-list">
                                    {applications.slice(0, 4).map((app) => (
                                        <Link key={app._id} to="/student/applications" className="row">
                                            <div>
                                                <strong>{app.job?.title || 'Job removed'}</strong>
                                                <span className="muted">{[app.job?.company, app.job?.location].filter(Boolean).join(', ')}</span>
                                            </div>
                                            <StatusBadge status={app.status} />
                                        </Link>
                                    ))}
                                </div>
                            )}
                        </section>

                        {closing.length > 0 && (
                            <section className="section">
                                <div className="section-head">
                                    <h2>Closing soon</h2>
                                    <Link to="/student/jobs">See all {jobs.length} jobs</Link>
                                </div>
                                <div className="closing-grid">
                                    {closing.map((job) => {
                                        const left = daysLeft(job.deadline);
                                        return (
                                            <Link key={job._id} to={`/student/jobs?q=${encodeURIComponent(job.title)}`} className="closing">
                                                <strong>{job.title}</strong>
                                                <span>{[job.company, job.salary].filter(Boolean).join(', ')}</span>
                                                <span>
                                                    {left <= 0 ? 'Last day' : `${left} ${left === 1 ? 'day' : 'days'} left`}
                                                    <b>View</b>
                                                </span>
                                            </Link>
                                        );
                                    })}
                                </div>
                            </section>
                        )}

                        <section className="section" id="plan">
                            <div className="section-head">
                                <h2>Study plan{plan?.targetRole ? ` for ${plan.targetRole}` : ''}</h2>
                                {plan && !showRecoInput && (
                                    <button type="button" className="btn-text" onClick={() => { setTargetRole(plan.targetRole || ''); setShowRecoInput(true); }}>Make a new plan</button>
                                )}
                            </div>

                            {showRecoInput ? (
                                <form className="card" onSubmit={handleGetRecommendations}>
                                    <div className="form-group">
                                        <label htmlFor="target-role">Which role are you aiming for?</label>
                                        <input id="target-role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="Frontend Developer" disabled={loadingReco} />
                                    </div>
                                    {loadingReco && (
                                        <div className="mb-2" role="status">
                                            <VoiceWave mode="thinking" size="sm" />
                                            <p className="form-hint">Reading your resume and building the plan. This can take a minute.</p>
                                        </div>
                                    )}
                                    <div className="row-actions" style={{ justifyContent: 'flex-start' }}>
                                        <button type="submit" className="btn btn-primary" disabled={loadingReco}>{loadingReco ? 'Building plan...' : 'Build plan'}</button>
                                        <button type="button" className="btn" onClick={() => setShowRecoInput(false)} disabled={loadingReco}>Cancel</button>
                                    </div>
                                </form>
                            ) : plan ? (
                                <>
                                    {plan.overallAssessment && <p className="mb-2" style={{ color: 'var(--text-secondary)' }}>{plan.overallAssessment}</p>}
                                    {roadmap.length === 0 && <p className="muted">This plan has no steps. Make a new one.</p>}
                                    <div className={roadmap.length ? 'row-list' : undefined}>
                                        {roadmap.map((phase, idx) => {
                                            const isOpen = openPhase === idx;
                                            const { total, done } = phaseProgress(phase);
                                            return (
                                                <div key={idx} className="phase">
                                                    <button type="button" aria-expanded={isOpen} onClick={() => setOpenPhase(isOpen ? -1 : idx)}>
                                                        <span>
                                                            <strong>{phase.title}</strong>
                                                            <span className="muted">{[phase.phase, `${done} of ${total} done`].filter(Boolean).join(', ')}</span>
                                                        </span>
                                                        <span className="meter" aria-hidden="true"><span style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></span>
                                                        <FiChevronDown aria-hidden="true" />
                                                    </button>
                                                    <AnimatePresence initial={false}>
                                                        {isOpen && (
                                                            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: EASE }} style={{ overflow: 'hidden' }}>
                                                                <div className="phase-body">
                                                                    {phase.topics?.length > 0 && <Checklist title="Learn" items={phase.topics} onToggle={(i, on) => handleToggleTopic(idx, i, on)} />}
                                                                    {phase.tasks?.length > 0 && <Checklist title="Do" items={phase.tasks} onToggle={(i, on) => handleToggleTopic(idx, i, on, true)} />}
                                                                </div>
                                                            </motion.div>
                                                        )}
                                                    </AnimatePresence>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </>
                            ) : (
                                <div className="empty-state">
                                    <h3>No study plan yet</h3>
                                    <p>{hasResume ? 'Name a role and get topics and tasks in the order to do them.' : 'The plan is built from your resume, so upload that first.'}</p>
                                    {hasResume
                                        ? <button type="button" className="btn btn-primary mt-2" onClick={() => setShowRecoInput(true)}>Build my plan</button>
                                        : <Link to="/student/profile" className="btn btn-primary mt-2">Upload resume</Link>}
                                </div>
                            )}
                        </section>
                    </div>

                    <section>
                        <div className="section-head"><h2>Resume score</h2></div>
                        {hasResume ? (
                            <>
                                <div className="big-score"><CountUp value={resumeScore} /><small> of 100</small></div>
                                <div className="score-list">
                                    {scores.map((c, i) => <ScoreLine key={c.key} label={c.label} score={c.score} delay={i * 0.07} />)}
                                </div>
                                {(weakest.notes || resume.suggestions?.[0]) && <p style={{ color: 'var(--text-secondary)' }}>{weakest.notes || resume.suggestions[0]}</p>}
                                <button type="button" className="btn btn-primary mt-2 w-100" onClick={() => setShowAnalysis(true)}>See full analysis</button>
                                <div className="flex justify-between">
                                    <Link to="/student/profile" className="btn btn-text">Update resume</Link>
                                    {profile.resumeUrl && <a href={`${FILE_BASE_URL}${profile.resumeUrl}`} target="_blank" rel="noreferrer" className="btn btn-text">Open PDF</a>}
                                </div>
                            </>
                        ) : (
                            <>
                                <p className="muted">Upload your resume as a PDF to see how it scores and which skills are missing.</p>
                                <Link to="/student/profile" className="btn mt-2">Upload resume</Link>
                            </>
                        )}
                    </section>
                </div>
            </div>

            {showAnalysis && (
                <Modal title="Resume analysis" subtitle={`${resumeScore} of 100`} onClose={() => setShowAnalysis(false)} actions={<Link to="/student/profile" className="btn btn-primary">Update resume</Link>}>
                    <div className="stack">
                        {scores.map((c, i) => <ScoreLine key={c.key} label={c.grade ? `${c.label}, grade ${c.grade}` : c.label} score={c.score} note={c.notes} delay={i * 0.07} />)}
                    </div>
                    {[['Strengths', resume.strengths], ['Gaps', resume.weaknesses], ['What to change', resume.suggestions]].map(([title, items]) => items?.length > 0 && (
                        <section key={title} className="detail">
                            <h3>{title}</h3>
                            <ul>{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
                        </section>
                    ))}
                    {resume.missingSkills?.length > 0 && (
                        <section className="detail">
                            <h3>Missing skills</h3>
                            <div className="tags">{resume.missingSkills.map((s, i) => <span key={i} className="badge badge-warning">{s}</span>)}</div>
                        </section>
                    )}
                </Modal>
            )}
        </Layout>
    );
};

export default StudentDashboard;
