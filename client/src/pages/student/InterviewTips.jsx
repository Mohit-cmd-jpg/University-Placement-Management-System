import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { FiCheck } from 'react-icons/fi';
import Layout from '../../components/Layout';
import CountUp from '../../components/motion/CountUp';
import VoiceWave from '../../components/motion/VoiceWave';
import { prepAPI } from '../../services/api';
import toast from 'react-hot-toast';
import Editor from '@monaco-editor/react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import DOMPurify from 'dompurify';
import { sanitizeMarkdownHtml } from '../../utils/sanitization';
import '../../styles/practice.css';

const ROLES = ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Data Scientist', 'AI/ML Engineer', 'DevOps Engineer', 'Product Manager'];
const TYPES = [['technical', 'Technical'], ['behavioral', 'Behavioural'], ['hr', 'HR and culture fit']];
const LANGUAGES = [['plaintext', 'Plain text'], ['javascript', 'JavaScript'], ['python', 'Python 3'], ['java', 'Java 17'], ['cpp', 'C++']];

/**
 * Safe Markdown Component
 * Renders markdown with XSS protection using DOMPurify
 */
const SafeMarkdown = ({ children, ...props }) => {
    const sanitizedContent = sanitizeMarkdownHtml(children || '');
    return (
        <ReactMarkdown 
            {...props}
            remarkPlugins={[remarkGfm]}
            components={{
                // Sanitize all HTML output
                ...ReactMarkdown.defaultProps?.components,
                html: ({ value }) => {
                    const safe = DOMPurify.sanitize(value);
                    return <div dangerouslySetInnerHTML={{ __html: safe }} />;
                }
            }}
        >
            {sanitizedContent}
        </ReactMarkdown>
    );
};

