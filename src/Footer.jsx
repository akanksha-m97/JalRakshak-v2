import React from "react";
import "./Footer.css";

function Footer() {
  return (
    <footer className="footer">
      <div className="footer-content">
        {/* Left Section */}
        <div className="footer-col">
          <h3 className="footer-logo">AquaSentra</h3>
          <p>
            Protecting coastal communities through real-time hazard monitoring
            and community-driven insights.
          </p>
          <div className="social-icons">
            <i className="fab fa-facebook"></i>
            <i className="fab fa-twitter"></i>
            <i className="fab fa-linkedin"></i>
            <i className="fab fa-instagram"></i>
            <i className="fab fa-youtube"></i>
          </div>
        </div>

        {/* Quick Links */}
        <div className="footer-col">
          <h4>Quick Links</h4>
          <ul>
            <li>Live Map</li>
            <li>Report Hazard</li>
            <li>Analytics</li>
            <li>Alerts</li>
          </ul>
        </div>

        {/* Services */}
        <div className="footer-col">
          <h4>Our Services</h4>
          <ul>
            <li>Tsunami Warnings</li>
            <li>Storm Surge Alerts</li>
            <li>High Wave Monitoring</li>
            <li>Coastal Current Updates</li>
          </ul>
        </div>

        {/* Contact */}
        <div className="footer-col">
          <h4>Contact Us</h4>
          <p>📧 info@aquasentra.org</p>
          <p>📞 +91 801 234 5678</p>
          <p>📍 INCOIS, Hyderabad<br/>Telangana, India 500090</p>
        </div>
      </div>

      <div className="footer-bottom">
        <p>© 2024 AquaSentra. All rights reserved.</p>
        <p>Privacy Policy | Terms of Service | Cookie Policy</p>
        <p className="team">Team: QOR</p>
      </div>
    </footer>
  );
}

export default Footer;