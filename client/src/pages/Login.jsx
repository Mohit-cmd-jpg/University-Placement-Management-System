import { Link } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import SignInForm from '../components/SignInForm';

const Login = () => (
    <AuthShell
        title="Sign in"
        subtitle="Use your college or company email."
        footer={<>Back to the <Link to="/">home page</Link></>}
    >
        <SignInForm />
    </AuthShell>
);

export default Login;