const InterviewTips = () => {
    const location = useLocation();
    const jobPrep = location.state?.jobPrep || null;

    const [role, setRole] = useState(jobPrep ? `${jobPrep.title} at ${jobPrep.company}. Description: ${jobPrep.description ? jobPrep.description.substring(0, 150) + '...' : 'N/A'}. Skills: ${jobPrep.skills?.join(', ') || 'N/A'}` : 'Software Engineer');
    const [questions, setQuestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(null);
    const [answers, setAnswers] = useState({}); // format: { questionId: { plaintext: '...', javascript: '...' } }
    const [evaluating, setEvaluating] = useState(false);
    const [evaluation, setEvaluation] = useState(null);
    const [language, setLanguage] = useState('plaintext');
    const [questionCount, setQuestionCount] = useState(1);
    const [questionTypes, setQuestionTypes] = useState({ technical: true, behavioral: true, hr: true });

    const sampleTopics = {
        'Software Engineer': ['Data Structures & Algorithms', 'System Design', 'OOP Principles', 'REST APIs', 'Database Design', 'Concurrency'],
        'Frontend Developer': ['React/Vue Lifecycle', 'CSS Flexbox & Grid', 'Browser Rendering', 'State Management', 'Web Accessibility', 'Performance'],
        'Backend Developer': ['API Design', 'Database Indexing', 'Caching Strategies', 'Authentication/JWT', 'Microservices', 'Message Queues'],
        'Full Stack Developer': ['End-to-End Architecture', 'REST & GraphQL', 'CI/CD Pipelines', 'Docker/Containers', 'SSR vs CSR', 'WebSockets'],
        'Data Scientist': ['Statistical Analysis', 'Machine Learning Models', 'Feature Engineering', 'A/B Testing', 'SQL & Data Pipelines', 'Visualization'],
        'AI/ML Engineer': ['Neural Networks', 'NLP & Transformers', 'Model Training', 'MLOps & Deployment', 'Computer Vision', 'Reinforcement Learning'],
        'DevOps Engineer': ['CI/CD Automation', 'Kubernetes', 'Infrastructure as Code', 'Monitoring & Logging', 'Cloud Architecture', 'Security Practices'],
        'Product Manager': ['Product Strategy', 'User Research', 'Prioritization Frameworks', 'Metrics & KPIs', 'Go-to-Market Plans', 'Stakeholder Mgmt']
    };

    const toggleType = (type) => {
        setQuestionTypes(prev => {
            const updated = { ...prev, [type]: !prev[type] };
            if (!updated.technical && !updated.behavioral && !updated.hr) return prev;
            return updated;
        });
    };

    const activeQuestion = currentQuestionIndex !== null ? questions[currentQuestionIndex] : null;
    const activeQuestionKey = activeQuestion?._id || null;
    const activeAnswer = activeQuestionKey ? ((answers[activeQuestionKey] && answers[activeQuestionKey][language]) || '') : '';

    const generateQuestions = async () => {
        setLoading(true);
        setEvaluation(null);
        setCurrentQuestionIndex(null);
        setLanguage('plaintext');
        setAnswers({});
        try {
            const types = Object.entries(questionTypes).filter(([, v]) => v).map(([k]) => k);
            const res = await prepAPI.getInterviewQuestions(role, questionCount, types);
            setQuestions(res.data);
            if (res.data.length > 0) setCurrentQuestionIndex(0);
            toast.success(`${res.data.length} ${res.data.length === 1 ? 'question' : 'questions'} ready`);
        } catch {
            toast.error('Failed to generate questions. Try again.');
        } finally {
            setLoading(false);
        }
    };

    const setActiveAnswer = (value) => setAnswers((prev) => ({
        ...prev,
        [activeQuestionKey]: { ...(prev[activeQuestionKey] || {}), [language]: value ?? '' },
    }));

    const submitAnswer = async () => {
        const activeCode = activeAnswer;
        if (!activeCode.trim()) return toast.error('Please provide an answer');
        setEvaluating(true);
        try {
            const currentQ = questions[currentQuestionIndex];
            const res = await prepAPI.evaluateInterviewAnswer({
                questionId: currentQ._id,
                studentAnswer: activeCode
            });
            setEvaluation(res.data || res); // Handle both wrapped and unwrapped data
        } catch (err) {
            toast.error(err.response?.data?.error || 'Evaluation failed. Please try again.');
        } finally {
            setEvaluating(false);
        }
    };

    const nextQuestion = () => {
        setEvaluation(null);
        setLanguage('plaintext'); // Defaulting back to plaintext for new questions
        setCurrentQuestionIndex(prev => prev + 1);
    };

    const endSession = () => {
        setQuestions([]);
        setCurrentQuestionIndex(null);
        setEvaluation(null);
        setLanguage('plaintext');
        setAnswers({});
    };

    const handleSkipQuestion = () => {
        if (evaluating) return;
        if (currentQuestionIndex < questions.length - 1) {
            nextQuestion();
            return;
        }
        endSession();
    };

    const clearCurrentAnswer = () => {
        if (!activeQuestionKey) return;
        setAnswers(prev => ({
            ...prev,
            [activeQuestionKey]: {
                ...(prev[activeQuestionKey] || {}),
                [language]: ''
            }
        }));
    };

    const roles = jobPrep ? [role, ...ROLES].filter((r, i, all) => all.indexOf(r) === i) : ROLES;
    const isLast = currentQuestionIndex >= questions.length - 1;

    if (!questions.length) {
        return (
            <Layout title="Interview questions">
                <div className="fade-in narrow">
                    <div className="page-head">
                        <div>
                            <h2 className="page-title">Practise one question at a time</h2>
                            <p>Write or code your answer, then get a score, feedback and a model answer to compare with.</p>
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="tips-role">Role</label>
                        <select id="tips-role" value={role} onChange={(e) => setRole(e.target.value)} disabled={loading}>
                            {roles.map((r) => <option key={r} value={r}>{jobPrep && !ROLES.includes(r) ? `${jobPrep.title} at ${jobPrep.company}` : r}</option>)}
                        </select>
                        {sampleTopics[role] && <p className="form-hint">You may be asked about {sampleTopics[role].join(', ')}.</p>}
                    </div>

                    <fieldset className="form-group" disabled={loading}>
                        <legend>Question types</legend>
                        <div className="choice-row">
                            {TYPES.map(([key, label]) => (
                                <button key={key} type="button" className="choice" aria-pressed={questionTypes[key]} onClick={() => toggleType(key)}>
                                    {questionTypes[key] && <FiCheck aria-hidden="true" />} {label}
                                </button>
                            ))}
                        </div>
                    </fieldset>

                    <fieldset className="form-group" disabled={loading}>
                        <legend>How many questions</legend>
                        <div className="choice-row">
                            {[1, 2, 3, 4, 5].map((n) => (
                                <button key={n} type="button" className="choice" aria-pressed={questionCount === n} onClick={() => setQuestionCount(n)}>{n}</button>
                            ))}
                        </div>
                    </fieldset>

                    <div className="builder-go mt-3">
                        <button type="button" onClick={generateQuestions} className="btn btn-primary btn-lg" disabled={loading}>{loading ? 'Writing questions...' : 'Start practice'}</button>
                        {loading && <VoiceWave mode="thinking" size="sm" />}
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout title="Interview questions">
            <div className="fade-in">
                <div className="session-head">
                    <div>
                        <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
                        <div className="session-steps" aria-hidden="true">
                            {questions.map((q, i) => <span key={q._id || i} className={i < currentQuestionIndex ? 'done' : i === currentQuestionIndex ? 'now' : ''} />)}
                        </div>
                    </div>
                    <button type="button" onClick={endSession} className="btn btn-sm">End practice</button>
                </div>

                <div key={activeQuestionKey} className="session-question fade-in">
                    <SafeMarkdown>{activeQuestion.questionText}</SafeMarkdown>
                    <p className="muted">{[activeQuestion.type, activeQuestion.difficulty].filter(Boolean).join(', ')}</p>
                </div>

                <div className="session-grid">
                    <section>
                        <div className="section-head">
                            <h2>Your answer</h2>
                            <label className="inline-select">
                                <span className="sr-only">Answer in</span>
                                <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                                    {LANGUAGES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                                </select>
                            </label>
                        </div>
                        {language === 'plaintext' ? (
                            <textarea
                                className="answer-box"
                                aria-label="Your answer"
                                value={activeAnswer}
                                onChange={(e) => setActiveAnswer(e.target.value)}
                                placeholder="Say what you would say in the room. For experience questions, cover the situation, what you did and the result."
                            />
                        ) : (
                            <div className="editor-box">
                                <Editor
                                    height="100%"
                                    width="100%"
                                    language={language}
                                    theme="vs-dark"
                                    value={activeAnswer}
                                    onChange={setActiveAnswer}
                                    options={{
                                        minimap: { enabled: false },
                                        fontSize: 15,
                                        lineHeight: 26,
                                        fontFamily: '"Geist Mono", "Cascadia Code", Consolas, monospace',
                                        scrollBeyondLastLine: false,
                                        padding: { top: 16 },
                                    }}
                                />
                            </div>
                        )}
                        <div className="builder-go mt-2">
                            <button type="button" onClick={submitAnswer} disabled={evaluating || !!evaluation || !activeAnswer.trim()} className="btn btn-primary">
                                {evaluating ? 'Checking...' : 'Check my answer'}
                            </button>
                            <button type="button" onClick={clearCurrentAnswer} disabled={evaluating || !activeAnswer.trim()} className="btn">Clear</button>
                            {!evaluation && <button type="button" onClick={handleSkipQuestion} disabled={evaluating} className="btn btn-text">{isLast ? 'Finish' : 'Skip'}</button>}
                        </div>
                    </section>

                    <section className="feedback" aria-live="polite">
                        <h2>Feedback</h2>
                        {evaluating ? (
                            <div className="feedback-wait">
                                <VoiceWave mode="thinking" size="md" />
                                <p className="muted">Reading your answer</p>
                            </div>
                        ) : !evaluation ? (
                            <div className="feedback-wait">
                                <VoiceWave mode="idle" size="md" />
                                <p className="muted">Your score and feedback appear here.</p>
                            </div>
                        ) : (
                            <div className="fade-in">
                                <div className="big-score"><CountUp value={evaluation.score} decimals={Number.isInteger(Number(evaluation.score)) ? 0 : 1} /><small> of 10</small></div>
                                <div className="feedback-strip"><VoiceWave mode="fixed" size="sm" seed={activeAnswer} progress={(Number(evaluation.score) || 0) / 10} /></div>
                                {evaluation.feedback && <div className="markdown-body"><SafeMarkdown>{evaluation.feedback}</SafeMarkdown></div>}
                                <div className="detail">
                                    <h3>What worked</h3>
                                    <p>{evaluation.strengths || 'Your answer addressed the question.'}</p>
                                </div>
                                <div className="detail">
                                    <h3>What was missing</h3>
                                    <p>{evaluation.weaknesses || 'More detail would help.'}</p>
                                </div>
                                {evaluation.improvementTips && (
                                    <div className="detail">
                                        <h3>How to improve</h3>
                                        <p className="pre-wrap">{evaluation.improvementTips}</p>
                                    </div>
                                )}
                                {evaluation.sampleAnswer && (
                                    <div className="model-answer">
                                        <h3>Model answer</h3>
                                        <p className="pre-wrap">{evaluation.sampleAnswer}</p>
                                    </div>
                                )}
                                <button type="button" onClick={isLast ? endSession : nextQuestion} className="btn btn-primary mt-3">{isLast ? 'Finish practice' : 'Next question'}</button>
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </Layout>
    );
};

export default InterviewTips;
