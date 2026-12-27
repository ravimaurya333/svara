import { Link } from "react-router-dom";
import { ArrowRight, Sparkles } from "lucide-react";
import { Card } from "../../components/ui/Card";

export function CompanionPreview() {
  return (
    <Card variant="lavender" className="dashboard-card animate-fade-up">
      <div className="dashboard-card__header">
        <div className="dashboard-card__title-group">
          <span className="dashboard-card__icon dashboard-card__icon--surface" aria-hidden="true">
            <Sparkles size={18} strokeWidth={1.75} />
          </span>
          <h2 className="dashboard-card__title">AI Companion</h2>
        </div>
      </div>

      <p className="dashboard-card__description">
        A calm, empathetic space to express what is on your mind and gently untangle your thoughts.
      </p>

      <div className="dashboard-card__footer">
        <Link to="/companion" className="btn-secondary">
          <span>Visit Companion</span>
          <ArrowRight size={16} strokeWidth={1.75} aria-hidden="true" />
        </Link>
      </div>
    </Card>
  );
}
