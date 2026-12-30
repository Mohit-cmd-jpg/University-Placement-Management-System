import { useState } from 'react';
import { FiDownload } from 'react-icons/fi';
import toast from 'react-hot-toast';
import { jobAPI } from '../../services/api';
import Facts from './Facts';

const formatDate = (value) => (value ? new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '');

const List = ({ title, items }) => (items?.length > 0 ? (
    <section className="detail">
        <h3>{title}</h3>
        <ul>{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
    </section>
) : null);

const Attachment = ({ job }) => {
    const [busy, setBusy] = useState(false);

    const download = async () => {
        setBusy(true);
        try {
            const { data: blob } = await jobAPI.getAttachment(job._id);
            if (!blob || blob.size === 0) { toast.error('Downloaded file is empty'); return; }
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.download = job.attachmentFileName || 'attachment';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            toast.success('Attachment downloaded');
        } catch (err) {
            console.error('Attachment download error:', err);
            toast.error(err.response?.status === 404
                ? 'Attachment not found'
                : err.response?.data?.error || err.message || 'Failed to download attachment');
        } finally {
            setBusy(false);
        }
    };

    return (
        <section className="detail">
            <h3>Attachment</h3>
            <button type="button" className="btn btn-sm" onClick={download} disabled={busy}>
                <FiDownload aria-hidden="true" /> {busy ? 'Downloading...' : job.attachmentFileName || 'Download file'}
            </button>
        </section>
    );
};

/** Everything a job post holds, in the same order wherever it is opened. */
const JobDetails = ({ job, extraFacts = [], showAttachment = true }) => {
    const eligibility = job.eligibility || {};
    return (
        <>
            <Facts items={[
                ['Location', job.location],
                ['Type', job.type],
                ['Salary', job.salary ? `₹ ${job.salary}` : 'Not disclosed'],
                ['Openings', job.openings || 1],
                ['Deadline', formatDate(job.deadline)],
                ['Batch', eligibility.batch || 'Any'],
                ['Minimum CGPA', eligibility.minCGPA > 0 ? eligibility.minCGPA : 'None'],
                ...extraFacts,
            ]} />
            {eligibility.branches?.length > 0 && (
                <section className="detail">
                    <h3>Eligible branches</h3>
                    <p>{eligibility.branches.join(', ')}</p>
                </section>
            )}
            {eligibility.skills?.length > 0 && (
                <section className="detail">
                    <h3>Required skills</h3>
                    <div className="tags">{eligibility.skills.map((s) => <span key={s} className="skill-tag">{s}</span>)}</div>
                </section>
            )}
            {job.description && (
                <section className="detail">
                    <h3>About the role</h3>
                    <p className="pre-wrap">{job.description}</p>
                </section>
            )}
            <List title="Requirements" items={job.requirements} />
            <List title="Responsibilities" items={job.responsibilities} />
            <List title="Perks" items={job.perks} />
            {showAttachment && job.attachmentFile && <Attachment job={job} />}
        </>
    );
};

export default JobDetails;
