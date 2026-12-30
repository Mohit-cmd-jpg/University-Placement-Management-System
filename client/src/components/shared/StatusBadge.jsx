const TONES = {
    applied: 'badge-secondary',
    shortlisted: 'badge-success',
    interview: 'badge-primary',
    selected: 'badge-success',
    rejected: 'badge-danger',
    pending: 'badge-warning',
    approved: 'badge-success',
    verified: 'badge-success',
    placed: 'badge-success',
    unplaced: 'badge-secondary',
    upcoming: 'badge-primary',
    ongoing: 'badge-warning',
    completed: 'badge-secondary',
    Strong: 'badge-success',
    Moderate: 'badge-warning',
    Weak: 'badge-danger',
};

/** The one place that decides which colour a status gets. */
const StatusBadge = ({ status = 'pending', children }) => {
    const label = String(status);
    return (
        <span className={`badge ${TONES[status] || 'badge-secondary'}`}>
            {children || label.charAt(0).toUpperCase() + label.slice(1)}
        </span>
    );
};

export default StatusBadge;
