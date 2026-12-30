import { useState, useRef, useEffect, useCallback } from 'react';
import { FiArrowUp } from 'react-icons/fi';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
// eslint-disable-next-line no-unused-vars
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import Layout from '../components/Layout';
import VoiceWave from '../components/motion/VoiceWave';
import useStreamedText from '../components/motion/useStreamedText';
import api from '../services/api';
import '../styles/chat.css';

const SUGGESTIONS = {
    student: [
        'How can I raise my resume score?',
        'Which skills am I missing for my target role?',
        'How am I doing in mock tests?',
    ],
    admin: [
        'How many students are placed so far?',
        'Which skills do most students lack?',
        'What is the average resume score?',
    ],
};

const EASE = [0.22, 1, 0.36, 1];

const markdownComponents = {
    a: ({ href, title, children }) => <a href={href} title={title} target="_blank" rel="noopener noreferrer">{children}</a>,
};

const Reply = ({ content, isNew, onStep }) => {
    const { visible, done } = useStreamedText(content, isNew, onStep);
    return (
        <div className={`markdown-body ${done ? '' : 'chat-writing'}`} aria-busy={!done}>
            <ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{visible}</ReactMarkdown>
        </div>
    );
};

const AIChat = () => {
    const { user } = useAuth();
    const isAdmin = user?.role === 'admin';
    const firstName = user?.name?.split(' ')[0] || '';
    const [messages, setMessages] = useState([
        {
            role: 'assistant',
            content: `Hello ${firstName}! I am your AI Placement Assistant. Ask me anything about your analytics, resume, or how to improve your chances.`,
        }
    ]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const scrollRef = useRef(null);
    const inputRef = useRef(null);
    const followRef = useRef(true);

    const scrollToBottom = useCallback((behavior = 'smooth') => {
        const box = scrollRef.current;
        if (box && followRef.current) box.scrollTo({ top: box.scrollHeight, behavior });
    }, []);

    // Stop following the reply when the reader scrolls up
    const handleScroll = () => {
        const box = scrollRef.current;
        followRef.current = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
    };

    useEffect(() => { scrollToBottom(); }, [messages, isLoading, scrollToBottom]);

    useEffect(() => {
        if (isAdmin) {
            setMessages([
                {
                    role: 'assistant',
                    content: `Hello Admin ${firstName}. I'm your AI Director. Ask me for data-driven insights about university placements, student averages, and performance metrics.`,
                }
            ]);
        }
    }, [isAdmin, firstName]);

    const ask = async (text) => {
        const userMessage = text.trim();
        if (!userMessage || isLoading) return;

        setInput('');
        followRef.current = true;

        const newMessages = [...messages, { role: 'user', content: userMessage }];
        setMessages(newMessages);
        setIsLoading(true);

        try {
            // Include recent context
            const chatHistory = newMessages.slice(-5).map(({ role, content }) => ({ role, content }));

            const response = await api.post('/insights/chat', {
                message: userMessage,
                chatHistory
            });

            setMessages([...newMessages, { role: 'assistant', content: response.data.reply, isNew: true }]);
        } catch (error) {
            console.error('Chat Error:', error);
            setMessages([...newMessages, { role: 'assistant', content: 'Sorry, I am having trouble connecting to my servers right now. Please try again later.', isNew: true }]);
        } finally {
            setIsLoading(false);
            inputRef.current?.focus();
        }
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        ask(input);
    };

    const suggestions = SUGGESTIONS[isAdmin ? 'admin' : 'student'];
    const showSuggestions = messages.length === 1 && !isLoading;

    return (
        <Layout title="AI assistant">
            <div className="chat">
                <div className="chat-scroll" ref={scrollRef} onScroll={handleScroll}>
                    <div className="chat-thread" role="log" aria-label="Conversation">
                        {messages.map((msg, idx) => (
                            <motion.div
                                key={`${msg.role}-${idx}`}
                                className={`chat-row ${msg.role}`}
                                initial={{ opacity: 0, y: 14, scale: msg.role === 'user' ? 0.97 : 1 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                transition={{ duration: 0.36, ease: EASE }}
                            >
                                {msg.role === 'user'
                                    ? <p className="chat-bubble">{msg.content}</p>
                                    : <Reply content={String(msg.content ?? '')} isNew={!!msg.isNew} onStep={() => scrollToBottom('auto')} />}
                            </motion.div>
                        ))}

                        <AnimatePresence>
                            {isLoading && (
                                <motion.div
                                    className="chat-thinking"
                                    role="status"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, transition: { duration: 0.12 } }}
                                    transition={{ duration: 0.3, delay: 0.12, ease: EASE }}
                                >
                                    <VoiceWave size="sm" bars={14} mode="thinking" />
                                    <span>{isAdmin ? 'Reading placement data' : 'Reading your profile and results'}</span>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {showSuggestions && (
                            <div className="chat-suggestions">
                                {suggestions.map((text, i) => (
                                    <motion.button
                                        key={text}
                                        type="button"
                                        onClick={() => ask(text)}
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ duration: 0.36, delay: 0.18 + i * 0.07, ease: EASE }}
                                    >
                                        {text}
                                    </motion.button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="chat-form">
                    <label htmlFor="chat-input" className="sr-only">Message</label>
                    <input
                        id="chat-input"
                        ref={inputRef}
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={isAdmin ? 'Ask about placements, students or jobs' : 'Ask about your resume, tests or applications'}
                        autoComplete="off"
                    />
                    <button type="submit" disabled={!input.trim() || isLoading} aria-label="Send message">
                        <FiArrowUp />
                    </button>
                </form>
            </div>
        </Layout>
    );
};

export default AIChat;
