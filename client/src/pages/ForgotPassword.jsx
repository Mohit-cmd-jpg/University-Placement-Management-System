import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authAPI } from '../services/api';
import toast from 'react-hot-toast';
import AuthShell from '../components/AuthShell';
import PasswordInput from '../components/PasswordInput';
import PasswordChecklist from '../components/PasswordChecklist';
import { getPasswordValidationFeedback, getPasswordStrengthLevel } from '../utils/passwordValidator';

const ForgotPassword = () => {
    const [step, setStep] = useState(1); // 1: Email, 2: OTP, 3: New Password, 4: Success
    const [email, setEmail] = useState('');
    const [otp, setOtp] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [passwordFeedback, setPasswordFeedback] = useState(null);
    const navigate = useNavigate();

    const isPasswordValid = passwordFeedback?.isValid || false;
    const passwordStrength = getPasswordStrengthLevel(newPassword);

    // Step 1: Request OTP
    const handleRequestOtp = async (e) => {
        e.preventDefault();
        if (!email) {
            toast.error('Please enter your email');
            return;
        }

        setLoading(true);
        try {
            await authAPI.forgotPasswordOtp({ email });
            toast.success('OTP sent to your email!');
            setStep(2);
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to send OTP');
        } finally {
            setLoading(false);
        }
    };

    // Step 2: Verify OTP and set new password (combined)
    const handleResetPassword = async (e) => {
        e.preventDefault();

        if (!otp || otp.length !== 6) {
            toast.error('Please enter a valid 6-digit OTP');
            return;
        }

        if (!newPassword) {
            toast.error('Please enter a new password');
            return;
        }

        if (!isPasswordValid) {
            const errors = passwordFeedback?.requirements
                .filter(r => !r.satisfied)
                .map(r => r.rule)
                .join(', ');
            return toast.error(`Password requirements not met: ${errors}`);
        }

        if (newPassword !== confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }

        setLoading(true);
        try {
            await authAPI.resetPassword({
                email,
                otp,
                newPassword
            });
            toast.success('Password reset successfully!');
            setStep(4);
            // Redirect to login after 2 seconds
            setTimeout(() => {
                navigate('/login');
            }, 2000);
        } catch (err) {
            const errorMessage = err.response?.data?.error || 'Password reset failed';
            toast.error(errorMessage);
        } finally {
            setLoading(false);
        }
    };

    const handleGoBack = () => {
        if (step === 1) {
            navigate('/login');
        } else if (step === 2) {
            setStep(1);
            setOtp('');
        } else {
            setStep(1);
            setEmail('');
            setOtp('');
            setNewPassword('');
            setConfirmPassword('');
        }
    };

    const passwordsMatch = newPassword === confirmPassword;

    if (step === 4) {
        return (
            <AuthShell title="Password updated" subtitle="Sign in with your new password. We are taking you there now.">
                <svg className="auth-done" viewBox="0 0 64 64" aria-hidden="true">
                    <circle cx="32" cy="32" r="30" />
                    <path d="m20 33 8.5 8.5L45 24" />
                </svg>
            </AuthShell>
        );
    }

    return (
        <AuthShell
            title={step === 1 ? 'Forgot your password?' : 'Set a new password'}
            subtitle={step === 1 ? 'Enter your email and we will send you a code.' : `Enter the 6-digit code we sent to ${email}.`}
            footer={<>Remember your password? <Link to="/login">Sign in</Link></>}
        >
            {step === 1 && (
                <form onSubmit={handleRequestOtp} className="auth-form">
                    <div className="form-group">
                        <label htmlFor="reset-email">Email address</label>
                        <input id="reset-email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@college.edu" required />
                    </div>
                    <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
                        {loading ? 'Sending code...' : 'Send code'}
                    </button>
                    <button type="button" className="btn btn-text" onClick={handleGoBack}>Back</button>
                </form>
            )}

            {step === 2 && (
                <form onSubmit={handleResetPassword} className="auth-form">
                    <div className="form-group">
                        <label htmlFor="reset-otp">Verification code</label>
                        <input
                            id="reset-otp"
                            className="otp-input"
                            type="text"
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            placeholder="000000"
                            maxLength="6"
                            required
                        />
                    </div>
                    <div className="form-group">
                        <label htmlFor="reset-password">New password</label>
                        <PasswordInput
                            id="reset-password"
                            autoComplete="new-password"
                            value={newPassword}
                            onChange={(e) => {
                                setNewPassword(e.target.value);
                                setPasswordFeedback(getPasswordValidationFeedback(e.target.value));
                            }}
                            required
                        />
                        {newPassword && <PasswordChecklist strength={passwordStrength} requirements={passwordFeedback?.requirements} />}
                    </div>
                    <div className="form-group">
                        <label htmlFor="reset-confirm">Confirm password</label>
                        <PasswordInput id="reset-confirm" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                        {confirmPassword && (
                            <p className={`form-hint ${passwordsMatch ? 'field-ok' : 'field-error'}`}>{passwordsMatch ? 'Passwords match' : 'Passwords do not match'}</p>
                        )}
                    </div>
                    <button type="submit" className="btn btn-primary btn-lg" disabled={loading || !isPasswordValid || !passwordsMatch}>
                        {loading ? 'Saving...' : 'Reset password'}
                    </button>
                    <button type="button" className="btn btn-text" onClick={handleGoBack} disabled={loading}>Use a different email</button>
                </form>
            )}
        </AuthShell>
    );
};

export default ForgotPassword;
