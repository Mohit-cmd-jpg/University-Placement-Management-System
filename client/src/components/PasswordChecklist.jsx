import { FiCheck } from 'react-icons/fi';

const STEPS = { Strong: 4, Good: 3, Fair: 2 };

/** Strength meter and the list of password rules, ticked off as they are met. */
const PasswordChecklist = ({ strength, requirements = [] }) => {
    const filled = STEPS[strength] || 1;
    return (
        <div className="password-check" aria-live="polite">
            <div className={`password-meter level-${filled}`} aria-hidden="true">
                {[1, 2, 3, 4].map((n) => <span key={n} className={n <= filled ? 'on' : ''} />)}
            </div>
            <p>Strength: {strength}</p>
            <ul>
                {requirements.map((req) => (
                    <li key={req.rule} className={req.satisfied ? 'met' : ''}>
                        <span aria-hidden="true">{req.satisfied && <FiCheck />}</span>
                        {req.rule}
                        <span className="sr-only">{req.satisfied ? ' (met)' : ' (not met)'}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export default PasswordChecklist;
