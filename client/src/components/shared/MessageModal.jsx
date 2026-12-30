import { useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../services/api';
import Modal from './Modal';

/** Sends a message from the placement office to one student or recruiter. */
const MessageModal = ({ user, onClose }) => {
    const [subject, setSubject] = useState('');
    const [body, setBody] = useState('');
    const [sending, setSending] = useState(false);

    const handleSend = async (e) => {
        e.preventDefault();
        if (!subject.trim() || !body.trim()) {
            toast.error('Please fill in both subject and message');
            return;
        }
        setSending(true);
        try {
            await adminAPI.sendMessage(user._id, subject, body);
            toast.success('Message sent');
            onClose();
        } catch (error) {
            console.error(error);
            toast.error('Error sending message');
            setSending(false);
        }
    };

    return (
        <Modal title={`Message ${user.name}`} onClose={onClose} locked={sending}>
            <form onSubmit={handleSend}>
                <div className="form-group">
                    <label htmlFor="message-subject">Subject</label>
                    <input id="message-subject" value={subject} onChange={(e) => setSubject(e.target.value)} />
                </div>
                <div className="form-group">
                    <label htmlFor="message-body">Message</label>
                    <textarea id="message-body" rows="6" value={body} onChange={(e) => setBody(e.target.value)} />
                </div>
                <div className="modal-actions">
                    <button type="button" className="btn" onClick={onClose} disabled={sending}>Cancel</button>
                    <button type="submit" className="btn btn-primary" disabled={sending}>{sending ? 'Sending...' : 'Send message'}</button>
                </div>
            </form>
        </Modal>
    );
};

export default MessageModal;
