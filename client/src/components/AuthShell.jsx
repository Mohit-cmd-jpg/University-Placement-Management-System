import { Link } from 'react-router-dom';
import Logo from './Logo';
import '../styles/public.css';

/** Frame shared by sign in, register and password reset. */
const AuthShell = ({ title, subtitle, children, footer }) => (
    <div className="auth-page">
        <header className="auth-top">
            <Link to="/" className="brand"><Logo /></Link>
        </header>
        <main className="auth-main">
            <div className="auth-card fade-in">
                <h1>{title}</h1>
                {subtitle && <p className="subtitle">{subtitle}</p>}
                {children}
            </div>
            {footer && <p className="auth-footer">{footer}</p>}
        </main>
    </div>
);

export default AuthShell;
