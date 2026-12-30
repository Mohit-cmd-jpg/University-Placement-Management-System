const Logo = ({ size = 28, withName = true }) => (
    <>
        <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
            <rect width="28" height="28" rx="7" fill="#1d4ed8" />
            <path d="M7 19v-5M14 19V9M21 19v-8" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" />
        </svg>
        {withName && <span>UniPlacements</span>}
    </>
);

export default Logo;
