// eslint-disable-next-line no-unused-vars
import { motion, useReducedMotion } from 'framer-motion';

/** Text that arrives word by word. Give it a `key` when the text changes. */
const RevealText = ({ as = 'p', text = '', className, step = 0.028 }) => {
    const reduced = useReducedMotion();
    const Tag = as;
    if (reduced) return <Tag className={className}>{text}</Tag>;

    const words = text.split(/(\s+)/);
    const pace = Math.min(step, 1.6 / Math.max(1, words.length / 2));
    return (
        <Tag className={className}>
            <span className="sr-only">{text}</span>
            <span aria-hidden="true">
                {words.map((word, i) => (/^\s*$/.test(word) ? word : (
                    <motion.span
                        key={i}
                        style={{ display: 'inline-block' }}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.36, delay: (i / 2) * pace, ease: [0.22, 1, 0.36, 1] }}
                    >
                        {word}
                    </motion.span>
                )))}
            </span>
        </Tag>
    );
};

export default RevealText;
