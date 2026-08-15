import React from "react";
import withAuth from "../utils/withAuth";
import { useNavigate } from "react-router-dom";
import { IconButton, TextField } from "@mui/material";
import RestoreIcon from "@mui/icons-material/Restore";
import Button from "@mui/material/Button";
import { AuthContext } from "../contexts/AuthContext";

import "../styles/Home.css";

function Home() {
  let navigate = useNavigate();
  const [meetingCode, setMeetingCode] = React.useState("");
  const { addToUserHistory } = React.useContext(AuthContext);

  function logout() {
    const token = localStorage.getItem("token");

    fetch(`${import.meta.env.VITE_API_URL}/api/users/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    }).finally(() => {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      navigate("/auth");
    });
  }

  let handleJoinVideoCall = async () => {
    const code = meetingCode.trim();
    if (!code) return;

    try {
      await addToUserHistory(code);
    } catch (err) {
      console.error("Failed to save meeting history", err);
    }

    navigate(`/${code}`);
  };

  return (
    <>
      <div className="homeContainer">
        <div className="navBar">
          <div className="navLogo">
            <h1>MELYA</h1>
          </div>
          <div className="navField">
            <div
              style={{ display: "flex", alignItems: "center" }}
              onClick={() => {
                navigate("/history");
              }}
            >
              <IconButton>
                <RestoreIcon style={{ color: "white" }} />
              </IconButton>
              <p>History</p>
            </div>
            <p style={{ marginLeft: "1rem" }} onClick={logout}>
              Logout
            </p>
          </div>
        </div>

        <div className="meetContainer">
          <div className="leftPanel">
            <div>
              <h2>Let&apos;s meet, effortlessly</h2>
              <p>Fast, secure, and distraction-free video conversations.</p>
              <div style={{ display: "flex", gap: "1rem", marginTop: "1rem" }}>
                <TextField
                  className="meetingCodeInput"
                  label="Meeting Code"
                  variant="outlined"
                  value={meetingCode}
                  onChange={(e) => setMeetingCode(e.target.value)}
                />
                <Button
                  className="clickButton"
                  variant="contained"
                  onClick={handleJoinVideoCall}
                >
                  Join Call
                </Button>
              </div>
            </div>
          </div>
          <div className="rightPanel">
            <img src="/logo3.png" alt="Phone image" />
          </div>
        </div>
      </div>
    </>
  );
}

export default withAuth(Home);
