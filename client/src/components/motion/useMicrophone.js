import { useCallback, useEffect, useRef } from 'react';

const buffer = new Float32Array(1024);

/** Loudness of the microphone right now, from 0 to 1. */
export const readLevel = (analyser) => {
    if (!analyser) return 0;
    analyser.getFloatTimeDomainData(buffer);
    let sum = 0;
    for (let i = 0; i < buffer.length; i++) sum += buffer[i] * buffer[i];
    return Math.min(1, Math.pow(Math.sqrt(sum / buffer.length) * 7, 0.72));
};

/**
 * Measures a microphone stream so it can be drawn. The audio is only read for
 * its loudness: nothing is recorded, played back or sent anywhere.
 */
const useMicrophone = () => {
    const analyserRef = useRef(null);
    const contextRef = useRef(null);
    const streamRef = useRef(null);

    const release = useCallback(() => {
        streamRef.current?.getTracks().forEach((track) => track.stop());
        contextRef.current?.close().catch(() => {});
        streamRef.current = null;
        contextRef.current = null;
        analyserRef.current = null;
    }, []);

    const attach = useCallback((stream) => {
        release();
        streamRef.current = stream;
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            const context = new AudioContextClass();
            const analyser = context.createAnalyser();
            analyser.fftSize = buffer.length;
            context.createMediaStreamSource(stream).connect(analyser);
            context.resume().catch(() => {});
            contextRef.current = context;
            analyserRef.current = analyser;
        } catch (err) {
            // The interview still works without the drawing.
            console.warn('Microphone level unavailable:', err);
        }
    }, [release]);

    useEffect(() => release, [release]);

    return { analyserRef, attach, release };
};

export default useMicrophone;
