//import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';


function App() {
  return (
    <>
      <Router>
          <Routes>  
            {/* <Route path="/home" element= /> */}
            <Route path="/" element={<LandingPage />} />
          </Routes>
      </Router>
    </>
  )
}

export default App