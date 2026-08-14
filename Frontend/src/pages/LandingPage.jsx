import { useState } from "react";
import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import "../App.css";

export default function LandingPage() {
  const navigate = useNavigate();
  const [navOpen, setNavOpen] = useState(false);

  const closeNav = () => setNavOpen(false);

  return (
    <div className="landingPageContainer">
      <nav>
        <div className="navHeader">
          <img src="/Logo.png" alt="Logo" className="logoIcon" />
          <h2>MELYA</h2>
        </div>
        <button
          className={`navToggle ${navOpen ? "open" : ""}`}
          onClick={() => setNavOpen(!navOpen)}
          aria-label="Toggle menu"
        >
          <span></span>
          <span></span>
          <span></span>
        </button>

        <div className={`navList ${navOpen ? "open" : ""}`}>
          <p
            onClick={() => {
              navigate("/sdkhuddskj");
            }}
          >
            Join as Guest
          </p>
          <p
            onClick={() => {
              navigate("/auth");
            }}
          >
            Register
          </p>
          <div role="button" className="loginButton">
            <p
              onClick={() => {
                navigate("/auth");
              }}
            >
              Login
            </p>
          </div>
        </div>
      </nav>
      <div className="landingPageContent">
        <div className="landingPageText">
          <h1>Connect with your loved ones</h1>
          <p>Cover a distance by MELYA</p>
          <div role="button">
            <Link to={"/auth"}>Get Started</Link>
          </div>
        </div>
        <div className="landingPageImage">
          <img src="/mobile.png" alt="Landing Page" />
        </div>
      </div>
    </div>
  );
}
