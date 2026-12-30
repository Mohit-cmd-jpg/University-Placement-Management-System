import { useState } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';

const PasswordInput = (props) => {
    const [visible, setVisible] = useState(false);
    return (
        <div className="password-input">
            <input {...props} type={visible ? 'text' : 'password'} />
            <button type="button" onClick={() => setVisible((v) => !v)} aria-label={visible ? 'Hide password' : 'Show password'} aria-pressed={visible}>
                {visible ? <FiEyeOff /> : <FiEye />}
            </button>
        </div>
    );
};

export default PasswordInput;
