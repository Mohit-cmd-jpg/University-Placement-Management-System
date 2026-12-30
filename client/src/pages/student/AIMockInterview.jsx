import { useState, useEffect, useRef, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import Layout from '../../components/Layout';
import api from '../../services/api';
import { FiMic, FiMicOff, FiArrowUp, FiUpload, FiClock, FiCheck, FiArrowRight, FiX } from 'react-icons/fi';
import { toast } from 'react-hot-toast';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import VoiceWave from '../../components/motion/VoiceWave';
import useMicrophone from '../../components/motion/useMicrophone';
import RevealText from '../../components/motion/RevealText';
import CountUp from '../../components/motion/CountUp';
import ScoreLine from '../../components/motion/ScoreLine';
import '../../styles/interview.css';

const INTERVIEW_TYPES = [
    { value: 'technical', label: 'Technical' },
    { value: 'behavioral', label: 'Behavioural' },
    { value: 'hr', label: 'HR' },
    { value: 'system-design', label: 'System design' },
];

const CRITERIA = [
    { label: 'Technical accuracy', key: 'technicalAccuracy' },
    { label: 'Communication', key: 'communicationClarity' },
    { label: 'Problem solving', key: 'problemSolving' },
    { label: 'Confidence and delivery', key: 'confidenceDelivery' },
    { label: 'Fit for the role', key: 'roleRelevance' },
];

const EASE = [0.22, 1, 0.36, 1];

const AIMockInterview = () => {
    const location = useLocation();
    const jobPrep = location.state?.jobPrep || null;

    // Job roles with tech and management options
    const ObjectRoles = [
        'Software Engineer',
        'Frontend Developer',
        'Backend Developer',
        'Full Stack Developer',
        'Data Scientist',
        'AI/ML Engineer',
        'DevOps Engineer',
        'Product Manager',
        'Engineering Manager',
        'Technical Lead',
        'Solutions Architect',
        'QA Engineer',
        'Custom Role'
    ];
    
    // Add dynamically chosen role to list if it doesn't exist
    const jobRoles = jobPrep ? [`${jobPrep.title} at ${jobPrep.company}`, ...ObjectRoles] : ObjectRoles;

    const [step, setStep] = useState('setup');
    const [jobRole, setJobRole] = useState(jobPrep ? `${jobPrep.title} at ${jobPrep.company}` : 'Software Engineer');
    const [questionType, setQuestionType] = useState('technical');
    const [difficulty, setDifficulty] = useState('Medium');
    const [questionCount, setQuestionCount] = useState(8);
    const [resume, setResume] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [chatHistory, setChatHistory] = useState([]);
    const [userInput, setUserInput] = useState('');
    const [evaluation, setEvaluation] = useState(null);
    const [candidateProfile, setCandidateProfile] = useState(null);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isListening, setIsListening] = useState(false);
    const [interviewTime, setInterviewTime] = useState(0);
    const logRef = useRef(null);
    const recognitionRef = useRef(null);
    const silenceTimerRef = useRef(null);
    const speakingTimeoutRef = useRef(null);
    const isInterviewActiveRef = useRef(false);
    const userInputRef = useRef(userInput);
    const timerRef = useRef(null);
    const autoEndTriggeredRef = useRef(false);
    const endInterviewRef = useRef(null);
    const [voices, setVoices] = useState([]);

    const isListeningRef = useRef(false);

    // What the voice wave draws: the student's loudness and how far the question has been read
    const { analyserRef, attach: attachMic, release: releaseMic } = useMicrophone();
    const speechProgressRef = useRef(0);
    const speechTickRef = useRef(null);
    const utteranceRef = useRef(null);
    const voiceWaitRef = useRef(null);
    const [isTestingMic, setIsTestingMic] = useState(false);
    const [isDraggingResume, setIsDraggingResume] = useState(false);

    useEffect(() => { userInputRef.current = userInput; }, [userInput]);
    useEffect(() => { isListeningRef.current = isListening; }, [isListening]);

    // Cleanup
    useEffect(() => {
        return () => {
            isInterviewActiveRef.current = false;
            if ('speechSynthesis' in window) window.speechSynthesis.cancel();
            [speakingTimeoutRef, silenceTimerRef, timerRef].forEach(r => r.current && clearTimeout(r.current));
            if (recognitionRef.current) {
                try { recognitionRef.current.stop(); } catch {
                    // Ignore errors when stopping recognition
                }
            }
            if (timerRef.current) clearInterval(timerRef.current);
            if (speechTickRef.current) clearInterval(speechTickRef.current);
            clearTimeout(voiceWaitRef.current);
        };
    }, []);

    // Load voices
    useEffect(() => {
        const load = () => setVoices(window.speechSynthesis.getVoices());
        load();
        if (window.speechSynthesis.onvoiceschanged !== undefined) window.speechSynthesis.onvoiceschanged = load;
    }, []);

    // Timer
    useEffect(() => {
        if (step === 'interview') {
            timerRef.current = setInterval(() => setInterviewTime(t => t + 1), 1000);
        } else {
            if (timerRef.current) clearInterval(timerRef.current);
        }
        return () => { if (timerRef.current) clearInterval(timerRef.current); };
    }, [step]);

    const formatTime = (s) => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;

    const questionsAsked = chatHistory.filter(m => m.role === 'assistant' && !m.isWrapUp).length;
    const speakText = useCallback((text) => {
        if (!('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utteranceRef.current = utterance;
        if (voices.length > 0) {
            const v = voices.find(v => v.name.includes("Google US English") || v.name.includes("Zira") || v.lang === "en-US");
            if (v) utterance.voice = v;
        }
        utterance.rate = 1.0; utterance.pitch = 1.05;
        // Some voices report every word, others report nothing, so time is the fallback
        const expectedMs = Math.max(1500, text.length * 62);
        speechProgressRef.current = 0;
        utterance.onboundary = (event) => {
            speechProgressRef.current = Math.max(speechProgressRef.current, event.charIndex / text.length);
        };
        utterance.onstart = () => {
            clearTimeout(voiceWaitRef.current);
            setIsSpeaking(true);
            const startedAt = performance.now();
            clearInterval(speechTickRef.current);
            speechTickRef.current = setInterval(() => {
                const elapsed = Math.min(0.96, (performance.now() - startedAt) / expectedMs);
                speechProgressRef.current = Math.max(speechProgressRef.current, elapsed);
            }, 60);
        };
        utterance.onerror = () => {
            // Cancelling the last question reports here late, when the next one is already up
            if (utteranceRef.current !== utterance) return;
            clearTimeout(voiceWaitRef.current);
            clearInterval(speechTickRef.current);
            setIsSpeaking(false);
        };
        utterance.onend = () => {
            clearTimeout(voiceWaitRef.current);
            clearInterval(speechTickRef.current);
            speechProgressRef.current = 1;
            setIsSpeaking(false);
            if (!isInterviewActiveRef.current) return;
            // Schedule automatic listening after AI finishes speaking
            speakingTimeoutRef.current = setTimeout(() => { 
                // Stay in typing mode without speech recognition, or once the student has started typing
                if (isInterviewActiveRef.current && !isListeningRef.current && recognitionRef.current && !userInputRef.current.trim()) {
                    setIsListening(true);
                    try { recognitionRef.current.start(); } catch { /* ignore */ }
                }
            }, 500);
        };
        // A voice can take a moment to load, and some browsers never start one
        setIsSpeaking(true);
        clearTimeout(voiceWaitRef.current);
        voiceWaitRef.current = setTimeout(() => setIsSpeaking(false), 4000);
        window.speechSynthesis.speak(utterance);
    }, [voices]);

    const stopSpeaking = () => {
        clearInterval(speechTickRef.current);
        clearTimeout(voiceWaitRef.current);
        if ('speechSynthesis' in window) { window.speechSynthesis.cancel(); setIsSpeaking(false); }
        if (speakingTimeoutRef.current) clearTimeout(speakingTimeoutRef.current);
    };

    // ─── Chat Submission ───
    const submitChat = useCallback(async (textToSubmit) => {
        if (!isInterviewActiveRef.current) return;
        if (recognitionRef.current) { recognitionRef.current.stop(); setIsListening(false); }
        if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        if (!textToSubmit.trim()) textToSubmit = "(Candidate did not provide a response)";
        stopSpeaking();
        const newMessage = { role: 'user', content: textToSubmit };
        const updatedChat = [...chatHistory, newMessage];
        const newUserAnswerCount = updatedChat.filter(m => m.role === 'user').length;
        setChatHistory(updatedChat);
        setUserInput('');
        setIsLoading(true);
        try {
            if (newUserAnswerCount >= questionCount) {
                const wrapUpMessage = {
                    role: 'assistant',
                    content: "Thank you for completing this interview! You've demonstrated great effort and answered all the questions thoughtfully. Your interview has been recorded and will be evaluated shortly. This session will end now, and you'll see your detailed performance report.",
                    isWrapUp: true
                };
                setChatHistory([...updatedChat, wrapUpMessage]);
                speakText(wrapUpMessage.content);
                setTimeout(() => {
                    if (isInterviewActiveRef.current && endInterviewRef.current) {
                        endInterviewRef.current();
                    }
                }, 3000);
            } else {
                const res = await api.post('/preparation/mock-interview/chat', {
                    candidateProfile, jobRole: getEnhancedJobRole(), questionType, chatHistory: updatedChat, difficulty, questionCount
                });
                setChatHistory([...updatedChat, { role: 'assistant', content: res.data.reply }]);
                speakText(res.data.reply);
            }
        } catch (err) { 
            console.error('Failed to send message', err);
            toast.error('Failed to send message.'); 
        }
        finally { setIsLoading(false); }
    }, [chatHistory, candidateProfile, jobRole, questionType, difficulty, questionCount, speakText]);

    // ─── Speech Recognition ───
    useEffect(() => {
        const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SR) {
            const recognition = new SR();
            recognition.continuous = true; recognition.interimResults = true; recognition.lang = 'en-US';
            recognition.onresult = (event) => {
                let t = '';
                for (let i = 0; i < event.results.length; i++) t += event.results[i][0].transcript;
                setUserInput(t);
                if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
                silenceTimerRef.current = setTimeout(() => submitChat(userInputRef.current), 5000);
            };
            recognition.onerror = () => setIsListening(false);
            recognition.onend = () => setIsListening(false);
            recognitionRef.current = recognition;
        }
        return () => {
            if (recognitionRef.current) recognitionRef.current.stop();
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        };
    }, [chatHistory, submitChat]);

    const toggleListening = useCallback(() => {
        if (isListening) {
            recognitionRef.current?.stop(); setIsListening(false);
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
        } else {
            if (!recognitionRef.current) { toast.error('Voice Recognition not supported.'); return; }
            setUserInput(''); recognitionRef.current.start(); setIsListening(true);
            if (silenceTimerRef.current) clearTimeout(silenceTimerRef.current);
            silenceTimerRef.current = setTimeout(() => submitChat(""), 5000);
        }
    }, [isListening, submitChat]);

    /** Typing takes over from the microphone, so the two never overwrite each other. */
    const typeAnswer = (value) => {
        if (isListening) {
            recognitionRef.current?.abort();
            setIsListening(false);
            clearTimeout(silenceTimerRef.current);
        }
        setUserInput(value);
    };

    // Scroll the log itself: on phones it sits under the question, which has to stay in view
    useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight, behavior: 'smooth' }); }, [chatHistory]);

    // ─── Actions ───
    const startInterview = async (e) => {
        if (e) e.preventDefault();

        // 1. MUST go fullscreen instantly to avoid the browser blocking it
        try {
            if (document.documentElement.requestFullscreen) {
                document.documentElement.requestFullscreen().catch(err => console.warn('Fullscreen failed:', err));
            }
        } catch (err) {
            console.warn('Fullscreen request failed:', err);
        }

        try {
            attachMic(await navigator.mediaDevices.getUserMedia({ audio: true }));
            setIsTestingMic(false);
        } catch { toast.error('Microphone access required.'); return; }
        setIsLoading(true);
        const formData = new FormData();
        
        let enhancedJobRole = jobRole;
        if (jobPrep) {
            enhancedJobRole = `${jobRole} | Job Description: ${jobPrep.description ? jobPrep.description.substring(0, 100) + '...' : 'N/A'} | Required Skills: ${jobPrep.skills?.join(', ') || 'N/A'}`;
        }
        
        formData.append('jobRole', enhancedJobRole); formData.append('questionType', questionType);
        formData.append('difficulty', difficulty); formData.append('questionCount', questionCount);
        if (resume) formData.append('resume', resume);
        try {
            const res = await api.post('/preparation/mock-interview/start', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
            setCandidateProfile(res.data.candidateProfile);
            setChatHistory([{ role: 'assistant', content: res.data.initialReply }]);
            autoEndTriggeredRef.current = false;
            isInterviewActiveRef.current = true; setStep('interview'); setInterviewTime(0);

            speakText(res.data.initialReply);
        } catch (err) { toast.error(err.response?.data?.error || 'Failed to start.'); }
        finally { setIsLoading(false); }
    };

    const getEnhancedJobRole = () => {
        if (!jobPrep) return jobRole;
        return `${jobRole} | Job Description: ${jobPrep.description ? jobPrep.description.substring(0, 150) + '...' : 'N/A'} | Required Skills: ${jobPrep.skills?.join(', ') || 'N/A'}`;
    };

    const sendMessage = async (e) => {
        e?.preventDefault();
        if (!isInterviewActiveRef.current || !userInput.trim()) return;
        if (isListening && recognitionRef.current) { recognitionRef.current.stop(); setIsListening(false); }
        stopSpeaking();
        const updatedChat = [...chatHistory, { role: 'user', content: userInput }];
        const newUserAnswerCount = updatedChat.filter(m => m.role === 'user').length;
        setChatHistory(updatedChat); setUserInput(''); setIsLoading(true);
        try {
            // Check if user just answered the final question
            if (newUserAnswerCount >= questionCount) {
                // Send wrap-up message
                const wrapUpMessage = {
                    role: 'assistant',
                    content: "Thank you for completing this interview! You've demonstrated great effort and answered all the questions thoughtfully. Your interview has been recorded and will be evaluated shortly. This session will end now, and you'll see your detailed performance report.",
                    isWrapUp: true
                };
                setChatHistory([...updatedChat, wrapUpMessage]);
                speakText(wrapUpMessage.content);
                // Auto-evaluate after a short delay
                setTimeout(() => {
                    // Through the ref: this render's endInterview does not know the final answer yet
                    if (isInterviewActiveRef.current && endInterviewRef.current) {
                        endInterviewRef.current();
                    }
                }, 3000);
            } else {
                // Continue with next question
                const res = await api.post('/preparation/mock-interview/chat', {
                    candidateProfile, jobRole, questionType, chatHistory: updatedChat, difficulty, questionCount
                });
                setChatHistory([...updatedChat, { role: 'assistant', content: res.data.reply }]);
                speakText(res.data.reply);
            }
        } catch { toast.error('Failed to send message.'); }
        finally { setIsLoading(false); }
    };

    const endInterview = useCallback(async () => {
        isInterviewActiveRef.current = false; stopSpeaking(); releaseMic();
        [silenceTimerRef, timerRef].forEach(r => { if (r.current) { clearTimeout(r.current); clearInterval(r.current); } });
        if (recognitionRef.current) recognitionRef.current.stop();
        setIsListening(false); setIsLoading(true);
        try {
            if (document.exitFullscreen && document.fullscreenElement) {
                await document.exitFullscreen();
            }
        } catch (err) {
            console.warn('Exit fullscreen failed:', err);
        }
        try {
            const res = await api.post('/preparation/mock-interview/evaluate', { jobRole: getEnhancedJobRole(), questionType, chatHistory, difficulty });
            setEvaluation(res.data.evaluation); setStep('evaluation');
        } catch { toast.error('Failed to generate evaluation.'); }
        finally { setIsLoading(false); }
    }, [jobRole, questionType, chatHistory, difficulty]);

    useEffect(() => { endInterviewRef.current = endInterview; }, [endInterview]);

    const toggleMicTest = async () => {
        if (isTestingMic) { releaseMic(); setIsTestingMic(false); return; }
        try {
            attachMic(await navigator.mediaDevices.getUserMedia({ audio: true }));
            setIsTestingMic(true);
        } catch { toast.error('Allow microphone access in your browser to test it.'); }
    };

    const chooseResume = (file) => {
        if (!file) return;
        if (file.type !== 'application/pdf') { toast.error('Please choose a PDF file.'); return; }
        setResume(file);
    };

    const resetInterview = () => { 
        setStep('setup'); 
        setChatHistory([]); 
        setEvaluation(null); 
        setInterviewTime(0); 
        autoEndTriggeredRef.current = false;
    };

    // ─── Render ───
    const typeLabel = INTERVIEW_TYPES.find((t) => t.value === questionType)?.label || questionType;

    if (step === 'interview') {
        const answersGiven = chatHistory.filter((m) => m.role === 'user').length;
        const isScoring = isLoading && !isInterviewActiveRef.current;
        const currentIndex = chatHistory.map((m) => m.role).lastIndexOf('assistant');
        const current = chatHistory[currentIndex];
        const earlier = chatHistory.slice(0, isLoading ? chatHistory.length : currentIndex);
        const questionNumber = Math.min(questionsAsked, questionCount);
        const phase = isLoading ? 'thinking' : isSpeaking ? 'speaking' : isListening ? 'listening' : 'idle';
        const phaseText = isScoring ? 'Scoring your interview'
            : { thinking: 'Sarah is reading your answer', speaking: 'Sarah is speaking', listening: 'Listening to you', idle: 'Your turn to answer' }[phase];
        const questionSize = (current?.content.length || 0) > 320 ? 'long' : (current?.content.length || 0) > 150 ? 'medium' : 'short';

        return (
            <div className="iv">
                <header className="iv-top">
                    <div className="iv-title">
                        <strong>Mock interview, {jobRole}</strong>
                        <span>{typeLabel}, {difficulty.toLowerCase()}</span>
                    </div>
                    <div className="iv-top-actions">
                        <span className="iv-count">Question {questionNumber} of {questionCount}</span>
                        <span className="iv-clock"><FiClock aria-hidden="true" />{formatTime(interviewTime)}</span>
                        <button type="button" onClick={endInterview} data-interview-end-button className="btn btn-sm btn-outline-danger" disabled={isScoring}>
                            End interview
                        </button>
                    </div>
                </header>

                <div className="iv-steps" role="progressbar" aria-valuemin={0} aria-valuemax={questionCount} aria-valuenow={answersGiven} aria-label="Questions answered">
                    {Array.from({ length: questionCount }, (_, i) => (
                        <span key={i} className={i < answersGiven ? 'done' : i === answersGiven ? 'now' : ''} />
                    ))}
                </div>

                <div className="iv-body">
                    <main className="iv-stage">
                        <div className="iv-question">
                            <div className={`iv-phase ${phase}`} role="status">
                                <span className="iv-dot" aria-hidden="true" />
                                <AnimatePresence mode="wait" initial={false}>
                                    <motion.span key={phaseText} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.18 }}>
                                        {phaseText}
                                    </motion.span>
                                </AnimatePresence>
                            </div>
                            <AnimatePresence mode="wait">
                                {!isLoading && current && (
                                    <motion.div key={currentIndex} exit={{ opacity: 0, y: -14 }} transition={{ duration: 0.24, ease: EASE }}>
                                        <RevealText as="h1" text={current.content} className={questionSize} />
                                    </motion.div>
                                )}
                            </AnimatePresence>
                            {isLoading && (
                                <motion.p className="iv-wait" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.28 }}>
                                    {isScoring ? 'This takes a few seconds. Your report opens here.' : 'The next question depends on what you just said.'}
                                </motion.p>
                            )}
                        </div>

                        <VoiceWave
                            className="iv-wave"
                            mode={phase}
                            seed={current?.content}
                            analyserRef={analyserRef}
                            progressRef={speechProgressRef}
                            color={phase === 'listening' ? 'var(--primary)' : '#6f97f5'}
                            restColor="#bccdf5"
                        />

                        <form onSubmit={sendMessage} className={`iv-answer ${isListening ? 'live' : ''}`}>
                            <label htmlFor="iv-input" className="sr-only">Your answer</label>
                            <textarea
                                id="iv-input"
                                value={userInput}
                                onChange={(e) => typeAnswer(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); sendMessage(); }
                                }}
                                disabled={isLoading}
                                rows={3}
                                placeholder={isListening ? 'Start speaking, or type instead.' : 'Type your answer, or press the microphone to speak.'}
                            />
                            <div className="iv-answer-bar">
                                <p>{isListening ? 'Your answer is sent after 5 seconds of silence.' : 'Press Enter to send.'}</p>
                                <button type="button" onClick={toggleListening} disabled={isLoading} className={`iv-mic ${isListening ? 'on' : ''}`} aria-pressed={isListening} aria-label={isListening ? 'Stop speaking' : 'Answer by voice'}>
                                    {isListening ? <FiMicOff /> : <FiMic />}
                                </button>
                                <button type="submit" disabled={isLoading || !userInput.trim()} className="iv-send" aria-label="Send answer">
                                    <FiArrowUp />
                                </button>
                            </div>
                        </form>
                    </main>

                    <aside ref={logRef} className="iv-log" aria-label="Conversation so far">
                        <h2>Conversation</h2>
                        {earlier.length === 0 && <p className="iv-log-empty">Questions and answers collect here as you go.</p>}
                        {earlier.map((msg, idx) => (
                            <motion.div key={idx} layout="position" className={`iv-line ${msg.role}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.36, ease: EASE }}>
                                <span>{msg.role === 'assistant' ? 'Sarah' : 'You'}</span>
                                <p>{msg.content}</p>
                            </motion.div>
                        ))}
                    </aside>
                </div>
            </div>
        );
    }

    if (step === 'evaluation' && evaluation) {
        const score = Number(evaluation.score) || 0;
        return (
            <div className="iv iv-report">
                <div className="iv-report-inner">
                    <motion.div className="iv-report-head" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: EASE }}>
                        <h2 className="page-title">Interview complete</h2>
                        <p>{jobRole}. {typeLabel}, {difficulty.toLowerCase()}, {formatTime(interviewTime)}.</p>
                    </motion.div>

                    <section className="iv-score" aria-label={`Score ${score} out of 100`}>
                        <div className="big-score"><CountUp value={score} duration={1.4} /> <small>of 100</small></div>
                        <VoiceWave mode="fixed" progress={score / 100} seed={jobRole + score} color="var(--primary)" restColor="#bccdf5" />
                    </section>

                    {evaluation.criteria && (
                        <section>
                            <h2>How you scored</h2>
                            <div className="iv-criteria">
                                {CRITERIA.map((item, i) => (
                                    <ScoreLine
                                        key={item.key}
                                        label={item.label}
                                        score={evaluation.criteria[item.key]?.score || 0}
                                        note={evaluation.criteria[item.key]?.feedback}
                                        delay={0.15 + i * 0.1}
                                    />
                                ))}
                            </div>
                        </section>
                    )}

                    {evaluation.feedback && (
                        <section>
                            <h2>Feedback</h2>
                            <p className="iv-feedback">{evaluation.feedback}</p>
                        </section>
                    )}

                    <div className="iv-lists">
                        {[
                            { title: 'What went well', items: evaluation.strengths, icon: <FiCheck />, tone: 'good' },
                            { title: 'What to work on', items: evaluation.improvements, icon: <FiArrowRight />, tone: 'next' },
                        ].map((list) => (list.items || []).length > 0 && (
                            <section key={list.title}>
                                <h2>{list.title}</h2>
                                <ul className={list.tone}>
                                    {list.items.map((item, i) => (
                                        <motion.li key={i} initial={{ opacity: 0, x: -10 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.4, delay: i * 0.08, ease: EASE }}>
                                            {list.icon}<span>{item}</span>
                                        </motion.li>
                                    ))}
                                </ul>
                            </section>
                        ))}
                    </div>

                    <button type="button" onClick={resetInterview} className="btn btn-primary btn-lg">Practise again</button>
                </div>
            </div>
        );
    }

    return (
        <Layout title="AI mock interview">
            <div className="fade-in">
                <div className="page-head">
                    <div>
                        <h2 className="page-title">Practise out loud</h2>
                        <p>Sarah, the AI interviewer, asks each question by voice, listens to your answer and scores you at the end.</p>
                    </div>
                </div>

                <div className="iv-setup">
                    <form onSubmit={startInterview} className="iv-form">
                        <div className="form-group">
                            <label htmlFor="iv-role">Target role</label>
                            <select id="iv-role" value={jobRole} onChange={(e) => setJobRole(e.target.value)} required>
                                {jobRoles.map((role) => <option key={role} value={role}>{role}</option>)}
                            </select>
                        </div>

                        <fieldset className="form-group">
                            <legend>Interview type</legend>
                            <div className="choice-row">
                                {INTERVIEW_TYPES.map((type) => (
                                    <button key={type.value} type="button" className="choice" aria-pressed={questionType === type.value} onClick={() => setQuestionType(type.value)}>{type.label}</button>
                                ))}
                            </div>
                        </fieldset>

                        <fieldset className="form-group">
                            <legend>Difficulty</legend>
                            <div className="choice-row">
                                {['Easy', 'Medium', 'Hard'].map((d) => (
                                    <button key={d} type="button" className="choice" aria-pressed={difficulty === d} onClick={() => setDifficulty(d)}>{d}</button>
                                ))}
                            </div>
                        </fieldset>

                        <div className="form-group">
                            <label htmlFor="iv-count">Number of questions: {questionCount}</label>
                            <input id="iv-count" type="range" min="3" max="10" value={questionCount} onChange={(e) => setQuestionCount(Number(e.target.value))} />
                            <div className="iv-range"><span>3, quick</span><span>10, full</span></div>
                        </div>

                        <div className="form-group">
                            <label htmlFor="resume-input">Resume (optional)</label>
                            <div className={`iv-drop ${isDraggingResume ? 'over' : ''}`}
                                onDragOver={(e) => { e.preventDefault(); setIsDraggingResume(true); }}
                                onDragLeave={() => setIsDraggingResume(false)}
                                onDrop={(e) => { e.preventDefault(); setIsDraggingResume(false); chooseResume(e.dataTransfer.files[0]); }}
                            >
                                <FiUpload aria-hidden="true" />
                                <span>{resume ? resume.name : 'Drop a PDF here, or choose one. Questions will follow your resume.'}</span>
                                {resume && (
                                    <button type="button" className="icon-btn" aria-label="Remove resume" onClick={() => setResume(null)}><FiX /></button>
                                )}
                                <label htmlFor="resume-input" className="btn btn-sm">{resume ? 'Change' : 'Choose PDF'}</label>
                                <input id="resume-input" type="file" accept="application/pdf" className="sr-only" onChange={(e) => { chooseResume(e.target.files[0]); e.target.value = ''; }} />
                            </div>
                        </div>

                        <button type="submit" disabled={isLoading} className="btn btn-primary btn-lg iv-start">
                            {isLoading ? (<><VoiceWave size="sm" bars={7} mode="thinking" color="#ffffff" restColor="#8fb0ff" /> Preparing your questions</>) : 'Start interview'}
                        </button>
                    </form>

                    <aside className="iv-check">
                        <h2>Check your microphone</h2>
                        <p>{isTestingMic ? 'Say a sentence. The bars should follow your voice.' : 'Make sure we can hear you before the first question.'}</p>
                        <VoiceWave size="md" mode={isTestingMic ? 'listening' : 'idle'} analyserRef={analyserRef} restColor="#bccdf5" />
                        <button type="button" className="btn btn-sm" onClick={toggleMicTest} disabled={isLoading}>{isTestingMic ? 'Stop test' : 'Test microphone'}</button>
                        <ul>
                            <li>The interview opens in full screen.</li>
                            <li>Your answer is sent after 5 seconds of silence.</li>
                            <li>You can type instead at any time.</li>
                        </ul>
                    </aside>
                </div>
            </div>
        </Layout>
    );
};

export default AIMockInterview;
