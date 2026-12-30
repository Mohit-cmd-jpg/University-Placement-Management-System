import { Link } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import Logo from '../components/Logo';
import SignInForm from '../components/SignInForm';
import { dashboardFor } from '../utils/dashboardFor';
import InterviewDemo from '../components/motion/InterviewDemo';
import '../styles/public.css';

const STAGES = ['Applied', 'Shortlisted', 'Interview', 'Offer'];

const ROLES = [
    {
        title: 'For students',
        text: 'Know where you stand before the company does.',
        points: ['Resume score with the skills you are missing', 'Mock tests and AI interviews with feedback', 'A study plan built around your target role', 'Every application and its stage in one list'],
    },
    {
        title: 'For recruiters',
        text: 'Go from a job post to a shortlist without spreadsheets.',
        points: ['Post jobs with eligibility rules', 'Applicants ranked against the job', 'Move candidates through each stage', 'Notify students as decisions are made'],
    },
    {
        title: 'For the placement office',
        text: 'Run the season and see the results as they come in.',
        points: ['Verify students and recruiters', 'Approve jobs and schedule drives', 'Send announcements to everyone', 'Reports on placements and applications'],
    },
];

const EASE = [0.22, 1, 0.36, 1];

const Landing = () => {
    const { user } = useAuth();

    return (
        <div className="public">
            <header className="public-top">
                <Link to="/" className="brand"><Logo /></Link>
                <nav aria-label="Main">
                    <a href="#interview">AI interview</a>
                    <a href="#roles">Who it is for</a>
                    {user
                        ? <Link to={dashboardFor(user.role)} className="btn public-cta">Open dashboard</Link>
                        : <Link to="/register" className="btn public-cta">Create account</Link>}
                </nav>
            </header>

            <main>
                <div className="hero">
                    <motion.section className="hero-copy" initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: EASE }}>
                        <h1>Placements, preparation and hiring on one campus platform</h1>
                        <p>An AI-powered University Placement Intelligence and Career Readiness Platform. Check your resume, practise interviews, apply to drives and follow every application.</p>
                        <div className="tracker" role="img" aria-label="Sample application: Backend Engineer at HireLoop Technologies has reached the interview stage">
                            <div className="tracker-head">
                                <strong>Backend Engineer, HireLoop Technologies</strong>
                                <span>Pune, 12–16 LPA</span>
                            </div>
                            <div className="tracker-stages">
                                {STAGES.map((stage, i) => (
                                    <div key={stage}>
                                        <div className="tracker-bar">
                                            {i < 3 && (
                                                <motion.span
                                                    className={i === 2 ? 'now' : ''}
                                                    initial={{ scaleX: 0 }}
                                                    animate={{ scaleX: 1 }}
                                                    transition={{ duration: 0.55, delay: 0.5 + i * 0.45, ease: EASE }}
                                                />
                                            )}
                                        </div>
                                        {stage}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.section>

                    <motion.section id="signin" className="hero-card" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.1, ease: EASE }}>
                        {user ? (
                            <>
                                <h2>Welcome back, {user.name?.split(' ')[0]}</h2>
                                <p>You are already signed in.</p>
                                <Link to={dashboardFor(user.role)} className="btn btn-primary btn-lg">Open dashboard</Link>
                            </>
                        ) : (
                            <>
                                <h2>Sign in</h2>
                                <p>Use your college or company email.</p>
                                <SignInForm />
                            </>
                        )}
                    </motion.section>
                </div>

                <section id="interview" className="interview-section">
                    <div>
                        <h2>Practise the interview before it counts</h2>
                        <p>Pick a role and answer out loud. The AI interviewer listens, asks the next question based on what you said, and scores your answers when you finish.</p>
                        <Link to="/register" className="btn btn-primary btn-lg">Start practising</Link>
                    </div>
                    <InterviewDemo />
                </section>

                <section id="roles" className="roles">
                    {ROLES.map((role, i) => (
                        <motion.div key={role.title} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.3 }} transition={{ duration: 0.5, delay: i * 0.08, ease: EASE }}>
                            <h2>{role.title}</h2>
                            <p>{role.text}</p>
                            <ul>{role.points.map((point) => <li key={point}>{point}</li>)}</ul>
                        </motion.div>
                    ))}
                </section>
            </main>

            <footer className="public-foot">
                <span className="brand"><Logo size={24} /></span>
                <nav aria-label="Footer">
                    <Link to="/login">Sign in</Link>
                    <Link to="/register">Create account</Link>
                </nav>
            </footer>
        </div>
    );
};

export default Landing;
