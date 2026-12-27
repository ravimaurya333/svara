import "./Badge.css";

export function Badge({ children, tone = "neutral", className = "" }) {
  return (
    <span className={`svara-badge svara-badge--${tone} ${className}`.trim()}>
      {children}
    </span>
  );
}
