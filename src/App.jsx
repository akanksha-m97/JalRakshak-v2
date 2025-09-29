import React from 'react';
import HomePage from './HomePage'; // Import the HomePage component
import './App.css'; // Assuming App.css contains global styles
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import HazardReport from './ReportForm'; // Make sure the file name is correct
import Dashboard from './Dashboard';
import "leaflet/dist/leaflet.css";
import  Auth  from './auth';
import SocialMedia from './SocialMedia';




function App() {
  return (
     <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path='/dashboard' element={<Dashboard/>}/>
         <Route path='/report' element={<HazardReport/>}/>
         <Route path='/Auth' element={<Auth/>}/> 
         <Route path='/socialmedia' element={<SocialMedia/>}/> 
      </Routes>
    </Router>
  );
}

export default App;