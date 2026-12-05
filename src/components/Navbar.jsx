import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Icon } from "./Icon";

export function Navbar({ user, onLogout }) {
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
            <b>
              <Icon name="users" />
            </b>
            TeamUp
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
              Explore Projects
            </a>
            <a href="/#teammates" onClick={(e) => handleSectionClick(e, "teammates")}>
              Find Teammates
            </a>
            <a href="/#how" onClick={(e) => handleSectionClick(e, "how")}>
              How It Works
            </a>

            {user ? (
              <>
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
