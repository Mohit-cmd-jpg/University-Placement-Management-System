import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FiMapPin, FiClock, FiUsers, FiSearch, FiCheck, FiExternalLink } from 'react-icons/fi';
import toast from 'react-hot-toast';
import Layout from '../../components/Layout';
import VoiceWave from '../../components/motion/VoiceWave';
import JobDetails from '../../components/shared/JobDetails';
import Modal from '../../components/shared/Modal';
import PageLoader from '../../components/shared/PageLoader';
import { jobAPI, applicationAPI } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { prepStateFor } from '../../utils/jobPrep';

const isCommunity = (job) => !!job.source?.toLowerCase().includes('whatsapp');

const JobCard = ({ job, badge, footer, children }) => (
    <article className="job-card">
        <div className="flex justify-between items-start gap-1">
            <h3>{job.title}</h3>
            {badge}
        </div>
        <p className="company">{job.company}</p>
        <div className="meta">
            <span><FiMapPin aria-hidden="true" /> {job.location || 'Remote'}</span>
            <span><FiClock aria-hidden="true" /> {job.type || 'Full-time'}</span>
            {job.openings && <span><FiUsers aria-hidden="true" /> {job.openings} {job.openings === 1 ? 'opening' : 'openings'}</span>}
        </div>
        {children}
        {footer && <p className="job-foot">{footer}</p>}
    </article>
);

