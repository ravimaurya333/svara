import { Link } from "react-router-dom";
import { Wind } from "lucide-react";
import { Card } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";

export function BreathingHero() {
  return (
    <Card className="breathing-hero animate-fade-up">
      <div className="breathing-hero__content">
        <Badge tone="sage">Mindful Pause</Badge>
        <h1 className="breathing-hero__title">Take a moment for yourself.</h1>
        <p className="breathing-hero__subtitle">
          Step away from the noise, soften your breath, and reconnect with the present moment.
        </p>

        <div className="breathing-hero__actions">
          <Link to="/breathe" className="btn-primary breathing-hero__cta">
            <Wind size={20} strokeWidth={1.75} aria-hidden="true" />
            <span>Start Breathing</span>
          </Link>
        </div>
      </div>

      <div className="breathing-hero__visual" aria-hidden="true">
        <div className="breathing-orb animate-breath">
          <div className="breathing-orb__inner">
            <Wind size={36} strokeWidth={1.5} />
          </div>
        </div>
      </div>
    </Card>
  );
}
