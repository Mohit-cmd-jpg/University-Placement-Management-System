import { useEffect, useRef, useState } from 'react';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import VoiceWave from './VoiceWave';
import RevealText from './RevealText';
import ScoreLine from './ScoreLine';

const ROUNDS = [
    {
        question: 'How would you design rate limiting for a public API?',
        answer: 'I would start with a token bucket for each API key, kept in Redis, so short bursts pass but the average stays within the limit.',
        scores: [['Technical accuracy', 17], ['Communication', 15]],
        feedback: 'Clear structure. Next, say what happens when Redis is down.',
    },
    {
        question: 'Tell me about a time you disagreed with a teammate.',
        answer: 'We disagreed on the database for our capstone. I asked for one day, tested both with our real data, and we chose together.',
        scores: [['Communication', 18], ['Problem solving', 14]],
        feedback: 'Good story. Finish with what the project gained from it.',
    },
    {
        question: 'Why does adding an index make some writes slower?',
        answer: 'Every insert or update has to change the index as well as the table, so each extra index adds work to the write.',
        scores: [['Technical accuracy', 18], ['Confidence', 10]],
        feedback: 'Correct and short. Speak a little slower and add an example.',
    },
];

const PHASES = [
    { name: 'question', ms: 3000 },
    { name: 'answer', ms: 5200 },
    { name: 'feedback', ms: 4600 },
];

/** Sample interview that plays on a loop while it is on screen. */
const InterviewDemo = () => {
    const boxRef = useRef(null);
    const inView = useInView(boxRef, { amount: 0.35 });
    const reduced = useReducedMotion();
    const [tick, setTick] = useState(0);
    const [spoken, setSpoken] = useState(0);
    const progressRef = useRef(0);

    const round = ROUNDS[Math.floor(tick / PHASES.length) % ROUNDS.length];
    const phase = reduced ? PHASES[2] : PHASES[tick % PHASES.length];
    const words = round.answer.split(' ');
    const playing = inView && !reduced;

    useEffect(() => {
        if (!playing) return undefined;
        const startedAt = performance.now();
        const talkFor = phase.ms * 0.86;
        progressRef.current = 0;
        const timer = setInterval(() => {
            const elapsed = performance.now() - startedAt;
            progressRef.current = Math.min(1, elapsed / talkFor);
            if (phase.name === 'answer') setSpoken(progressRef.current);
            if (elapsed >= phase.ms) {
                clearInterval(timer);
                setSpoken(0);
                setTick((t) => t + 1);
            }
        }, 60);
        return () => clearInterval(timer);
    }, [playing, tick, phase]);

    const shownWords = phase.name === 'question' ? 0 : phase.name === 'answer' ? Math.ceil(spoken * words.length) : words.length;
    const status = { question: 'Interviewer is speaking', answer: 'Listening to the answer', feedback: 'Feedback' }[phase.name];

    return (
        <div className="demo" ref={boxRef}>
            <div className="demo-head">
                <span>Sample interview</span>
                <span>{status}</span>
            </div>
            <div className="demo-question">
                <RevealText key={round.question} as="p" text={round.question} step={0.06} />
            </div>
            <p className={`demo-answer ${shownWords ? 'on' : ''}`}>
                <span aria-hidden={shownWords < words.length}>{words.slice(0, shownWords).join(' ')}</span>
                <span className="demo-rest" aria-hidden="true"> {words.slice(shownWords).join(' ')}</span>
            </p>
            <VoiceWave
                size="md"
                mode={phase.name === 'feedback' ? 'fixed' : 'speaking'}
                seed={phase.name === 'question' ? round.question : round.answer}
                progress={1}
                progressRef={progressRef}
                color={phase.name === 'question' ? '#8fb0ff' : 'var(--primary)'}
                restColor="#cfdcfb"
            />
            <div className="demo-feedback">
                <AnimatePresence mode="wait">
                    {phase.name === 'feedback' && (
                        <motion.div key={round.feedback} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}>
                            <div className="demo-scores">
                                {round.scores.map(([label, score], i) => <ScoreLine key={label} label={label} score={score} delay={0.15 + i * 0.12} />)}
                            </div>
                            <p>{round.feedback}</p>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </div>
    );
};

export default InterviewDemo;
