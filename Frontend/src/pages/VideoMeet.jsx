import React, { useEffect, useRef, useState } from "react";
import { TextField, Button, IconButton, Badge } from "@mui/material";
import VideocamIcon from "@mui/icons-material/Videocam";
import VideocamOffIcon from "@mui/icons-material/VideocamOff";
import CallEndIcon from "@mui/icons-material/CallEnd";
import MicIcon from "@mui/icons-material/Mic";
import MicOffIcon from "@mui/icons-material/MicOff";
import ScreenShareIcon from "@mui/icons-material/ScreenShare";
import StopScreenShare from "@mui/icons-material/StopScreenShare";
import ChatIcon from "@mui/icons-material/Chat";
import io from "socket.io-client";
import { useNavigate } from "react-router-dom";

import styles from "../styles/VideoMeet.module.css";
import { ClassNames } from "@emotion/react";

const server_url = `${import.meta.env.VITE_API_URL}`;

let connections = {};
let pendingCandidates = {};
let makingOffer = {};
let negotiationNeeded = {};

const peerConfigConnections = {
  iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

export default function VideoMeet() {
  let socketRef = useRef();
  let socketIDRef = useRef();
  let localVideoRef = useRef();

  let [videoAvailable, setVideoAvailable] = useState(true);
  let [audioAvailable, setAudioAvailable] = useState(true);
  let [video, setVideo] = useState(false);
  let [audio, setAudio] = useState();
  let [screen, setScreen] = useState();
  let [showModel, setShowModel] = useState();
  let [screenAvailable, setScreenAvailable] = useState();
  let [messages, setMessages] = useState([]);
  let [message, setMessage] = useState("");
  let [newMessages, setNewMessages] = useState(0);
  let [askForUsername, setAskForUsername] = useState(true);
  let [username, setUsername] = useState("");

  const videoRef = useRef([]);
  let [videos, setVideos] = useState([]);
  let [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 767px)");
    const handleChange = (e) => setIsMobile(e.matches);
    mql.addEventListener("change", handleChange);
    setIsMobile(mql.matches);
    return () => mql.removeEventListener("change", handleChange);
  }, []);

  let showModelRef = useRef(showModel);

  useEffect(() => {
    showModelRef.current = showModel;
  }, [showModel]);

  let isChrome = () => {
    const userAgent = navigator.userAgent.toLowerCase();
    return (
      /chrome|chromium|crios/.test(userAgent) &&
      !/edge|edg|opr\//.test(userAgent)
    );
  };

  let stopStreamTracks = (stream) => {
    if (!stream) return;
    stream.getTracks().forEach((track) => track.stop());
  };

  let cleanupPeerConnection = (id) => {
    if (connections[id]) {
      connections[id].close();
      delete connections[id];
    }
    delete pendingCandidates[id];
    delete negotiationNeeded[id];
    delete makingOffer[id];
  };

  let cleanupCallSession = () => {
    Object.keys(connections).forEach((id) => cleanupPeerConnection(id));
    setVideos([]);
    setMessages([]);
    setNewMessages(0);

    if (localVideoRef.current && localVideoRef.current.srcObject) {
      stopStreamTracks(localVideoRef.current.srcObject);
      localVideoRef.current.srcObject = null;
    }

    if (window.localStream) {
      stopStreamTracks(window.localStream);
      window.localStream = null;
    }

    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      cleanupCallSession();
    };
  }, []);

  const getPermissions = async () => {
    try {
      const videoPermission = await navigator.mediaDevices.getUserMedia({
        video: true,
      });

      if (videoPermission) setVideoAvailable(true);
      else setVideoAvailable(false);

      const AudioPermission = await navigator.mediaDevices.getUserMedia({
        audio: true,
      });

      if (AudioPermission) setAudioAvailable(true);
      else setAudioAvailable(false);

      if (navigator.mediaDevices.getDisplayMedia) setScreenAvailable(true);
      else setScreenAvailable(false);

      if (videoAvailable || audioAvailable) {
        const userMediaStream = await navigator.mediaDevices.getUserMedia({
          video: videoAvailable,
          audio: audioAvailable,
        });

        if (userMediaStream) {
          window.localStream = userMediaStream;
          if (localVideoRef.current) {
            localVideoRef.current.srcObject = userMediaStream;
          }
        }
      }
    } catch (err) {
      console.log(err);
    }
  };

  useEffect(() => {
    getPermissions();
  }, []);

  //Helper function
  let addStreamToConnection = (pc, stream) => {
    const existingTracks = pc.getSenders().map((sender) => sender.track);
    stream.getTracks().forEach((track) => {
      if (!existingTracks.includes(track)) {
        pc.addTrack(track, stream);
      }
    });
  };

  let getUserMediaSuccess = (stream) => {
    try {
      window.localStream.getTracks().forEach((track) => track.stop());
    } catch (e) {
      console.log(e);
    }

    window.localStream = stream;
    localVideoRef.current.srcObject = stream;

    for (let id in connections) {
      if (id === socketIDRef.current) continue;

      addStreamToConnection(connections[id], window.localStream);
      renegotiate(id);
    }

    stream.getTracks().forEach(
      (track) =>
        (track.onended = () => {
          setAudio(false);
          setVideo(false);

          try {
            let tracks = localVideoRef.current.srcObject.getTracks();
            tracks.forEach((track) => track.stop());
          } catch (e) {
            console.log(e);
          }

          //TODO BlackSilence
          let blackSilence = (...args) =>
            new MediaStream([black(...args), silence()]);
          window.localStream = blackSilence();
          localVideoRef.current.srcObject = window.localStream;

          for (let id in connections) {
            addStreamToConnection(connections[id], window.localStream);
            renegotiate(id);
          }
        }),
    );
  };

  let silence = () => {
    let ctx = new AudioContext();
    let oscillator = ctx.createOscillator();

    let dst = oscillator.connect(ctx.createMediaStreamDestination());

    oscillator.start();
    ctx.resume();

    return Object.assign(dst.stream.getAudioTracks()[0], { enabled: false });
  };

  let black = ({ width = 640, height = 480 } = {}) => {
    let canvas = Object.assign(document.createElement("canvas"), {
      width,
      height,
    });

    canvas.getContext("2d").fillRect(0, 0, width, height);
    let stream = canvas.captureStream();

    return Object.assign(stream.getVideoTracks()[0], { enabled: false });
  };

  let getUserMedia = () => {
    if ((video && videoAvailable) || (audio && audioAvailable)) {
      navigator.mediaDevices
        .getUserMedia({ video: video, audio: audio })
        .then(getUserMediaSuccess)
        .then((stream) => {})
        .catch((e) => console.log(e));
    } else {
      try {
        let tracks = localVideoRef.current.srcObject.getTracks();
        tracks.forEach((track) => track.stop());
      } catch (e) {
        console.log(e);
      }
    }
  };

  useEffect(() => {
    if (video !== undefined && audio !== undefined) {
      getUserMedia();
    }
  }, [audio, video]);

  //Helper function
  let renegotiate = (id) => {
    if (!connections[id]) return;
    if (connections[id].signalingState !== "stable") {
      negotiationNeeded[id] = true;
      return;
    }
    makingOffer[id] = true;
    connections[id]
      .createOffer()
      .then((description) => connections[id].setLocalDescription(description))
      .then(() => {
        socketRef.current.emit(
          "signal",
          id,
          JSON.stringify({ sdp: connections[id].localDescription }),
        );
      })
      .catch((e) => console.log(e))
      .finally(() => {
        makingOffer[id] = false;
      });
  };

  //Helper function
  let isPolite = (fromId) => {
    return socketIDRef.current < fromId;
  };

  let gotMessageFromServer = (fromId, message) => {
    let signal = JSON.parse(message);

    if (fromId !== socketIDRef.current) {
      if (signal.sdp) {
        const description = signal.sdp;
        const pc = connections[fromId];
        const offerCollision =
          description.type === "offer" &&
          (makingOffer[fromId] || pc.signalingState !== "stable");

        const polite = isPolite(fromId);
        const ignoreOffer = !polite && offerCollision;

        if (ignoreOffer) {
          return;
        }

        (offerCollision
          ? pc.setLocalDescription({ type: "rollback" })
          : Promise.resolve()
        )
          .then(() =>
            pc.setRemoteDescription(new RTCSessionDescription(description)),
          )
          .then(() => {
            if (pendingCandidates[fromId]) {
              pendingCandidates[fromId].forEach((candidate) => {
                pc.addIceCandidate(candidate).catch((e) => console.log(e));
              });
              pendingCandidates[fromId] = [];
            }

            if (description.type === "offer") {
              return pc.createAnswer().then((answer) =>
                pc.setLocalDescription(answer).then(() => {
                  socketRef.current.emit(
                    "signal",
                    fromId,
                    JSON.stringify({ sdp: pc.localDescription }),
                  );
                }),
              );
            } else if (
              description.type === "answer" &&
              negotiationNeeded[fromId]
            ) {
              negotiationNeeded[fromId] = false;
              renegotiate(fromId);
            }
          })
          .catch((e) => console.log(e));
      }

      if (signal.ice) {
        const candidate = new RTCIceCandidate(signal.ice);
        if (
          connections[fromId].remoteDescription &&
          connections[fromId].remoteDescription.type
        ) {
          connections[fromId]
            .addIceCandidate(candidate)
            .catch((e) => console.log(e));
        } else {
          if (!pendingCandidates[fromId]) pendingCandidates[fromId] = [];
          pendingCandidates[fromId].push(candidate);
        }
      }
    }
  };

  let addMessage = (data, sender, socketIdSender) => {
    setMessages((prevMessages) => [
      ...prevMessages,
      { sender: sender, data: data },
    ]);

    if (socketIdSender !== socketIDRef.current && !showModelRef.current) {
      setNewMessages((prevMessages) => prevMessages + 1);
    }
  };

  let connectToSocketServer = () => {
    socketRef.current = io.connect(server_url);
    socketRef.current.on("signal", gotMessageFromServer);
    socketRef.current.on("connect", () => {
      socketRef.current.emit("join-call", window.location.href);
      socketIDRef.current = socketRef.current.id;
      socketRef.current.on("chat-message", addMessage);

      socketRef.current.on("user-left", (id) => {
        if (connections[id]) {
          const peerStream = connections[id].getRemoteStreams?.()[0];
          if (peerStream) {
            stopStreamTracks(peerStream);
          }
          connections[id].close();
          delete connections[id];
        }
        delete pendingCandidates[id];
        delete negotiationNeeded[id];
        delete makingOffer[id];
        setVideos((videos) => {
          const removedVideo = videos.find((video) => video.socketId === id);
          if (removedVideo && removedVideo.stream) {
            stopStreamTracks(removedVideo.stream);
          }
          return videos.filter((video) => video.socketId !== id);
        });
      });

      socketRef.current.on("user-joined", (id, clients) => {
        clients.forEach((socketListId) => {
          if (socketListId === socketIDRef.current) return; // don't connect to yourself
          if (connections[socketListId]) return;
          connections[socketListId] = new RTCPeerConnection(
            peerConfigConnections,
          );

          connections[socketListId].onicecandidate = (event) => {
            if (event.candidate !== null) {
              socketRef.current.emit(
                "signal",
                socketListId,
                JSON.stringify({ ice: event.candidate }),
              );
            }
          };

          connections[socketListId].ontrack = (event) => {
            setVideos((videos) => {
              const others = videos.filter(
                (video) => video.socketId !== socketListId,
              );
              const updatedVideos = [
                ...others,
                {
                  socketId: socketListId,
                  stream: event.streams[0],
                  autoPlay: true,
                  playsinline: true,
                },
              ];
              videoRef.current = updatedVideos;
              return updatedVideos;
            });
          };

          if (window.localStream !== undefined && window.localStream !== null) {
            addStreamToConnection(
              connections[socketListId],
              window.localStream,
            );
          } else {
            let blackSilence = (...args) =>
              new MediaStream([black(...args), silence()]);
            window.localStream = blackSilence();
            addStreamToConnection(
              connections[socketListId],
              window.localStream,
            );
          }
        });

        if (id === socketIDRef.current) {
          for (let id2 in connections) {
            if (id2 === socketIDRef.current) continue;
            addStreamToConnection(connections[id2], window.localStream);
            renegotiate(id2);
          }
        }
      });
    });
  };

  let getMedia = () => {
    setVideo(videoAvailable);
    setAudio(audioAvailable);
    connectToSocketServer();
  };

  let routeTo = useNavigate();

  let connect = () => {
    setAskForUsername(false);
    getMedia();
  };

  let handleVideo = () => {
    setVideo(!video);
  };

  let handleAudio = () => {
    setAudio(!audio);
  };

  let getDisplayMediaSuccess = (stream) => {
    try {
      window.localStream.getTracks().forEach((track) => track.stop());
    } catch (e) {
      console.log(e);
    }

    window.localStream = stream;
    localVideoRef.current.srcObject = stream;

    for (let id in connections) {
      if (id === socketIDRef.current) continue;
      addStreamToConnection(connections[id], window.localStream);
      renegotiate(id);
    }

    stream.getTracks().forEach(
      (track) =>
        (track.onended = () => {
          setScreen(false);

          try {
            let tracks = localVideoRef.current.srcObject.getTracks();
            tracks.forEach((track) => track.stop());
          } catch (e) {
            console.log(e);
          }

          let blackSilence = (...args) =>
            new MediaStream([black(...args), silence()]);
          window.localStream = blackSilence();
          localVideoRef.current.srcObject = window.localStream;

          getUserMedia();
        }),
    );
  };

  let getDisplayMedia = () => {
    if (screen) {
      if (navigator.mediaDevices.getDisplayMedia) {
        navigator.mediaDevices
          .getDisplayMedia({ video: true, audio: true })
          .then(getDisplayMediaSuccess)
          .then((stream) => {})
          .catch((e) => console.log(e));
      }
    }
  };

  useEffect(() => {
    if (screen !== undefined) {
      getDisplayMedia();
    }
  }, [screen]);

  let handleScreen = () => {
    setScreen(!screen);
  };

  let sendMessage = () => {
    socketRef.current.emit("chat-message", message, username);
    setMessage("");
  };

  let getGridLayout = (count, mobile) => {
    if (count <= 1) return { columns: 1, rows: 1 };
    if (mobile) return { columns: 1, rows: count };
    const columns = Math.ceil(Math.sqrt(count));
    const rows = Math.ceil(count / columns);
    return { columns, rows };
  };

  let handleEndCall = () => {
    cleanupCallSession();
    routeTo("/home");
  };

  let handleShowModel = () => {
    setShowModel((prev) => {
      const next = !prev;
      if (next) {
        setNewMessages(0);
      }
      return next;
    });
  };

  return (
    <div>
      {askForUsername === true ? (
        <div className={styles.lobbyContainer}>
          <h1>Enter into Lobby</h1>
          <div className={styles.inputBtn}>
            <TextField
              id="outlined-basic"
              label="Username"
              value={username}
              required
              onChange={(e) => setUsername(e.target.value)}
              variant="outlined"
              sx={{
                "& .MuiInputLabel-root": {
                  color: "rgba(255,255,255,0.8)",
                  "&:hover": { color: "#ffffff" },
                  "&.Mui-focused": {
                    color: "#ffffff",
                    backgroundColor: "#0f172a",
                  },
                },
                "& .MuiOutlinedInput-root": {
                  color: "#ffffff",
                  "& fieldset": {
                    borderColor: "rgba(255,255,255,0.7)",
                  },
                  "&:hover fieldset": {
                    borderColor: "#ffffff",
                  },
                  "&.Mui-focused fieldset": {
                    borderColor: "#ffffff",
                  },
                },
              }}
            />
            <Button
              variant="contained"
              onClick={
                username.trim() != ""
                  ? connect
                  : () => {
                      alert("Enter Username");
                    }
              }
            >
              Connect
            </Button>
          </div>

          <div>
            <video
              className={styles.lobbyVideo}
              ref={localVideoRef}
              autoPlay
              muted
            ></video>
          </div>
        </div>
      ) : (
        <div className={styles.meetVideoContainer}>
          {showModel ? (
            <div className={styles.chatRoom}>
              <div className={styles.chatContainer}>
                <h1>Chat</h1>

                <div className={styles.chats}>
                  {messages.length > 0 ? (
                    messages.map((message, index) => {
                      return (
                        <div key={index} style={{ marginBottom: "20px" }}>
                          <p style={{ fontWeight: "bold" }}>{message.sender}</p>
                          <p style={{ textWrap: "wrap" }}>{message.data}</p>
                        </div>
                      );
                    })
                  ) : (
                    <p>No messages yet</p>
                  )}
                </div>

                <div className={styles.chattingArea}>
                  <TextField
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    id="filled-basic"
                    label="Enter your message"
                    variant="filled"
                    sx={{
                      "& .MuiInputLabel-root": {
                        color: "rgba(255,255,255,0.8)",
                        "&.Mui-focused": {
                          color: "#ffffff",
                        },
                      },
                      "& .MuiFilledInput-root": {
                        color: "white",
                      },
                      "& .MuiOutlinedInput-root": {
                        color: "#ffffff",
                        "& fieldset": {
                          borderColor: "rgba(255,255,255,0.7)",
                        },
                        "&.Mui-focused fieldset": {
                          borderColor: "#ffffff",
                        },
                      },
                    }}
                  />
                  <Button variant="contained" onClick={sendMessage}>
                    Send
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            <></>
          )}

          <div className={styles.buttonContainer}>
            <IconButton onClick={handleVideo} style={{ color: "white" }}>
              {video === true ? <VideocamIcon /> : <VideocamOffIcon />}
            </IconButton>
            <IconButton onClick={handleEndCall} style={{ color: "red" }}>
              <CallEndIcon />
            </IconButton>
            <IconButton onClick={handleAudio} style={{ color: "white" }}>
              {audio === true ? <MicIcon /> : <MicOffIcon />}
            </IconButton>

            {screenAvailable === true ? (
              <IconButton onClick={handleScreen} style={{ color: "white" }}>
                {screen === true ? <ScreenShareIcon /> : <StopScreenShare />}
              </IconButton>
            ) : (
              <></>
            )}

            <Badge badgeContent={newMessages} max={99} color="primary">
              <IconButton onClick={handleShowModel} style={{ color: "white" }}>
                <ChatIcon />
              </IconButton>
            </Badge>
          </div>

          <video
            className={styles.meetUserVideo}
            ref={localVideoRef}
            autoPlay
            muted
          ></video>

          <div
            className={styles.conferenceView}
            style={
              isMobile
                ? {
                    gridTemplateColumns: "1fr",
                    gridTemplateRows: "none",
                    gridAutoRows: "minmax(180px, 1fr)",
                  }
                : {
                    gridTemplateColumns: `repeat(${getGridLayout(videos.length, isMobile).columns}, 1fr)`,
                    gridTemplateRows: `repeat(${getGridLayout(videos.length, isMobile).rows}, 1fr)`,
                  }
            }
          >
            {videos.map((video) => (
              <div key={video.socketId} className={styles.conferenceViewTile}>
                <video
                  className={styles.conferenceViewVideo}
                  data-socket={video.socketId}
                  ref={(ref) => {
                    if (ref && video.stream) {
                      ref.srcObject = video.stream;
                    }
                  }}
                  autoPlay
                ></video>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
