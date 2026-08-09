import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
import "../App.css";

export default function LandingPage() {
  const navigate = useNavigate();
  return (
    <div className="landingPageContainer">
      <nav>
        <div className="navHeader">
          <img src="/Logo.png" alt="Logo" className="logoIcon" />
          <h2>MELYA</h2>
        </div>
        <div className="navList">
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
