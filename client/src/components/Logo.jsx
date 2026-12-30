export default function Logo({ src, className = 'size-10' }) {
  if (src) return <img src={src} alt="Restaurant logo" className={`object-contain ${className}`} />;
  return (
    <svg viewBox="0 0 32 32" className={className} role="img" aria-label="Logo">
      <path d="M7 7h18L7 25h18" fill="none" stroke="#ea5212" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M11 16h10" stroke="#ea5212" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}
