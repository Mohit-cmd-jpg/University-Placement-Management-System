import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../../components/Layout';
import { jobAPI } from '../../services/api';
import toast from 'react-hot-toast';

const PostJob = () => {
    const navigate = useNavigate();
    const [form, setForm] = useState({
        title: '', company: '', description: '', location: '', type: 'Full-time', salary: '', openings: 1,
        deadline: '', minCGPA: 0, branches: '', skills: '', batch: '',
        requirements: '', responsibilities: '', perks: ''
    });
    const [attachment, setAttachment] = useState(null);
    const [attachmentName, setAttachmentName] = useState('');
    const [loading, setLoading] = useState(false);

    const handleAttachmentChange = (e) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            // Allow only PDF and DOCX
            if (!['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(file.type)) {
                toast.error('Only PDF and DOCX files are allowed');
                return;
            }
            setAttachment(file);
            setAttachmentName(file.name);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const formData = new FormData();
            formData.append('title', form.title);
            formData.append('company', form.company);
            formData.append('description', form.description);
            formData.append('location', form.location);
            formData.append('type', form.type);
            formData.append('salary', form.salary);
            formData.append('openings', parseInt(form.openings));
            formData.append('deadline', form.deadline);
            formData.append('eligibility', JSON.stringify({
                minCGPA: parseFloat(form.minCGPA),
                batch: form.batch,
                branches: form.branches.split(',').map(s => s.trim()).filter(Boolean),
                skills: form.skills.split(',').map(s => s.trim()).filter(Boolean)
            }));
            formData.append('requirements', JSON.stringify(form.requirements.split('\n').filter(Boolean)));
            formData.append('responsibilities', JSON.stringify(form.responsibilities.split('\n').filter(Boolean)));
            formData.append('perks', JSON.stringify(form.perks.split('\n').filter(Boolean)));
            
            if (attachment) {
                formData.append('attachment', attachment);
            }

            await jobAPI.createWithAttachment(formData);
            toast.success('Job posted! Awaiting admin approval.');
            navigate('/recruiter/my-jobs');
        } catch (err) { toast.error(err.response?.data?.error || 'Error posting job'); }
        finally { setLoading(false); }
    };

    const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

    const field = (name, label, props = {}) => (
        <div className="form-group">
            <label htmlFor={`j-${name}`}>{label}</label>
            <input id={`j-${name}`} name={name} value={form[name]} onChange={handleChange} {...props} />
        </div>
    );
    const area = (name, label, props = {}) => (
        <div className="form-group">
            <label htmlFor={`j-${name}`}>{label}</label>
            <textarea id={`j-${name}`} name={name} value={form[name]} onChange={handleChange} rows="3" {...props} />
        </div>
    );

    return (
        <Layout title="Post a job">
            <div className="fade-in narrow">
                <p className="muted mb-3">The placement office reviews the job before students can see it.</p>
                <form onSubmit={handleSubmit}>
                    <div className="form-row">
                        {field('title', 'Job title', { required: true })}
                        {field('company', 'Company', { required: true })}
                    </div>
                    {area('description', 'Description', { required: true, rows: 5 })}
                    <div className="form-row">
                        {field('location', 'Location', { required: true })}
                        <div className="form-group">
                            <label htmlFor="j-type">Type</label>
                            <select id="j-type" name="type" value={form.type} onChange={handleChange}>
                                <option>Full-time</option><option>Part-time</option><option>Internship</option><option>Contract</option>
                            </select>
                        </div>
                    </div>
                    <div className="form-row form-row-3">
                        {field('salary', 'Salary in ₹ (optional)', { placeholder: '12-18 LPA' })}
                        {field('openings', 'Openings', { type: 'number', min: '1' })}
                        {field('deadline', 'Apply by', { type: 'date', required: true })}
                    </div>

                    <section className="form-section">
                        <h2>Who can apply</h2>
                        <div className="form-row">
                            {field('minCGPA', 'Minimum CGPA', { type: 'number', step: '0.1', min: '0', max: '10' })}
                            {field('batch', 'Batch', { placeholder: '2027' })}
                        </div>
                        {field('branches', 'Branches, separated by commas', { placeholder: 'Computer Science, Information Technology' })}
                        {field('skills', 'Skills, separated by commas', { placeholder: 'JavaScript, React' })}
                    </section>

                    <section className="form-section">
                        <h2>More about the role (optional)</h2>
                        {area('requirements', 'Requirements, one per line')}
                        {area('responsibilities', 'Responsibilities, one per line')}
                        {area('perks', 'Perks, one per line')}
                        <div className="form-group">
                            <label htmlFor="j-attachment">Attachment (PDF or DOCX)</label>
                            <input id="j-attachment" type="file" accept=".pdf,.docx" onChange={handleAttachmentChange} />
                            {attachmentName && <p className="form-hint">{attachmentName} will be sent with the job.</p>}
                        </div>
                    </section>

                    <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>{loading ? 'Posting...' : 'Post job'}</button>
                </form>
            </div>
        </Layout>
    );
};

export default PostJob;
