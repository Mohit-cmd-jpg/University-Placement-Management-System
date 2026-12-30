import { useState, useEffect } from 'react';
import Layout from '../../components/Layout';
import PhotoField from '../../components/shared/PhotoField';
import { useAuth } from '../../context/AuthContext';
import { recruiterAPI } from '../../services/api';
import toast from 'react-hot-toast';
import { getProfileCompletion } from '../../services/profileCompletion';

const RecruiterProfile = () => {
    const { user, updateUser } = useAuth();
    const [form, setForm] = useState({ name: '', company: '', designation: '', phoneCountryCode: '+91', phone: '', companyWebsite: '', companyDescription: '', industry: '' });
    const [loading, setLoading] = useState(false);
    const [photoFile, setPhotoFile] = useState(null);
    const [photoPreview, setPhotoPreview] = useState(null);

    useEffect(() => {
        if (user) {
            const rp = user.recruiterProfile || {};
            setForm({ name: user.name || '', company: rp.company || '', designation: rp.designation || '', phoneCountryCode: rp.phoneCountryCode || '+91', phone: rp.phone || '', companyWebsite: rp.companyWebsite || '', companyDescription: rp.companyDescription || '', industry: rp.industry || '' });
            // Set photo preview if profile photo exists
            if (rp.profileImage) {
                setPhotoPreview(`data:${rp.profileImageContentType};base64,${rp.profileImage}`);
            }
        }
    }, [user]);

    const handleChange = (e) => {
        const { name, value } = e.target;
        if (name === 'phone') {
            return setForm((prev) => ({ ...prev, phone: value.replace(/\D/g, '').slice(0, 10) }));
        }
        if (name === 'phoneCountryCode') {
            return setForm((prev) => ({ ...prev, phoneCountryCode: value.replace(/[^\d+]/g, '') }));
        }
        setForm((prev) => ({ ...prev, [name]: value }));
    };

    const handlePhotoSelect = (file, preview) => {
        setPhotoFile(file);
        setPhotoPreview(preview);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!/^\+\d{1,4}$/.test(String(form.phoneCountryCode || '').trim())) {
            return toast.error('Enter a valid country code (example: +91).');
        }
        if (!/^\d{10}$/.test(String(form.phone || ''))) {
            return toast.error('Mobile number must be exactly 10 digits.');
        }
        const profilePreview = {
            ...user,
            name: form.name,
            recruiterProfile: {
                ...(user?.recruiterProfile || {}),
                ...form,
            }
        };
        const completion = getProfileCompletion(profilePreview);
        if (!completion.isComplete) {
            return toast.error(`Complete all required fields. Missing: ${completion.missingFields.join(', ')}`);
        }

        setLoading(true);
        try {
            if (photoFile) {
                const photoFormData = new FormData();
                photoFormData.append('photo', photoFile);
                await recruiterAPI.uploadProfilePhoto(photoFormData);
            }

            const res = await recruiterAPI.updateProfile(form);
            updateUser(res.data);

            if (photoFile) {
                const profileRes = await recruiterAPI.getProfile();
                updateUser(profileRes.data);
                setPhotoFile(null);
            }

            toast.success('Profile updated!');
        } catch { toast.error('Error updating profile'); }
        finally { setLoading(false); }
    };

    const field = (name, label, props = {}) => (
        <div className="form-group">
            <label htmlFor={`r-${name}`}>{label}</label>
            <input id={`r-${name}`} name={name} value={form[name]} onChange={handleChange} required {...props} />
        </div>
    );

    return (
        <Layout title="Profile">
            <div className="fade-in narrow">
                <form onSubmit={handleSubmit}>
                    <PhotoField preview={photoPreview} file={photoFile} onSelect={handlePhotoSelect} />
                    <div className="form-row">
                        {field('name', 'Your name', { autoComplete: 'name' })}
                        {field('designation', 'Designation')}
                    </div>
                    <div className="form-group">
                        <label htmlFor="r-phone">Mobile number</label>
                        <div className="phone-row">
                            <input name="phoneCountryCode" aria-label="Country code" value={form.phoneCountryCode} onChange={handleChange} placeholder="+91" required />
                            <input id="r-phone" name="phone" value={form.phone} onChange={handleChange} inputMode="numeric" maxLength={10} placeholder="10 digits" required />
                        </div>
                    </div>
                    <section className="form-section">
                        <h2>Company</h2>
                        <div className="form-row">
                            {field('company', 'Company name', { autoComplete: 'organization' })}
                            {field('industry', 'Industry')}
                        </div>
                        {field('companyWebsite', 'Website')}
                        <div className="form-group">
                            <label htmlFor="r-about">What the company does</label>
                            <textarea id="r-about" name="companyDescription" value={form.companyDescription} onChange={handleChange} rows="4" required />
                        </div>
                    </section>
                    <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>{loading ? 'Saving...' : 'Save profile'}</button>
                </form>
            </div>
        </Layout>
    );
};

export default RecruiterProfile;
