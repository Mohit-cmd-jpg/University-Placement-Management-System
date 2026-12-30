import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { FiX } from 'react-icons/fi';

/** Dialog drawn over the whole page. Escape, the close button and the backdrop all close it. */
const Modal = ({ title, subtitle, wide = false, locked = false, onClose, actions, children }) => {
    const boxRef = useRef(null);
    const closeRef = useRef(onClose);
    const titleId = useId();

    useEffect(() => { closeRef.current = locked ? null : onClose; }, [onClose, locked]);

    useEffect(() => {
        const previous = document.activeElement;
        const box = boxRef.current;
        box?.focus();
        const scroll = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        const onKeyDown = (e) => {
            if (e.key === 'Escape') { closeRef.current?.(); return; }
            if (e.key !== 'Tab' || !box) return;
            const items = [...box.querySelectorAll('a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)')];
            if (!items.length) { e.preventDefault(); return; }
            const last = items[items.length - 1];
            if (e.shiftKey && (document.activeElement === items[0] || document.activeElement === box)) { e.preventDefault(); last.focus(); }
            else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); items[0].focus(); }
        };
        document.addEventListener('keydown', onKeyDown);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = scroll;
            previous?.focus?.();
        };
    }, []);

    return createPortal(
        <div className="modal-overlay" onMouseDown={(e) => { if (e.target === e.currentTarget && !locked) onClose(); }}>
            <div ref={boxRef} className={`modal ${wide ? 'modal-lg' : ''}`} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}>
                <div className="modal-head">
                    <div>
                        <h2 id={titleId}>{title}</h2>
                        {subtitle && <p>{subtitle}</p>}
                    </div>
                    {!locked && <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><FiX /></button>}
                </div>
                {children}
                {actions && <div className="modal-actions">{actions}</div>}
            </div>
        </div>,
        document.body,
    );
};

export default Modal;
