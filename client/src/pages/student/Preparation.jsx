import { Link, useLocation } from 'react-router-dom';
import Layout from '../../components/Layout';
import VoiceWave from '../../components/motion/VoiceWave';

const OPTIONS = [
    { to: '/student/preparation/tips', title: 'Interview questions', desc: 'Answer in writing or code, one question at a time, and get a score with a model answer.' },
    { to: '/student/preparation/mock-test', title: 'Mock tests', desc: 'Timed technical and aptitude tests in full screen, on any topic you choose.' },
];

const Preparation = () => {
    const location = useLocation();
    const jobPrep = location.state?.jobPrep || null;

    return (
        <Layout title="Preparation">
            <div className="fade-in">
                <div className="page-head">
                    <div>
                        <h2 className="page-title">{jobPrep ? `Prepare for ${jobPrep.title}` : 'Choose how to practise'}</h2>
                        {jobPrep && <p>Questions will be based on this role at {jobPrep.company}.</p>}
                    </div>
                </div>

                <Link to="/student/preparation/ai-mock" state={{ jobPrep }} className="prep-lead">
                    <div>
                        <h2>AI mock interview</h2>
                        <p>Speak or type your answers. The interviewer follows up on what you say, then scores the whole conversation.</p>
                        <span className="btn btn-primary">Start interview</span>
                    </div>
                    <VoiceWave mode="fixed" size="md" seed="Tell me about yourself" progress={0.62} color="var(--primary)" restColor="#b9ccfb" />
                </Link>

                <div className="prep-cards two">
                    {OPTIONS.map((option) => (
                        <Link key={option.to} to={option.to} state={{ jobPrep }} className="prep-card">
                            <div className="prep-card-content">
                                <h3>{option.title}</h3>
                                <p>{option.desc}</p>
                            </div>
                        </Link>
                    ))}
                </div>
            </div>
        </Layout>
    );
};

export default Preparation;
