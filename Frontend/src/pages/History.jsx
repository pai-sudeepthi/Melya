import React, { useEffect, useState } from "react";
import { AuthContext } from "../contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import CardActions from "@mui/material/CardActions";
import Button from "@mui/material/Button";
import Typography from "@mui/material/Typography";
import IconButton from "@mui/material/IconButton";
import HomeIcon from "@mui/icons-material/Home";

import "../styles/Home.css";

export default function History() {
  const { getHistoryOfUser } = React.useContext(AuthContext);
  const [meetings, setMeetings] = useState([]);
  const routeTo = useNavigate();

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const history = await getHistoryOfUser();
        setMeetings(history);
      } catch {
        //implement snackbar
      }
    };

    fetchHistory();
  }, []);

  let formatDate = (dateString) => {
    const date = new Date(dateString);
    const day = date.getDate().toString().padStart(2, "0");
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const year = date.getFullYear();
    const hours = date.getHours().toString().padStart(2, "0");
    const minutes = date.getMinutes().toString().padStart(2, "0");
    return `${day}-${month}-${year} ${hours}:${minutes}`;
  };

  function logout() {
    const token = localStorage.getItem("token");

    fetch(`${import.meta.env.VITE_API_URL}/api/users/logout`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    }).finally(() => {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      routeTo("/auth");
    });
  }

  return (
    <div className="historyContainer">
      <div className="navBar">
        <div className="navLogo">
          <h1>MELYA</h1>
        </div>
        <div className="navField">
          <div
            style={{ display: "flex", alignItems: "center" }}
            onClick={() => {
              routeTo("/home");
            }}
          >
            <IconButton>
              <HomeIcon style={{ color: "white" }} />
            </IconButton>
            <p>Home</p>
          </div>
          <p style={{ marginLeft: "1rem" }} onClick={logout}>
            Logout
          </p>
        </div>
      </div>
      <div className="historyBody" style={{ backgroundColor: "#0f172a" }}>
        <h1>Meeting History</h1>
        {meetings.length !== 0 ? (
          meetings.map((code) => {
            return (
              <Card key={code._id} className="cardContainer" variant="outlined">
                <CardContent>
                  <Typography>Meeting Code : {code.meetingCode}</Typography>
                  <Typography>Date : {formatDate(code.date)}</Typography>
                </CardContent>
              </Card>
            );
          })
        ) : (
          <p
            style={{
              textAlign: "center",
              fontSize: "1.5rem",
              marginTop: "2rem",
              height: "66vh",
            }}
          >
            No meetings found
          </p>
        )}
        <div className="footerDiv">
          <p
            style={{
              height: "50px",
              marginTop: "2rem",
            }}
          ></p>
        </div>
      </div>
    </div>
  );
}
