import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { CollabULogo } from "./CollabULogo";
import { Icon } from "./Icon";

export function Navbar({ user, notificationCount, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const closeMenu = () => setMenuOpen(false);

  const handleSectionClick = (event, sectionId) => {
    event.preventDefault();
    closeMenu();
    if (location.pathname !== "/") {
      navigate(`/#${sectionId}`);
      return;
    }
    const target = document.getElementById(sectionId);
    if (target) {
      target.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <header>
      <div className="wrap">
        <nav>
          <Link className="logo" to="/" onClick={closeMenu}>
            <CollabULogo />
          </Link>

          <button
            type="button"
            className="burger"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <Icon name="menu" />
          </button>

          <div className={`links ${menuOpen ? "open" : ""}`}>
            <a href="/#home" onClick={(e) => handleSectionClick(e, "home")}>
              Home
            </a>
            <a href="/#projects" onClick={(e) => handleSectionClick(e, "projects")}>
              Projects
            </a>
            <a href="/#teammates" onClick={(e) => handleSectionClick(e, "teammates")}>
              Teammates
            </a>
            <Link className="nav-link" to="/start-project" onClick={closeMenu}>
              Start a Project
            </Link>

            {user ? (
              <>
                <Link className="nav-link" to="/my-projects" onClick={closeMenu}>
                  My Projects
                  {notificationCount > 0 && (
                    <span className="nav-badge">{notificationCount}</span>
                  )}
                </Link>
                <Link className="user-pill" to="/profile" onClick={closeMenu}>
                  <Icon name="user" />
                  {user.name}
                </Link>
                <button
                  type="button"
                  className="nav-link"
                  onClick={() => {
                    closeMenu();
                    onLogout();
                  }}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link className="nav-link" to="/login" onClick={closeMenu}>
                  Log in
                </Link>
                <Link className="btn btn-p nav-cta" to="/signup" onClick={closeMenu}>
                  Get Started
                </Link>
              </>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}
