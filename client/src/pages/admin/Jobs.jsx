import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import VoiceWave from '../../components/motion/VoiceWave';
import JobDetails from '../../components/shared/JobDetails';
import Modal from '../../components/shared/Modal';
import PageLoader from '../../components/shared/PageLoader';
import StatusBadge from '../../components/shared/StatusBadge';
import { adminAPI, jobAPI } from '../../services/api';
import toast from 'react-hot-toast';

const TABS = ['pending', 'approved', 'rejected', 'all'];

const AdminJobs = () => {
    const [jobs, setJobs] = useState([]);
    const [tab, setTab] = useState('pending');
    const [loading, setLoading] = useState(true);
    const [selectedJob, setSelectedJob] = useState(null);
    const [showWhatsAppModal, setShowWhatsAppModal] = useState(false);
    const [whatsappText, setWhatsappText] = useState('');
    const [importing, setImporting] = useState(false);

    useEffect(() => { loadJobs(); }, []);

    const loadJobs = async () => {
        try { const res = await jobAPI.getAll(); setJobs(res.data); } catch { toast.error('Could not load jobs'); } finally { setLoading(false); }
    };

    const updateStatus = async (id, status) => {
        try {
            await adminAPI.updateJobStatus(id, status);
            setJobs(jobs.map(j => j._id === id ? { ...j, status } : j));
            setSelectedJob(null);
            toast.success(`Job ${status}`);
        } catch { toast.error('Error updating status'); }
    };

    const handleImportWhatsApp = async () => {
        if (!whatsappText.trim()) return toast.error('Please enter WhatsApp text');
        setImporting(true);
        try {
            await adminAPI.importWhatsAppJob({ text: whatsappText });
            toast.success('Job imported successfully');
            setShowWhatsAppModal(false);
            setWhatsappText('');
            loadJobs();
        } catch (error) {
            toast.error(error.response?.data?.error || 'Failed to import job');
        } finally {
            setImporting(false);
        }
    };

    const filtered = tab === 'all' ? jobs : jobs.filter(j => j.status === tab);

    if (loading) return <PageLoader title="Job approvals" />;

    const decisions = (job, small = '') => (
        <>
            {job.status !== 'rejected' && <button type="button" className={`btn btn-outline-danger ${small}`} onClick={() => updateStatus(job._id, 'rejected')}>Reject</button>}
            {job.status !== 'approved' && <button type="button" className={`btn btn-primary ${small}`} onClick={() => updateStatus(job._id, 'approved')}>Approve</button>}
        </>
    );

    return (
        <Layout title="Job approvals">
            <div className="fade-in">
                <div className="toolbar">
                    <div className="tabs">
                        {TABS.map((t) => (
                            <button key={t} type="button" className={`tab ${tab === t ? 'active' : ''}`} aria-pressed={tab === t} onClick={() => setTab(t)}>
                                {t.charAt(0).toUpperCase() + t.slice(1)} ({t === 'all' ? jobs.length : jobs.filter((j) => j.status === t).length})
                            </button>
                        ))}
                    </div>
                    <button type="button" className="btn btn-sm" onClick={() => setShowWhatsAppModal(true)}>Import from WhatsApp</button>
                </div>

                {filtered.length === 0 ? (
                    <div className="empty-state"><h3>{tab === 'pending' ? 'Nothing waiting for approval' : `No ${tab === 'all' ? '' : `${tab} `}jobs`}</h3></div>
                ) : (
                    <div className="table-container">
                        <table className="responsive-table">
                            <thead><tr><th>Job</th><th>Recruiter</th><th>Type</th><th>Status</th><th><span className="sr-only">Actions</span></th></tr></thead>
                            <tbody>
                                {filtered.map((job) => (
                                    <tr key={job._id}>
                                        <td data-label="Job">
                                            <div>
                                                <button type="button" className="link-cell" onClick={() => setSelectedJob(job)}>{job.title}</button>
                                                <div className="muted">{job.company}</div>
                                            </div>
                                        </td>
                                        <td data-label="Recruiter">{job.postedBy?.name || <span className="muted">Not given</span>}</td>
                                        <td data-label="Type">{job.type}</td>
                                        <td data-label="Status"><StatusBadge status={job.status} /></td>
                                        <td>
                                            <div className="row-actions">
                                                <button type="button" className="btn btn-sm" onClick={() => setSelectedJob(job)}>Review</button>
                                                {job.status === 'pending' && decisions(job, 'btn-sm')}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {selectedJob && (
                <Modal
                    title={selectedJob.title}
                    subtitle={<>{selectedJob.company} <StatusBadge status={selectedJob.status} /></>}
                    onClose={() => setSelectedJob(null)}
                    actions={selectedJob.status === 'pending' ? decisions(selectedJob) : null}
                >
                    <JobDetails job={selectedJob} extraFacts={[['Posted by', selectedJob.postedBy?.name]]} />
                </Modal>
            )}

            {showWhatsAppModal && (
                <Modal
                    title="Import from WhatsApp"
                    subtitle="Paste the message as it was sent. The job title, company and dates are picked out for you."
                    onClose={() => setShowWhatsAppModal(false)}
                    locked={importing}
                    actions={(
                        <>
                            <button type="button" className="btn" onClick={() => setShowWhatsAppModal(false)} disabled={importing}>Cancel</button>
                            <button type="button" className="btn btn-primary" onClick={handleImportWhatsApp} disabled={importing}>{importing ? 'Importing...' : 'Import job'}</button>
                        </>
                    )}
                >
                    <textarea aria-label="WhatsApp message" rows="10" value={whatsappText} onChange={(e) => setWhatsappText(e.target.value)} disabled={importing} />
                    {importing && <div className="mt-2"><VoiceWave mode="thinking" size="sm" /></div>}
                </Modal>
            )}
        </Layout>
    );
};

export default AdminJobs;
