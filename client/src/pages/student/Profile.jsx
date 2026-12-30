import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import CountUp from '../../components/motion/CountUp';
import PhotoField from '../../components/shared/PhotoField';
import { useAuth } from '../../context/AuthContext';
import { studentAPI, FILE_BASE_URL } from '../../services/api';
import toast from 'react-hot-toast';
import { getProfileCompletion } from '../../services/profileCompletion';

const StudentProfile = () => {
    const { user, updateUser } = useAuth();
    const [form, setForm] = useState({
        name: '', rollNumber: '', department: '', batch: '', cgpa: '', phoneCountryCode: '+91', phone: '', gender: '',
        skills: '', tenthPercentage: '', twelfthPercentage: '', linkedIn: '', github: '', portfolio: '', address: '',
        experience: [], projects: [], certificates: ''
    });
    const [loading, setLoading] = useState(false);
    const [resumeFile, setResumeFile] = useState(null);
    const [photoFile, setPhotoFile] = useState(null);
    const [photoPreview, setPhotoPreview] = useState(null);

    useEffect(() => {
        if (user) {
            const sp = user.studentProfile || {};
            setForm({
                name: user.name || '', rollNumber: sp.rollNumber || '', department: sp.department || '',
                batch: sp.batch || '', cgpa: sp.cgpa || '', phoneCountryCode: sp.phoneCountryCode || '+91', phone: sp.phone || '', gender: sp.gender || '',
                skills: (sp.skills || []).join(', '), tenthPercentage: sp.tenthPercentage || '',
                twelfthPercentage: sp.twelfthPercentage || '', linkedIn: sp.linkedIn || '',
                github: sp.github || '', portfolio: sp.portfolio || '', address: sp.address || '',
                experience: sp.experience || [],
                projects: sp.projects || [],
                certificates: (sp.certificates || []).join(', ')
            });
            // Set photo preview if profile photo exists
            if (sp.profileImage) {
                setPhotoPreview(`data:${sp.profileImageContentType};base64,${sp.profileImage}`);
            }
        }
    }, [user]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name === 'phone') {
            const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
            return setForm({ ...form, phone: digitsOnly });
        }
        if (name === 'phoneCountryCode') {
            const normalized = value.replace(/[^\d+]/g, '');
            return setForm({ ...form, phoneCountryCode: normalized });
        }
        setForm({ ...form, [name]: value });
    };

    const handleAddExperience = () => {
        setForm({
            ...form,
            experience: [...form.experience, { title: '', company: '', duration: '', description: '' }]
        });
    };

    const handleRemoveExperience = (index) => {
        const newExp = [...form.experience];
        newExp.splice(index, 1);
        setForm({ ...form, experience: newExp });
    };

    const handleExperienceChange = (index, field, value) => {
        const newExp = [...form.experience];
        newExp[index][field] = value;
        setForm({ ...form, experience: newExp });
    };

    const handleAddProject = () => {
        setForm({
            ...form,
            projects: [...form.projects, { title: '', description: '', link: '' }]
        });
    };

    const handleRemoveProject = (index) => {
        const newProj = [...form.projects];
        newProj.splice(index, 1);
        setForm({ ...form, projects: newProj });
    };

    const handleProjectChange = (index, field, value) => {
        const newProj = [...form.projects];
        newProj[index][field] = value;
        setForm({ ...form, projects: newProj });
    };

    const handlePhotoSelect = (file, preview) => {
        setPhotoFile(file);
        setPhotoPreview(preview);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (resumeFile && resumeFile.type !== 'application/pdf') {
            return toast.error('Only PDF resumes are supported');
        }
        if (!/^\+\d{1,4}$/.test(String(form.phoneCountryCode || '').trim())) {
            return toast.error('Enter a valid country code (example: +91).');
        }
        if (!/^\d{10}$/.test(String(form.phone || ''))) {
            return toast.error('Mobile number must be exactly 10 digits.');
        }

        const profilePreview = {
            ...user,
            name: form.name,
            studentProfile: {
                ...(user?.studentProfile || {}),
                ...form,
                skills: form.skills.split(',').map((s) => s.trim()).filter(Boolean)
            }
        };
        const completion = getProfileCompletion(profilePreview);
        if (!completion.isComplete && !(resumeFile && resumeFile.type === 'application/pdf' && completion.missingFields.length === 1 && completion.missingFields[0] === 'Resume')) {
            return toast.error(`Complete all required fields. Missing: ${completion.missingFields.join(', ')}`);
        }

        setLoading(true);
        try {
            if (resumeFile) {
                const formData = new FormData();
                formData.append('resume', resumeFile);
                await studentAPI.uploadResume(formData);
            }

            if (photoFile) {
                const photoFormData = new FormData();
                photoFormData.append('photo', photoFile);
                await studentAPI.uploadProfilePhoto(photoFormData);
            }

            const data = { 
                ...form, 
                skills: form.skills.split(',').map(s => s.trim()).filter(Boolean),
                certificates: form.certificates.split(',').map(s => s.trim()).filter(Boolean),
                cgpa: parseFloat(form.cgpa) || 0, 
                tenthPercentage: parseFloat(form.tenthPercentage) || 0, 
                twelfthPercentage: parseFloat(form.twelfthPercentage) || 0 
            };
            const res = await studentAPI.updateProfile(data);
            updateUser(res.data);

            if (resumeFile) {
                const profileRes = await studentAPI.getProfile();
                updateUser(profileRes.data);
                setResumeFile(null);
            }

            if (photoFile) {
                const profileRes = await studentAPI.getProfile();
                updateUser(profileRes.data);
                setPhotoFile(null);
            }

            toast.success('Profile saved!');
        } catch (err) {
            toast.error(err.response?.data?.error || 'Error saving profile');
        } finally {
            setLoading(false);
        }
    };

    const handleLinkedInUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.type !== 'application/pdf') {
            return toast.error('Please upload a PDF file');
        }

        setLoading(true);
        const toastId = toast.loading('AI is analyzing your LinkedIn profile...');
        try {
            const formData = new FormData();
            formData.append('linkedinPdf', file);
            const res = await studentAPI.parseLinkedIn(formData);
            const data = res.data;

            // Pre-fill the form
            setForm(prev => ({
                ...prev,
                name: data.name || prev.name,
                skills: Array.isArray(data.skills) ? data.skills.join(', ') : (data.skills || prev.skills),
                linkedIn: data.linkedIn || prev.linkedIn,
                github: data.github || prev.github,
                portfolio: data.portfolio || prev.portfolio,
                address: data.address || prev.address,
                experience: data.experience || prev.experience,
                projects: data.projects || prev.projects,
                certificates: Array.isArray(data.certificates) ? data.certificates.join(', ') : (data.certificates || prev.certificates)
            }));

            toast.success('Profile details imported! Please review and fill in missing fields.', { id: toastId });
        } catch (err) {
            toast.error(err.response?.data?.error || 'Error parsing LinkedIn PDF', { id: toastId });
        } finally {
            setLoading(false);
            // Reset input
            e.target.value = '';
        }
    };

    const profile = user?.studentProfile || {};
    const analysis = profile.aiResumeAnalysis;
    const field = (name, label, props = {}) => (
        <div className="form-group">
            <label htmlFor={`p-${name}`}>{label}</label>
            <input id={`p-${name}`} name={name} value={form[name]} onChange={handleChange} {...props} />
        </div>
    );

    return (
        <Layout title="My profile">
            <div className="fade-in narrow">
                <div className="notice notice-info">
                    <div>
                        <h3>Fill this in from LinkedIn</h3>
                        <p>Save your LinkedIn profile as a PDF and upload it. Check the details before you save.</p>
                    </div>
                    <button type="button" className="btn btn-sm" onClick={() => document.getElementById('linkedin-upload').click()} disabled={loading}>
                        {loading ? 'Please wait...' : 'Upload LinkedIn PDF'}
                    </button>
                    <input id="linkedin-upload" type="file" accept=".pdf" hidden onChange={handleLinkedInUpload} />
                </div>

                <form onSubmit={handleSubmit}>
                    <PhotoField preview={photoPreview} file={photoFile} onSelect={handlePhotoSelect} />

                    <div className="form-row">
                        {field('name', 'Full name', { required: true, autoComplete: 'name' })}
                        {field('rollNumber', 'Roll number', { required: true })}
                    </div>
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="p-gender">Gender</label>
                            <select id="p-gender" name="gender" value={form.gender} onChange={handleChange} required>
                                <option value="">Select</option><option>Male</option><option>Female</option><option>Other</option>
                            </select>
                        </div>
                        <div className="form-group">
                            <label htmlFor="p-phone">Mobile number</label>
                            <div className="phone-row">
                                <input name="phoneCountryCode" aria-label="Country code" value={form.phoneCountryCode} onChange={handleChange} placeholder="+91" required />
                                <input id="p-phone" name="phone" value={form.phone} onChange={handleChange} inputMode="numeric" maxLength={10} placeholder="10 digits" required />
                            </div>
                        </div>
                    </div>
                    <div className="form-group">
                        <label htmlFor="p-address">Address (optional)</label>
                        <textarea id="p-address" name="address" value={form.address} onChange={handleChange} rows="2" />
                    </div>

                    <section className="form-section">
                        <h2>Studies</h2>
                        <div className="form-row">
                            <div className="form-group">
                                <label htmlFor="p-department">Department</label>
                                <select id="p-department" name="department" value={form.department} onChange={handleChange} required>
                                    <option value="">Select</option>
                                    <option>Computer Science</option><option>Information Technology</option>
                                    <option>Electronics</option><option>Electrical</option><option>Mechanical</option>
                                    <option>Civil</option><option>Mathematics</option>
                                </select>
                            </div>
                            {field('batch', 'Batch', { required: true, placeholder: '2027' })}
                        </div>
                        <div className="form-row form-row-3">
                            {field('cgpa', 'CGPA', { type: 'number', step: '0.01', min: '0', max: '10', required: true })}
                            {field('tenthPercentage', '10th %', { type: 'number', step: 'any', min: '0', max: '100', required: true })}
                            {field('twelfthPercentage', '12th %', { type: 'number', step: 'any', min: '0', max: '100', required: true })}
                        </div>
                    </section>

                    <section className="form-section">
                        <h2>Skills and links</h2>
                        {field('skills', 'Skills, separated by commas', { required: true, placeholder: 'JavaScript, React, Node.js' })}
                        <div className="form-row">
                            {field('linkedIn', 'LinkedIn', { required: true })}
                            {field('github', 'GitHub', { required: true })}
                        </div>
                        {field('portfolio', 'Portfolio (optional)')}
                    </section>

                    <section className="form-section">
                        <div className="section-head">
                            <h2>Work experience</h2>
                            <button type="button" className="btn-text" onClick={handleAddExperience}>Add experience</button>
                        </div>
                        {form.experience.length === 0 && <p className="muted mb-2">Nothing added yet. Internships count.</p>}
                        {form.experience.map((exp, index) => (
                            <div key={index} className="entry">
                                <button type="button" className="btn-text" onClick={() => handleRemoveExperience(index)}>Remove</button>
                                <div className="form-row">
                                    <div className="form-group"><label htmlFor={`exp-t-${index}`}>Job title</label><input id={`exp-t-${index}`} value={exp.title} onChange={(e) => handleExperienceChange(index, 'title', e.target.value)} placeholder="Software intern" /></div>
                                    <div className="form-group"><label htmlFor={`exp-c-${index}`}>Company</label><input id={`exp-c-${index}`} value={exp.company} onChange={(e) => handleExperienceChange(index, 'company', e.target.value)} /></div>
                                </div>
                                <div className="form-group"><label htmlFor={`exp-d-${index}`}>Duration</label><input id={`exp-d-${index}`} value={exp.duration} onChange={(e) => handleExperienceChange(index, 'duration', e.target.value)} placeholder="Jan 2026 to June 2026" /></div>
                                <div className="form-group"><label htmlFor={`exp-x-${index}`}>What you did</label><textarea id={`exp-x-${index}`} value={exp.description} onChange={(e) => handleExperienceChange(index, 'description', e.target.value)} rows="2" /></div>
                            </div>
                        ))}
                    </section>

                    <section className="form-section">
                        <div className="section-head">
                            <h2>Projects</h2>
                            <button type="button" className="btn-text" onClick={handleAddProject}>Add project</button>
                        </div>
                        {form.projects.length === 0 && <p className="muted mb-2">Nothing added yet.</p>}
                        {form.projects.map((proj, index) => (
                            <div key={index} className="entry">
                                <button type="button" className="btn-text" onClick={() => handleRemoveProject(index)}>Remove</button>
                                <div className="form-row">
                                    <div className="form-group"><label htmlFor={`pr-t-${index}`}>Title</label><input id={`pr-t-${index}`} value={proj.title} onChange={(e) => handleProjectChange(index, 'title', e.target.value)} /></div>
                                    <div className="form-group"><label htmlFor={`pr-l-${index}`}>Link (optional)</label><input id={`pr-l-${index}`} value={proj.link} onChange={(e) => handleProjectChange(index, 'link', e.target.value)} placeholder="https://github.com/" /></div>
                                </div>
                                <div className="form-group"><label htmlFor={`pr-x-${index}`}>Description</label><textarea id={`pr-x-${index}`} value={proj.description} onChange={(e) => handleProjectChange(index, 'description', e.target.value)} rows="2" /></div>
                            </div>
                        ))}
                        <div className="form-group mt-2">
                            <label htmlFor="p-certificates">Certificates, separated by commas</label>
                            <textarea id="p-certificates" name="certificates" value={form.certificates} onChange={handleChange} rows="2" />
                        </div>
                    </section>

                    <section className="form-section">
                        <h2>Resume</h2>
                        <div className="form-group">
                            <label htmlFor="p-resume">{profile.resumeUrl ? 'Replace your resume (PDF)' : 'Upload your resume (PDF)'}</label>
                            <input id="p-resume" type="file" accept=".pdf" onChange={(e) => setResumeFile(e.target.files[0])} required={!profile.resumeUrl} />
                            <p className="form-hint">
                                {resumeFile ? `${resumeFile.name} will be uploaded and scored when you save.` : profile.resumeUrl && (
                                    <a href={`${FILE_BASE_URL}${profile.resumeUrl}`} target="_blank" rel="noreferrer">Open the current resume</a>
                                )}
                            </p>
                        </div>
                        {analysis?.resumeScore > 0 && (
                            <div className="ats mb-3">
                                <div>
                                    <div className="big-score"><CountUp value={analysis.resumeScore} /><small> of 100</small></div>
                                    <p className="muted mt-1">Current resume score</p>
                                </div>
                                {[['Strengths', analysis.strengths], ['Gaps', analysis.weaknesses], ['What to change', analysis.suggestions || analysis.improvements]].map(([title, items]) => items?.length > 0 && (
                                    <section key={title}>
                                        <h4>{title}</h4>
                                        <ul>{items.map((item, i) => <li key={i}>{item}</li>)}</ul>
                                    </section>
                                ))}
                                {analysis.missingSkills?.length > 0 && (
                                    <section>
                                        <h4>Missing skills</h4>
                                        <div className="tags">{analysis.missingSkills.map((k, i) => <span key={i} className="badge badge-warning">{k}</span>)}</div>
                                    </section>
                                )}
                            </div>
                        )}
                    </section>

                    <div className="save-bar">
                        <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>{loading ? 'Saving...' : 'Save profile'}</button>
                    </div>
                </form>
            </div>
        </Layout>
    );
};

export default StudentProfile;
