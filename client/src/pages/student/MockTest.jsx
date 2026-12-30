import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';
import { FiAlertTriangle, FiCheck, FiClock, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import Layout from '../../components/Layout';
import CountUp from '../../components/motion/CountUp';
import ScoreLine from '../../components/motion/ScoreLine';
import VoiceWave from '../../components/motion/VoiceWave';
import Modal from '../../components/shared/Modal';
import { prepAPI } from '../../services/api';
import '../../styles/practice.css';

const DIFFICULTIES = ['Easy', 'Medium', 'Hard'];
const TOPICS = ['DSA', 'Aptitude', 'DBMS', 'Operating Systems', 'Web Development', 'System Design', 'Java OOP', 'Python', 'SQL'];
const QUESTION_TYPES = [['mix', 'Mixed'], ['mcq', 'Multiple choice'], ['written', 'Written'], ['coding', 'Coding']];
const TYPE_LABELS = { mcq: 'Multiple choice', written: 'Written', coding: 'Coding' };
const MAX_WARNINGS = 3;

const pointsFor = (q) => q.points || (q.type === 'mcq' ? 5 : q.type === 'coding' ? 15 : 10);
const formatTime = (s) => `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;

const MockTest = () => {
    const location = useLocation();
    const jobPrep = location.state?.jobPrep || null;

    const [tests, setTests] = useState([]);
    const [activeTest, setActiveTest] = useState(null);
    const [answers, setAnswers] = useState({});
    const [results, setResults] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [timeLeft, setTimeLeft] = useState(0);
    const [warning, setWarning] = useState('');
    const [selectedTestId, setSelectedTestId] = useState(null);
    const [loading, setLoading] = useState(false);
    const testContainerRef = useRef(null);
    // The timer and the full-screen listeners outlive a render, so they read the
    // latest answers and submit state from here.
    const answersRef = useRef({});
    const submittingRef = useRef(false);
    const violationsRef = useRef(0);

    // AI Generator state
    const [generating, setGenerating] = useState(false);
    const [aiTopic, setAiTopic] = useState(jobPrep ? `${jobPrep.title} at ${jobPrep.company}. Description: ${jobPrep.description ? jobPrep.description.substring(0, 150) + '...' : 'N/A'}. Required Skills: ${jobPrep.skills?.join(', ') || 'N/A'}.` : '');
    const [aiDifficulty, setAiDifficulty] = useState('Medium');
    const [aiCount, setAiCount] = useState(5);
    const [aiQuestionType, setAiQuestionType] = useState('mix');

    useEffect(() => {
        prepAPI.getMockTests()
            .then((res) => setTests(res.data))
            .catch(() => toast.error('Failed to load tests'));
    }, []);

    const setAnswer = (index, value) => {
        answersRef.current = { ...answersRef.current, [index]: value };
        setAnswers(answersRef.current);
    };

    const handleSubmit = async () => {
        if (!activeTest || submittingRef.current) return;
        submittingRef.current = true;
        setSubmitting(true);

        if (document.fullscreenElement) document.exitFullscreen().catch(() => { });

        try {
            const answerArray = activeTest.questions.map((_, i) => ({
                questionIndex: i,
                answer: answersRef.current[i] !== undefined ? String(answersRef.current[i]) : '',
            }));
            const res = await prepAPI.submitMockTest(activeTest._id, answerArray);
            setResults(res.data);
            window.scrollTo(0, 0);
        } catch {
            setWarning('The test could not be sent. Your answers are still here, so press Submit to try again.');
            toast.error('Failed to submit test');
        } finally {
            submittingRef.current = false;
            setSubmitting(false);
        }
    };

    const handleViolation = (msg) => {
        if (submittingRef.current) return;
        const next = violationsRef.current + 1;
        violationsRef.current = next;
        if (next >= MAX_WARNINGS) {
            toast.error('Too many warnings, so the test is being submitted');
            handleSubmit();
            return;
        }
        setWarning(`${msg} Warning ${next} of ${MAX_WARNINGS}. The test is submitted at the third.`);
        if (!document.fullscreenElement) testContainerRef.current?.requestFullscreen?.().catch(() => { });
    };

    // Timer and proctoring
    useEffect(() => {
        if (!activeTest || results) return undefined;

        const timer = setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
        const handleVisibility = () => { if (document.hidden) handleViolation('You left the test tab.'); };
        const handleFullscreen = () => { if (!document.fullscreenElement) handleViolation('You left full screen.'); };
        const handleBeforeUnload = (e) => { e.preventDefault(); e.returnValue = ''; };

        document.addEventListener('visibilitychange', handleVisibility);
        document.addEventListener('fullscreenchange', handleFullscreen);
        window.addEventListener('beforeunload', handleBeforeUnload);
        return () => {
            clearInterval(timer);
            document.removeEventListener('visibilitychange', handleVisibility);
            document.removeEventListener('fullscreenchange', handleFullscreen);
            window.removeEventListener('beforeunload', handleBeforeUnload);
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [activeTest, results]);

    useEffect(() => {
        if (activeTest && !results && timeLeft === 0) handleSubmit();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [timeLeft, activeTest, results]);

    const confirmStartTest = async () => {
        if (!selectedTestId) return;

        // Full screen has to be requested straight from the click
        if (testContainerRef.current?.requestFullscreen) {
            try {
                await testContainerRef.current.requestFullscreen();
            } catch (err) {
                console.error('Fullscreen blocked:', err);
                toast.error('Your browser blocked full screen. Allow it to start the test.');
                return;
            }
        }

        setLoading(true);
        try {
            const res = await prepAPI.getMockTestById(selectedTestId);
            answersRef.current = {};
            violationsRef.current = 0;
            setAnswers({});
            setResults(null);
            setWarning('');
            setTimeLeft(res.data.duration * 60);
            setActiveTest(res.data);
            setSelectedTestId(null);
        } catch {
            if (document.fullscreenElement) document.exitFullscreen().catch(() => { });
            toast.error('Failed to start test');
        } finally {
            setLoading(false);
        }
    };

    const generateAITest = async (e) => {
        e.preventDefault();
        if (!aiTopic.trim()) { toast.error('Enter a topic'); return; }
        setGenerating(true);
        try {
            const res = await prepAPI.generateTest(aiTopic.trim(), aiDifficulty, aiCount, aiQuestionType);
            setTests([res.data, ...tests]);
            toast.success(`Your test is ready: ${res.data.questions?.length || aiCount} questions`);
            setSelectedTestId(res.data._id);
        } catch (err) {
            toast.error(err.response?.data?.error || 'Failed to generate test. Try another topic.');
        } finally {
            setGenerating(false);
        }
    };

    const isAnswered = (i) => String(answers[i] ?? '').trim().length > 0;
    const answeredCount = activeTest ? activeTest.questions.filter((_, i) => isAnswered(i)).length : 0;
    const selectedTest = tests.find((t) => t._id === selectedTestId);
    const correctCount = results?.results?.filter((r) => r.isCorrect).length || 0;

    const renderResults = () => (
        <div className="fade-in narrow">
            <section className="result-head">
                <div>
                    <p className="muted">{results.testTitle}</p>
                    <div className="big-score"><CountUp value={results.percentage} /><small>%</small></div>
                    <p>{results.score} of {results.maxScore} points. {correctCount} of {results.results?.length || 0} answers correct.</p>
                </div>
                <VoiceWave mode="fixed" size="md" seed={results.testTitle} progress={results.percentage / 100} />
            </section>

            {results.results.map((r, i) => {
                const q = activeTest?.questions[i];
                if (!q) return null;
                const feedback = r.aiFeedback;
                const hasRubric = feedback?.accuracyScore !== undefined;
                const tip = feedback?.improvementAdvice || feedback?.improvementSuggestion;
                return (
                    <section key={i} className="answer-review">
                        <span className={`answer-mark ${r.isCorrect ? 'right' : 'wrong'}`}>{r.isCorrect ? <FiCheck aria-label="Correct" /> : <FiX aria-label="Not correct" />}</span>
                        <div>
                            <h3>{q.question}</h3>
                            <p className="muted">{TYPE_LABELS[q.type] || q.type}, {Math.round(r.pointsAwarded || 0)} of {pointsFor(q)} points</p>
                            <p className={`given ${q.type === 'coding' ? 'code' : ''}`}>{r.answer || <span className="muted">No answer</span>}</p>
                            {q.type === 'mcq' && !r.isCorrect && q.explanation && <p><strong>Why:</strong> {q.explanation}</p>}
                            {hasRubric && (
                                <div className="rubric">
                                    <ScoreLine label="Accuracy" score={feedback.accuracyScore} max={5} />
                                    <ScoreLine label="Understanding" score={feedback.conceptScore} max={5} delay={0.07} />
                                    <ScoreLine label="Clarity" score={feedback.clarityScore} max={5} delay={0.14} />
                                </div>
                            )}
                            {(feedback?.strengths || feedback?.analysis) && <p><strong>What worked:</strong> {feedback.strengths || feedback.analysis}</p>}
                            {feedback?.weaknesses && <p><strong>What was missing:</strong> {feedback.weaknesses}</p>}
                            {tip && <p><strong>Next time:</strong> {tip}</p>}
                        </div>
                    </section>
                );
            })}
            <button type="button" className="btn btn-primary mt-3" onClick={() => { setActiveTest(null); setResults(null); }}>Back to tests</button>
        </div>
    );

    const renderTest = () => (
        <>
            <div className="test-bar">
                <div className="test-bar-row">
                    <div>
                        <strong>{activeTest.title}</strong>
                        <span className="muted">{answeredCount} of {activeTest.questions.length} answered</span>
                    </div>
                    <span className={`test-time ${timeLeft < 60 ? 'low' : ''}`} role="timer"><FiClock aria-hidden="true" /> {formatTime(timeLeft)}</span>
                </div>
                <nav className="test-steps" aria-label="Questions">
                    {activeTest.questions.map((_, i) => (
                        <button key={i} type="button" className={isAnswered(i) ? 'done' : ''} aria-label={`Question ${i + 1}, ${isAnswered(i) ? 'answered' : 'not answered'}`} onClick={() => document.getElementById(`question-${i}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })}><span /></button>
                    ))}
                </nav>
            </div>

            {warning && <p className="test-warning" role="alert"><FiAlertTriangle aria-hidden="true" /> {warning}</p>}

            {submitting ? (
                <div className="practice-wait" role="status">
                    <VoiceWave mode="thinking" size="lg" />
                    <h2>Checking your answers</h2>
                    <p className="muted">Written and coding answers are read one by one, so this can take a minute.</p>
                </div>
            ) : (
                <div className="narrow">
                    {activeTest.questions.map((q, qi) => (
                        <motion.section key={qi} id={`question-${qi}`} className="question" initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.1 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                            <p className="muted">Question {qi + 1}, {(TYPE_LABELS[q.type] || q.type || '').toLowerCase()}, {pointsFor(q)} points</p>
                            <h2>{q.question}</h2>
                            {q.type === 'coding' && q.inputExample && (
                                <div className="examples">
                                    <div><span className="muted">Example input</span><code>{q.inputExample}</code></div>
                                    <div><span className="muted">Expected output</span><code>{q.outputExample}</code></div>
                                </div>
                            )}
                            {q.type === 'mcq' ? (
                                <div className="test-options" role="radiogroup" aria-label={`Question ${qi + 1}`}>
                                    {q.options?.map((opt, oi) => {
                                        const chosen = answers[qi] === opt;
                                        return (
                                            <button key={oi} type="button" role="radio" aria-checked={chosen} className={`test-option ${chosen ? 'selected' : ''}`} onClick={() => setAnswer(qi, opt)}>
                                                <span className="radio-circle">{chosen && <span className="radio-inner" />}</span>
                                                {opt}
                                            </button>
                                        );
                                    })}
                                </div>
                            ) : (
                                <textarea
                                    className={q.type === 'coding' ? 'code' : ''}
                                    aria-label={`Answer to question ${qi + 1}`}
                                    rows={q.type === 'coding' ? 10 : 5}
                                    spellCheck={q.type !== 'coding'}
                                    placeholder={q.type === 'coding' ? 'Write your code here' : 'Explain your answer'}
                                    value={answers[qi] || ''}
                                    onChange={(e) => setAnswer(qi, e.target.value)}
                                />
                            )}
                        </motion.section>
                    ))}
                    <div className="test-end">
                        <button type="button" className="btn btn-primary btn-lg" onClick={handleSubmit}>Submit test</button>
                        {answeredCount < activeTest.questions.length && <span className="muted">{activeTest.questions.length - answeredCount} still unanswered</span>}
                    </div>
                </div>
            )}
        </>
    );

    const renderList = () => (
        <div className="fade-in">
            <section className="builder">
                <h2>Make a test on any topic</h2>
                <form onSubmit={generateAITest}>
                    <div className="form-group">
                        <label htmlFor="test-topic">Topic</label>
                        <input id="test-topic" list="ai-topics" placeholder="DBMS, React, aptitude" value={aiTopic} onChange={(e) => setAiTopic(e.target.value)} disabled={generating} />
                        <datalist id="ai-topics">{TOPICS.map((t) => <option key={t} value={t} />)}</datalist>
                    </div>
                    <div className="builder-row">
                        <fieldset className="form-group" disabled={generating}>
                            <legend>Difficulty</legend>
                            <div className="choice-row">
                                {DIFFICULTIES.map((d) => <button key={d} type="button" className="choice" aria-pressed={aiDifficulty === d} onClick={() => setAiDifficulty(d)}>{d}</button>)}
                            </div>
                        </fieldset>
                        <fieldset className="form-group" disabled={generating}>
                            <legend>Question type</legend>
                            <div className="choice-row">
                                {QUESTION_TYPES.map(([value, label]) => <button key={value} type="button" className="choice" aria-pressed={aiQuestionType === value} onClick={() => setAiQuestionType(value)}>{label}</button>)}
                            </div>
                        </fieldset>
                        <div className="form-group">
                            <label htmlFor="test-count">Questions</label>
                            <select id="test-count" value={aiCount} onChange={(e) => setAiCount(Number(e.target.value))} disabled={generating}>
                                {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => <option key={n} value={n}>{n}</option>)}
                            </select>
                        </div>
                    </div>
                    <div className="builder-go">
                        <button type="submit" className="btn btn-primary" disabled={generating || !aiTopic.trim()}>{generating ? 'Writing questions...' : 'Make test'}</button>
                        {generating && <VoiceWave mode="thinking" size="sm" />}
                    </div>
                </form>
            </section>

            <div className="section-head"><h2>Ready to take</h2></div>
            {tests.length === 0 ? <p className="muted">No tests yet. Make one above.</p> : (
                <div className="prep-cards">
                    {tests.map((test) => (
                        <div key={test._id} className="prep-card">
                            <div className="prep-card-content">
                                <h3>{test.title}</h3>
                                <p>{[test.category, `${test.questions?.length || 0} questions`, `${test.duration} minutes`].filter(Boolean).join(', ')}</p>
                            </div>
                            <button type="button" className="btn btn-sm" onClick={() => setSelectedTestId(test._id)}>Start test</button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );

    return (
        <Layout title={results ? 'Test results' : activeTest ? activeTest.title : 'Mock tests'}>
            <div ref={testContainerRef} className="test-area">
                {loading ? (
                    <div className="practice-wait" role="status">
                        <VoiceWave mode="thinking" size="lg" />
                        <h2>Loading your test</h2>
                    </div>
                ) : results ? renderResults() : activeTest ? renderTest() : renderList()}
            </div>

            {selectedTestId && !loading && (
                <Modal
                    title="Start in full screen?"
                    subtitle={selectedTest ? `${selectedTest.title}, ${selectedTest.duration} minutes` : undefined}
                    onClose={() => setSelectedTestId(null)}
                    actions={(
                        <>
                            <button type="button" className="btn" onClick={() => setSelectedTestId(null)}>Not now</button>
                            <button type="button" className="btn btn-primary" onClick={confirmStartTest}>Start test</button>
                        </>
                    )}
                >
                    <p>The test fills your screen and the timer starts at once. Leaving full screen or switching tabs counts as a warning, and the third one submits the test.</p>
                </Modal>
            )}
        </Layout>
    );
};

export default MockTest;
