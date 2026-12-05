import { useNavigate } from "react-router-dom";

export function CtaSection({ user }) {
  const navigate = useNavigate();

  return (
    <section className="alt">
      <div className="wrap">
        <div className="cta">
          <h2>Your idea deserves the right team.</h2>
          <p>
            {user
              ? "Your profile is live. Keep it updated so matching projects and teammates find you."
              : "Create your profile in two minutes and meet your first teammates today."}
          </p>
          <button
            type="button"
            className="btn btn-p"
            onClick={() => navigate(user ? "/profile" : "/signup")}
          >
            {user ? "View My Profile" : "Get Started"}
          </button>
        </div>
      </div>
    </section>
  );
}
