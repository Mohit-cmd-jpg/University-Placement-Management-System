import { Link } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

/** Shown on a dashboard until the required profile fields are filled. */
const ProfileNotice = ({ completion, to, onDismiss }) => (
    <section className="next-step">
        <div>
            <h2>Complete your profile</h2>
            <p>{completion.percentage}% done. Still missing: {completion.missingFields.join(', ')}.</p>
            <div className="next-step-bar" aria-hidden="true">
                <motion.span initial={{ width: 0 }} animate={{ width: `${completion.percentage}%` }} transition={{ duration: 0.9, delay: 0.2, ease: [0.22, 1, 0.36, 1] }} />
            </div>
        </div>
        <div className="next-step-actions">
            <button type="button" className="btn-plain" onClick={onDismiss}>Later</button>
            <Link to={to} className="btn">Complete profile</Link>
        </div>
    </section>
);

export default ProfileNotice;
