import "./Card.css";

export function Card({
  children,
  variant = "default",
  className = "",
  as: Component = "section",
  ...props
}) {
  return (
    <Component className={`svara-card svara-card--${variant} ${className}`.trim()} {...props}>
      {children}
    </Component>
  );
}