const StudentJobs = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [jobs, setJobs] = useState([]);
    const [externalJobs, setExternalJobs] = useState([]);
    const [activeTab, setActiveTab] = useState('internal');
    const [loading, setLoading] = useState(true);
    const [loadingExternal, setLoadingExternal] = useState(false);
    const [selectedJob, setSelectedJob] = useState(null);
    const [appliedJobs, setAppliedJobs] = useState([]);
    const [coverLetter, setCoverLetter] = useState('');
    const [applying, setApplying] = useState(false);
    const [searchParams, setSearchParams] = useSearchParams();
    const query = searchParams.get('q') || '';

    useEffect(() => { loadData(); }, []);

    useEffect(() => {
        if (activeTab === 'external' && externalJobs.length === 0) {
            loadExternalJobs();
        }
    }, [activeTab]);

    const loadData = async () => {
        try {
            const [jobsRes, appsRes] = await Promise.all([jobAPI.getAll(), applicationAPI.getMyApplications()]);
            setJobs(jobsRes.data);
            setAppliedJobs(appsRes.data.map(a => a.job?._id));
        } catch { toast.error('Could not load jobs'); } finally { setLoading(false); }
    };

    const loadExternalJobs = async () => {
        setLoadingExternal(true);
        try {
            const res = await jobAPI.getExternalJobs();
            setExternalJobs(res.data);
        } catch {
            toast.error('Could not load jobs from the web');
        } finally {
            setLoadingExternal(false);
        }
    };

    const getMissingProfileFields = () => {
        const profile = user?.studentProfile || {};
        const missing = [];
        const skills = Array.isArray(profile.skills)
            ? profile.skills.filter((s) => String(s || '').trim())
            : String(profile.skills || '')
                .split(',')
                .map((s) => s.trim())
                .filter(Boolean);

        if (!String(user?.name || '').trim()) missing.push('name');
        if (!String(profile.rollNumber || '').trim()) missing.push('roll number');
        if (skills.length === 0) missing.push('tech stack');
        if (!String(profile.resumeUrl || '').trim()) missing.push('resume');
        return missing;
    };

    const isEligibleToApply = getMissingProfileFields().length === 0;

    const showProfileRequiredMessage = () => {
        const missing = getMissingProfileFields();
        if (missing.length === 0) return;
        toast.error(`Complete profile before applying. Missing: ${missing.join(', ')}`);
    };

    const handleApply = async (jobId) => {
        const missing = getMissingProfileFields();
        if (missing.length > 0) {
            toast.error(`Complete profile before applying. Missing: ${missing.join(', ')}`);
            return;
        }

        setApplying(true);
        try {
            await applicationAPI.apply({ jobId, coverLetter });
            toast.success('Application submitted!');
            setAppliedJobs([...appliedJobs, jobId]);
            setSelectedJob(null);
            setCoverLetter('');
        } catch (err) { toast.error(err.response?.data?.error || 'Error applying'); }
        finally { setApplying(false); }
    };

    if (loading) return <PageLoader title="Jobs" />;

    const matches = (job) => `${job.title} ${job.company} ${job.location || ''} ${(job.eligibility?.skills || []).join(' ')}`.toLowerCase().includes(query.trim().toLowerCase());
    const campusJobs = jobs.filter((j) => !isCommunity(j));
    const communityJobs = jobs.filter(isCommunity);
    const missingFields = getMissingProfileFields();
    const prepare = (job) => navigate('/student/preparation', { state: prepStateFor(job) });
    const closeJob = () => setSelectedJob(null);

    const tabs = [
        ['internal', 'Campus jobs', campusJobs.length],
        ['external', 'From the web', externalJobs.length],
        ['whatsapp', 'Community', communityJobs.length],
    ];

    const noMatch = (
        <div className="empty-state">
            <h3>Nothing matches "{query}"</h3>
            <button type="button" className="btn btn-text" onClick={() => setSearchParams({}, { replace: true })}>Clear search</button>
        </div>
    );

    const renderCampus = () => {
        if (campusJobs.length === 0) return <div className="empty-state"><h3>No campus jobs right now</h3><p>New openings appear here once the placement office approves them.</p></div>;
        const shown = campusJobs.filter(matches);
        if (shown.length === 0) return noMatch;
        return (
            <div className="jobs-grid">
                {shown.map((job) => {
                    const applied = appliedJobs.includes(job._id);
                    const skills = job.eligibility?.skills || [];
                    return (
                        <JobCard key={job._id} job={job} badge={applied && <span className="badge badge-success"><FiCheck aria-hidden="true" /> Applied</span>}>
                            {job.salary && <p className="job-pay">₹ {job.salary}</p>}
                            {skills.length > 0 && (
                                <div className="skills">
                                    {skills.slice(0, 3).map((s) => <span key={s} className="skill-tag">{s}</span>)}
                                    {skills.length > 3 && <span className="skill-tag">+{skills.length - 3}</span>}
                                </div>
                            )}
                            <p className="job-foot">
                                Apply by {new Date(job.deadline).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                                {job.eligibility?.minCGPA > 0 && `, CGPA ${job.eligibility.minCGPA} or above`}
                            </p>
                            <div className="actions">
                                {!applied && (
                                    <button type="button" className="btn btn-primary btn-sm" onClick={() => (isEligibleToApply ? setSelectedJob(job) : showProfileRequiredMessage())}>Apply</button>
                                )}
                                <button type="button" className="btn btn-sm" onClick={() => setSelectedJob({ ...job, viewOnly: true })}>Details</button>
                                <button type="button" className="btn btn-sm" onClick={() => prepare(job)}>Practise</button>
                            </div>
                        </JobCard>
                    );
                })}
            </div>
        );
    };

    const renderCommunity = () => {
        if (communityJobs.length === 0) return <div className="empty-state"><h3>No community jobs right now</h3><p>Jobs the placement office imports from WhatsApp groups appear here.</p></div>;
        const shown = communityJobs.filter(matches);
        if (shown.length === 0) return noMatch;
        return (
            <div className="jobs-grid">
                {shown.map((job) => (
                    <JobCard key={job._id} job={job}>
                        {job.salary && <p className="job-pay">₹ {job.salary}</p>}
                        <div className="actions">
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => setSelectedJob({ ...job, viewOnly: true, isWhatsApp: true })}>Details</button>
                            <button type="button" className="btn btn-sm" onClick={() => prepare(job)}>Practise</button>
                        </div>
                    </JobCard>
                ))}
            </div>
        );
    };

    const renderExternal = () => {
        if (loadingExternal) {
            return (
                <div className="empty-state" role="status">
                    <VoiceWave mode="thinking" size="sm" className="wave-center" />
                    <p className="mt-1">Searching the web for jobs that match your profile</p>
                </div>
            );
        }
        if (externalJobs.length === 0) return <div className="empty-state"><h3>No outside jobs found</h3><p>Add more skills to your profile to widen the search.</p></div>;
        const shown = externalJobs.filter(matches);
        if (shown.length === 0) return noMatch;
        return [
            ['Open to applicants in India', shown.filter((j) => j.isIndia), true],
            ['Outside India, may need a visa', shown.filter((j) => !j.isIndia), false],
        ].map(([title, list, canPrepare]) => (
            <section key={title} className="section">
                <div className="section-head"><h2>{title}</h2></div>
                {list.length === 0 ? <p className="muted">No matches right now.</p> : (
                    <div className="jobs-grid">
                        {list.map((job) => (
                            <JobCard key={job.id} job={job}>
                                {job.salary && <p className="job-pay">{job.salary}</p>}
                                <p className="job-foot">Posted {new Date(job.postedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })} on {job.source}</p>
                                <div className="actions">
                                    <a href={job.applyUrl} target="_blank" rel="noreferrer" className="btn btn-primary btn-sm">Apply on {job.source.split(' ')[0]} <FiExternalLink aria-hidden="true" /></a>
                                    {canPrepare && <button type="button" className="btn btn-sm" onClick={() => prepare(job)}>Practise</button>}
                                </div>
                            </JobCard>
                        ))}
                    </div>
                )}
            </section>
        ));
    };

    const canApply = selectedJob && !selectedJob.viewOnly && !selectedJob.isWhatsApp && !appliedJobs.includes(selectedJob._id);

    return (
        <Layout title="Jobs">
            <div className="fade-in">
                {!isEligibleToApply && activeTab === 'internal' && (
                    <div className="notice">
                        <div>
                            <h3>Finish your profile to apply</h3>
                            <p>Still missing: {missingFields.join(', ')}.</p>
                        </div>
                        <Link to="/student/profile" className="btn btn-sm">Go to profile</Link>
                    </div>
                )}

                <div className="toolbar">
                    <div className="tabs">
                        {tabs.map(([key, label, count]) => (
                            <button key={key} type="button" className={`tab ${activeTab === key ? 'active' : ''}`} aria-pressed={activeTab === key} onClick={() => setActiveTab(key)}>
                                {label}{count > 0 && ` (${count})`}
                            </button>
                        ))}
                    </div>
                    <div className="search">
                        <FiSearch aria-hidden="true" />
                        <input type="search" aria-label="Search jobs" placeholder="Search role, company or skill" value={query} onChange={(e) => setSearchParams(e.target.value ? { q: e.target.value } : {}, { replace: true })} />
                    </div>
                </div>

                <div key={activeTab} className="fade-in">
                    {activeTab === 'internal' ? renderCampus() : activeTab === 'whatsapp' ? renderCommunity() : renderExternal()}
                </div>
            </div>

            {selectedJob && (
                <Modal
                    title={selectedJob.title}
                    subtitle={selectedJob.company}
                    onClose={closeJob}
                    actions={(
                        <>
                            <button type="button" className="btn" onClick={() => prepare(selectedJob)}>Practise for this role</button>
                            {selectedJob.isWhatsApp && selectedJob.applyUrl && (
                                <a href={selectedJob.applyUrl} target="_blank" rel="noreferrer" className="btn btn-primary">Open application page <FiExternalLink aria-hidden="true" /></a>
                            )}
                            {canApply && (
                                <button type="button" className="btn btn-primary" onClick={() => handleApply(selectedJob._id)} disabled={applying || !isEligibleToApply}>
                                    {applying ? 'Submitting...' : 'Submit application'}
                                </button>
                            )}
                        </>
                    )}
                >
                    <JobDetails job={selectedJob} />
                    {canApply && (
                        <div className="form-group detail">
                            <label htmlFor="cover-letter">Cover letter (optional)</label>
                            <textarea id="cover-letter" rows="4" value={coverLetter} onChange={(e) => setCoverLetter(e.target.value)} placeholder="Why this role, and what you would bring to it" />
                        </div>
                    )}
                </Modal>
            )}
        </Layout>
    );
};

export default StudentJobs;
