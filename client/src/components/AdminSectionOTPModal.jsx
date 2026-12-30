import { useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../services/api';

/** Email code check in front of the admin list. */
const AdminSectionOTPModal = ({ isOpen, onVerified, adminEmail = 'mohitbindal106@gmail.com' }) => {
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);
    const [otpSent, setOtpSent] = useState(false);
    const [sending, setSending] = useState(false);
    const [attemptsRemaining, setAttemptsRemaining] = useState(5);

    const handleSendOTP = async () => {
        setSending(true);
        try {
            await adminAPI.sendAdminSectionOTP();
            setOtpSent(true);
            toast.success(`Code sent to ${adminEmail}`);
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message || 'Could not send the code';
            toast.error(errorMsg);
            console.error('Send OTP error:', error);
        } finally {
            setSending(false);
        }
    };

    const handleVerifyOTP = async () => {
        if (!otp.trim()) {
            toast.error('Enter the code from the email');
            return;
        }

        setLoading(true);
        try {
            await adminAPI.verifyAdminSectionOTP(otp);
            setOtp('');
            setOtpSent(false);
            onVerified();
        } catch (error) {
            const errorMsg = error.response?.data?.error || error.message || 'Could not check the code';
            if (error.response?.data?.attemptsRemaining !== undefined) {
                setAttemptsRemaining(error.response.data.attemptsRemaining);
            }
            toast.error(errorMsg);
            console.error('Verify OTP error:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (otpSent) handleVerifyOTP();
        else handleSendOTP();
    };

    if (!isOpen) return null;

    return (
        <form className="gate" onSubmit={handleSubmit}>
            <h2 className="page-title">Confirm it is you</h2>
            {!otpSent ? (
                <>
                    <p>Changing who is an admin needs a code sent to {adminEmail}.</p>
                    <button type="submit" className="btn btn-primary btn-lg" disabled={sending}>{sending ? 'Sending...' : 'Send code'}</button>
                </>
            ) : (
                <>
                    <p>Enter the 6 digits sent to {adminEmail}. The code works for 5 minutes.</p>
                    <div className="form-group">
                        <label htmlFor="admin-otp">Code</label>
                        <input
                            id="admin-otp"
                            className="otp-input"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            maxLength={6}
                            autoFocus
                        />
                        {attemptsRemaining < 5 && <p className="field-error" role="alert">Wrong code. {attemptsRemaining} {attemptsRemaining === 1 ? 'try' : 'tries'} left.</p>}
                    </div>
                    <div className="row-actions" style={{ justifyContent: 'flex-start' }}>
                        <button type="submit" className="btn btn-primary btn-lg" disabled={loading || !otp}>{loading ? 'Checking...' : 'Continue'}</button>
                        <button type="button" className="btn btn-text" onClick={() => { setOtpSent(false); setOtp(''); setAttemptsRemaining(5); }}>Send a new code</button>
                    </div>
                </>
            )}
            <p className="form-hint">Access lasts for 1 hour.</p>
        </form>
    );
};

export default AdminSectionOTPModal;
