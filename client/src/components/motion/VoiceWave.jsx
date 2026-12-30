import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';
import { readLevel } from './useMicrophone';

/**
 * Row of rounded bars. Bars that have been "spoken" stand up in colour and the
 * rest wait as small dots.
 *
 * mode
 *   idle       dots only
 *   speaking   bars rise from the left up to `progressRef.current` (0 to 1)
 *   listening  each new bar is the microphone level at that moment
 *   thinking   a low ripple travels along the dots
 *   fixed      bars drawn once up to `progress`, used as a score strip
 *
 * With reduced motion the wave still shows speech, sound and waiting, because it
 * is the only sign of them, but nothing wobbles and the ripple is just a glow.
 */
const SIZES = {
    lg: { pitch: 15, width: 6, height: 72 },
    md: { pitch: 12, width: 5, height: 48 },
    sm: { pitch: 7, width: 3, height: 22 },
};

const hash = (text) => {
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
    return h >>> 0;
};

// Speech-like heights: short swells separated by near-silences.
const speechShape = (seed, count) => Array.from({ length: count }, (_, i) => {
    const noise = Math.abs(Math.sin((i + 1) * 12.9898 + (seed % 997)) * 43758.5453) % 1;
    const swell = 0.5 + 0.5 * Math.sin(i * 0.62 + (seed % 13));
    return Math.min(1, 0.14 + swell * 0.52 + noise * 0.36);
});

const VoiceWave = ({
    mode = 'idle',
    size = 'lg',
    seed = '',
    progress = 1,
    progressRef,
    analyserRef,
    color = 'var(--primary)',
    restColor = 'var(--primary-line)',
    bars,
    className = '',
}) => {
    const { pitch, width, height } = SIZES[size];
    const boxRef = useRef(null);
    const barRefs = useRef([]);
    const levels = useRef([]);
    const reduced = useReducedMotion();
    const [count, setCount] = useState(bars || 24);

    useEffect(() => {
        const box = boxRef.current;
        if (bars || !box) return undefined;
        // The observer can fire once more after the box has left the page.
        const measure = () => { if (box.clientWidth) setCount(Math.max(8, Math.floor(box.clientWidth / pitch))); };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(box);
        return () => observer.disconnect();
    }, [bars, pitch]);

    useEffect(() => {
        const mid = height / 2;
        const reach = mid - width / 2 - 1;
        const shape = speechShape(hash(seed), count);
        const still = mode === 'fixed' || mode === 'idle';
        const heard = [];
        let frame = 0;
        let lastSample = 0;

        levels.current.length = count;
        for (let i = 0; i < count; i++) levels.current[i] ??= 0;

        const target = (i, time) => {
            if (mode === 'fixed') return i < Math.round(progress * count) ? shape[i] : 0;
            if (mode === 'thinking') {
                // Longer rows get a wider, slower ripple so it reads the same at any size
                const spread = Math.max(2.4, count * 0.06);
                const distance = ((time / (900 + count * 16)) % 1.25) * (count + spread * 2) - spread - i;
                return Math.exp(-(distance * distance) / (2 * spread * spread)) * (reduced ? 0.1 : 0.62);
            }
            if (mode === 'speaking') {
                const head = (progressRef ? progressRef.current : progress) * count;
                if (i > head) return 0;
                if (reduced) return shape[i];
                const nearHead = Math.max(0, 1 - (head - i) / 7);
                return shape[i] * (0.86 + Math.sin(time / 130 + i * 0.9) * (0.08 + nearHead * 0.34));
            }
            if (mode === 'listening') return heard[i] ?? 0;
            return 0;
        };

        const draw = (time) => {
            if (mode === 'listening' && time - lastSample > 85) {
                lastSample = time;
                heard.push(Math.max(0.07, readLevel(analyserRef?.current)));
                if (heard.length > count) {
                    heard.shift();
                    // Bars move with their sound instead of re-growing in place.
                    levels.current.shift();
                    levels.current.push(0);
                }
            }
            for (let i = 0; i < count; i++) {
                const goal = target(i, time);
                const now = reduced && still ? goal : levels.current[i] + (goal - levels.current[i]) * 0.24;
                levels.current[i] = now;
                const bar = barRefs.current[i];
                if (!bar) continue;
                const half = Math.max(0.01, now * reach);
                bar.setAttribute('y1', (mid - half).toFixed(2));
                bar.setAttribute('y2', (mid + half).toFixed(2));
                bar.style.stroke = now > 0.045 ? color : restColor;
            }
        };

        const began = performance.now();
        const loop = (time) => {
            draw(time);
            // Settled strips stop drawing instead of holding a frame loop open.
            if (still && time - began > 1200) return;
            frame = requestAnimationFrame(loop);
        };

        if (reduced && still) {
            draw(performance.now());
            return undefined;
        }
        frame = requestAnimationFrame(loop);
        return () => cancelAnimationFrame(frame);
    }, [mode, count, seed, progress, reduced, color, restColor, height, width, progressRef, analyserRef]);

    return (
        <div ref={boxRef} className={className} style={{ width: bars ? bars * pitch : '100%', minWidth: 0 }} aria-hidden="true">
            <svg width={count * pitch} height={height} style={{ display: 'block', maxWidth: '100%' }}>
                {Array.from({ length: count }, (_, i) => (
                    <line
                        key={i}
                        ref={(el) => { barRefs.current[i] = el; }}
                        x1={i * pitch + pitch / 2}
                        x2={i * pitch + pitch / 2}
                        y1={height / 2}
                        y2={height / 2 + 0.01}
                        strokeWidth={width}
                        strokeLinecap="round"
                        style={{ stroke: restColor }}
                    />
                ))}
            </svg>
        </div>
    );
};

export default VoiceWave;
