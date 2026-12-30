// eslint-disable-next-line no-unused-vars
import { motion } from 'framer-motion';

/** Labelled score with a bar that fills. Scores under 55% use the attention colour. */
const ScoreLine = ({ label, score = 0, max = 20, note, delay = 0 }) => {
    const share = max > 0 ? Math.max(0, Math.min(1, score / max)) : 0;
    return (
        <div className="score-line">
            <div>
                <span>{label}</span>
                <span style={{ fontVariantNumeric: 'tabular-nums' }}>{score}/{max}</span>
            </div>
            <div className="meter">
                <motion.span
                    className={share < 0.55 ? 'low' : ''}
                    initial={{ width: 0 }}
                    whileInView={{ width: `${share * 100}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] }}
                />
            </div>
            {note && <p>{note}</p>}
        </div>
    );
};

export default ScoreLine;
