<h1>MELYA - Let's Meet</h1>
<h3>Connect with your loved ones!</h3> <br>
<p>Melya is a full-stack video conferencing platform that enables users to create and join meeting rooms using a meeting code. It supports video and audio communication, screen sharing, in-meeting chat, user authentication, and meeting history.</p>
<p>The idea behind this project is to make online communication simple and accessible</p>
<hr>

<h3>The main features of Melya</h3>
<ul>
  <h4><b>User Authentication</b></h4>
    <li>User registration and login</li>
    <li>Password Hashing using bcrypt</li>
    <li>Logout functionality</li>
    <li>Protected application route</li>
  
 <h4><b> Real-time Video conferencing</b></h4>
    <li>Peer-to-peer video communication using WebRTC</li>
    <li>Supports multiple participants in a meeting</li>
    <li>Dynamic video grid layout</li>
    
<h4><b>Audio, Video and Screen share Controls</b></h4>
    <li>Toggle microphone on/off</li>
    <li>Toggle camera on/off</li>
    <li>Share your screen during a meeting</li>
    <li>Handles media permissions</li>

  <h4><b>Real-time Meeting Chat</b></h4>
    <li>Send and receive messages to/from participants inside a meeting</li>
    <li>Messages are delivered in real time using Socket.IO</li>
    <li>Displays unread message count</li>

   <h4><b>Meeting History</b></h4>
    <li>Stores joined meeting codes</li>
    <li>Records the date and time of meetings</li>
    <li>View previous meetings from History page</li>
</ul>
<hr>
<h3>Technologies used in this project</h3>
<ul>
  <li><b>Frontend</b>
      <ul>
        <li>React.js</li>
        <li>Material UI</li>
        <li>Axios</li>
        <li>Socket.io client</li>
        <li>JavaScript</li>
        <li>HTML</li>
        <li>CSS</li>
     </ul>
  </li> <br>
  <li><b>Backend</b>
    <ul>
        <li>Node.js</li>
        <li>Express.js</li>
        <li>MongoDB</li>
        <li>Mongoose</li>
        <li>Socket.io</li>
        <li>Bcrypt</li>
        <li>CORS</li>
        <li>dotenv</li>
     </ul>
  </li> <br>
  <li><b>Real-time communication</b>
    <ul>
      <li>WebRTC - peer-to-peer audio/video communication</li>
      <li>Socket.io - signaling, meeting-room coordination, and real-time chat</li>
      <li>STUN server - assists WebRTC in establishing peer-to-peer connections</li>
    </ul>
  </li>
</ul>

<h4>Melya - Lets Meet.</h4>
