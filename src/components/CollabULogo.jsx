export function CollabULogo() {
  return (
    <span className="collabu-logo" aria-label="CollabU">
      <span className="collabu-word">colla</span>
      <svg
        className="collabu-mark"
        viewBox="0 0 32 42"
        width="25"
        height="33"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="collabu-mark-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#8A6BFF" />
            <stop offset="100%" stopColor="#5D2BFF" />
          </linearGradient>
        </defs>
        <path
          d="M5.5 3V27.5A10 10 0 0 0 25.5 27.5V19"
          fill="none"
          stroke="url(#collabu-mark-grad)"
          strokeWidth="5.2"
          strokeLinecap="butt"
        />
        <circle
          cx="13.8"
          cy="14.5"
          r="6.6"
          fill="none"
          stroke="url(#collabu-mark-grad)"
          strokeWidth="5"
        />
      </svg>
    </span>
  );
}
