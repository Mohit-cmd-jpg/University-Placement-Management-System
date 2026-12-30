import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'framer-motion';

/** Number that counts from its previous value to the new one. */
const CountUp = ({ value = 0, duration = 1.1, decimals = 0 }) => {
    const ref = useRef(null);
    const from = useRef(0);
    const reduced = useReducedMotion();
    const target = Number(value) || 0;

    useEffect(() => {
        const show = (n) => { if (ref.current) ref.current.textContent = n.toFixed(decimals); };
        if (reduced) { show(target); return undefined; }
        const controls = animate(from.current, target, {
            duration,
            ease: [0.22, 1, 0.36, 1],
            onUpdate: (n) => { from.current = n; show(n); },
        });
        return () => controls.stop();
    }, [target, duration, decimals, reduced]);

    return <span ref={ref}>{(0).toFixed(decimals)}</span>;
};

export default CountUp;
