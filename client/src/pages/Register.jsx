import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';
import AuthShell from '../components/AuthShell';
import PasswordInput from '../components/PasswordInput';
import PasswordChecklist from '../components/PasswordChecklist';
import { getPasswordValidationFeedback, getPasswordStrengthLevel } from '../utils/passwordValidator';

const Register = () => {
    const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'student' });
    const [otp, setOtp] = useState('');
    const [step, setStep] = useState(1); // 1: Details, 2: OTP Verification
    const [loading, setLoading] = useState(false);
    const [passwordFeedback, setPasswordFeedback] = useState(null);
    const navigate = useNavigate();

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm({ ...form, [name]: value });
        
        // Update password feedback when password changes
        if (name === 'password') {
            setPasswordFeedback(getPasswordValidationFeedback(value));
        }
    };

    const isPasswordValid = passwordFeedback?.isValid || false;
    const passwordStrength = getPasswordStrengthLevel(form.password);

    const handleSendOTP = async (e) => {
        e.preventDefault();
        
        if (!form.name.trim()) return toast.error('Name is required');
        if (!form.email.trim()) return toast.error('Email is required');
        if (form.password !== form.confirmPassword) return toast.error('Passwords do not match');
        
        // Check password strength
        if (!isPasswordValid) {
            const errors = passwordFeedback?.requirements
                .filter(r => !r.satisfied)
                .map(r => r.rule)
                .join(', ');
            return toast.error(`Password requirements not met: ${errors}`);
        }

        setLoading(true);
        try {
            const res = await authAPI.registerOtp({
                name: form.name,
                email: form.email,
                password: form.password,
                role: form.role
            });

            if (res.data?.emailSent === true) {
                toast.success('OTP sent to your email!');
            } else {
                toast.error('Failed to send OTP. Please try again.');
                return;
            }

            setStep(2);
        } catch (err) {
            const errorMessage = err.response?.data?.error || 'Failed to send OTP. Please try again.';
            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleVerifyOTP = async (e) => {
        e.preventDefault();
        if (otp.length !== 6) return toast.error('Please enter a valid 6-digit OTP');

        setLoading(true);
        try {
            const res = await authAPI.registerVerify({
                name: form.name,
                email: form.email,
                password: form.password,
                role: form.role,
                otp: otp
            });

            if (!res.data.token) {
                const adminEmail = res.data.adminEmail || import.meta.env.VITE_EMAIL_USER || import.meta.env.VITE_ADMIN_EMAIL || 'admin@university.edu';
                toast.success(
                    `Your recruiter account request is under review. Please email your documents to ${adminEmail}: Aadhaar/ID proof, resume, company details, contact details, and the job roles you plan to offer.`,
                    { duration: 12000 }
                );
                navigate('/login');
                return;
            }

            // Log user in directly using the response from verify
            localStorage.setItem('token', res.data.token);
            localStorage.setItem('user', JSON.stringify(res.data.user));

            toast.success('Account verified and created!');
            window.location.href = res.data.user.role === 'recruiter' ? '/recruiter/dashboard' : '/student/dashboard';
        } catch (err) {
            const errorMessage = err.response?.data?.error || 'Verification failed. Invalid OTP?';
            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const passwordsMatch = form.password === form.confirmPassword;

    return (
        <AuthShell
            title={step === 1 ? 'Create your account' : 'Check your email'}
            subtitle={step === 1 ? 'Recruiter accounts are reviewed before they open.' : `Enter the 6-digit code we sent to ${form.email}.`}
            footer={<>Already have an account? <Link to="/login">Sign in</Link></>}
        >
            {step === 1 ? (
                <form onSubmit={handleSendOTP} className="auth-form">
                    <fieldset className="form-group">
                        <legend>I am a</legend>
                        <div className="choice-row role-choice">
                            <button type="button" className="choice" aria-pressed={form.role === 'student'} onClick={() => setForm({ ...form, role: 'student' })}>Student</button>
                            <button type="button" className="choice" aria-pressed={form.role === 'recruiter'} onClick={() => setForm({ ...form, role: 'recruiter' })}>Recruiter</button>
                        </div>
                    </fieldset>
                    <div className="form-group">
                        <label htmlFor="reg-name">Full name</label>
                        <input id="reg-name" name="name" autoComplete="name" value={form.name} onChange={handleChange} required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="reg-email">Email address</label>
                        <input id="reg-email" name="email" type="email" autoComplete="email" value={form.email} onChange={handleChange} placeholder="you@college.edu" required />
                    </div>
                    <div className="form-group">
                        <label htmlFor="reg-password">Password</label>
                        <PasswordInput id="reg-password" name="password" autoComplete="new-password" value={form.password} onChange={handleChange} required />
                        {form.password && <PasswordChecklist strength={passwordStrength} requirements={passwordFeedback?.requirements} />}
                    </div>
                    <div className="form-group">
                        <label htmlFor="reg-confirm">Confirm password</label>
                        <PasswordInput id="reg-confirm" name="confirmPassword" autoComplete="new-password" value={form.confirmPassword} onChange={handleChange} required />
                        {form.confirmPassword && (
                            <p className={`form-hint ${passwordsMatch ? 'field-ok' : 'field-error'}`}>{passwordsMatch ? 'Passwords match' : 'Passwords do not match'}</p>
                        )}
                    </div>
                    <button type="submit" className="btn btn-primary btn-lg" disabled={loading || !isPasswordValid || !passwordsMatch}>
                        {loading ? 'Sending code...' : 'Send verification code'}
                    </button>
                </form>
            ) : (
                <form onSubmit={handleVerifyOTP} className="auth-form">
                    <div className="form-group">
                        <label htmlFor="reg-otp">Verification code</label>
                        <input
                            id="reg-otp"
                            className="otp-input"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="000000"
                            required
                            autoFocus
                        />
                    </div>
                    <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                        {loading ? 'Verifying...' : 'Verify and create account'}
                    </button>
                    <button type="button" className="btn btn-text" onClick={() => setStep(1)} disabled={loading}>
                        Change my details
                    </button>
                </form>
            )}
        </AuthShell>
    );
};

export default Register;
