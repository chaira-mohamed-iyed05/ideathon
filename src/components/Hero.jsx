import { Link } from "react-router-dom";
import { Icon } from "./Icon";

export function Hero() {
  return (
    <div className="hero" id="home">
      <div className="wrap">
        <div>
          <div className="tag">
            <Icon name="spark" />
            Your idea deserves the right team.
          </div>
          <h1>Great Ideas Need Great Teams.</h1>
          <p>
            Propose a project, discover ideas looking for teammates, and build a balanced
            squad to bring your idea to life.
          </p>
          <div className="ctas">
            <Link to="/start-project" className="btn btn-p">
              <Icon name="bulb" />
              Start a Project
            </Link>
            <a href="#projects" className="btn btn-g">
              <Icon name="search" />
              Explore Projects
            </a>
          </div>
        </div>

        <div className="mcard" aria-label="Example teammate match">
          <div className="mrow">
            <div className="av">SL</div>
            <div>
              <b>Sara L.</b>
              <br />
              <small>AI &amp; Machine Learning · Batna</small>
            </div>
            <div className="ring">
              <span>92%</span>
            </div>
          </div>
          <p className="mcard-desc">
            Matches your project “Smart Campus Assistant” on skills, interests and
            availability.
          </p>
          <div className="chips">
            <span className="chip">Python</span>
            <span className="chip">NLP</span>
            <span className="chip">10 h / week</span>
            <span className="chip">Hackathons</span>
          </div>
        </div>
      </div>
    </div>
  );
}
