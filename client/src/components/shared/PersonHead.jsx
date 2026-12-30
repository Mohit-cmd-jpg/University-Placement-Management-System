import { FiUser } from 'react-icons/fi';

/** Photo, name, status and actions at the top of a student or recruiter record. */
const PersonHead = ({ name, line, profile, badges, children }) => (
    <div className="person">
        {profile.profileImage
            ? <img src={`data:${profile.profileImageContentType};base64,${profile.profileImage}`} alt="" />
            : <span className="photo-empty" aria-hidden="true"><FiUser /></span>}
        <div>
            <h2 className="page-title">{name}</h2>
            {line && <p className="muted">{line}</p>}
            <div className="tags mt-1">{badges}</div>
        </div>
        <div className="row-actions">{children}</div>
    </div>
);

export default PersonHead;
