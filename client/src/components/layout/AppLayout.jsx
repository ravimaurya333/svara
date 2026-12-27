import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { Home, LogOut, Sparkles, User, Wind } from "lucide-react";
import { useAuth } from "../../context/useAuth";
import { checkApiHealth } from "../../services/api";
import "./AppLayout.css";

const NAV_ITEMS = [
  { to: "/", label: "Home", icon: Home, end: true },
  { to: "/companion", label: "Companion", icon: Sparkles },
  { to: "/profile", label: "Profile", icon: User },
];

export function AppLayout() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [apiStatus, setApiStatus] = useState({
    state: "checking",
    label: "Connecting...",
  });

  async function handleLogout() {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  useEffect(() => {
    let isMounted = true;

    checkApiHealth()
      .then((data) => {
        if (!isMounted) return;
        setApiStatus({
          state: "online",
          label: data?.message || "SVARA API is running",
        });
      })
      .catch(() => {
        if (!isMounted) return;
        setApiStatus({
          state: "offline",
          label: "Backend offline",
        });
      });

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>

      <header className="app-header">
        <div className="app-header__inner">
          <NavLink to="/" className="app-brand" aria-label="SVARA Home">
            <span className="app-brand__mark" aria-hidden="true">
              <Wind size={18} strokeWidth={1.75} />
            </span>
            <span className="app-brand__text">
              <span className="app-brand__name">SVARA</span>
              <span className="app-brand__tagline">Find your moment of calm.</span>
            </span>
          </NavLink>

          <nav className="app-nav app-nav--desktop" aria-label="Primary navigation">
            {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  `app-nav__link ${isActive ? "app-nav__link--active" : ""}`
                }
              >
                <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                <span>{label}</span>
              </NavLink>
            ))}

            <button
              type="button"
              className="app-nav__logout"
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>{isLoggingOut ? "Signing out..." : "Sign out"}</span>
            </button>
          </nav>
        </div>
      </header>

      <main id="main-content" className="app-main">
        <div className="app-main__inner">
          <Outlet />
        </div>
      </main>

      <footer className="app-footer">
        <div className="app-footer__inner">
          <p className="app-footer__copy">SVARA — A space to pause, express and reconnect.</p>
          <div className="app-status" role="status" aria-live="polite">
            <span
              className={`app-status__dot app-status__dot--${apiStatus.state}`}
              aria-hidden="true"
            />
            <span className="app-status__text">{apiStatus.label}</span>
          </div>
        </div>
      </footer>

      <nav className="app-nav app-nav--mobile" aria-label="Mobile navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `app-mobile-link ${isActive ? "app-mobile-link--active" : ""}`
            }
          >
            <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
