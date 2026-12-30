import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

/** Releases `text` a few words at a time while `active` is true. */
const useStreamedText = (text, active, onStep) => {
    const reduced = useReducedMotion();
    const streaming = active && !reduced;
    const [shown, setShown] = useState(streaming ? 0 : text.length);

    useEffect(() => {
        if (!streaming) { setShown(text.length); return undefined; }
        const stops = [...text.matchAll(/\s+/g)].map((m) => m.index + m[0].length).concat(text.length);
        const perTick = Math.max(1, Math.ceil(stops.length / 90));
        let i = 0;
        const timer = setInterval(() => {
            i = Math.min(stops.length - 1, i + perTick);
            setShown(stops[i]);
            onStep?.();
            if (i >= stops.length - 1) clearInterval(timer);
        }, 32);
        return () => clearInterval(timer);
        // onStep only scrolls the page, so a new function must not restart the text.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [text, streaming]);

    return { visible: text.slice(0, shown), done: shown >= text.length };
};

export default useStreamedText;
