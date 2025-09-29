import React from 'react';
import './SocialMedia.css';

// Chart.js imports for Sentiment Analysis graph
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

// Material UI Icons for social media platforms
import TwitterIcon from '@mui/icons-material/Twitter';
import FacebookIcon from '@mui/icons-material/Facebook';
import YouTubeIcon from '@mui/icons-material/YouTube';
import InstagramIcon from '@mui/icons-material/Instagram';

// Register Chart.js components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const SocialMedia = () => {
  // Dummy data for the Sentiment Analysis graph
  const sentimentData = {
    labels: ['Day 1', 'Day 2', 'Day 3', 'Day 4', 'Day 5', 'Day 6', 'Day 7'],
    datasets: [
      {
        label: 'Positive Trend',
        data: [65, 59, 80, 81, 56, 55, 40],
        borderColor: '#28a745',
        backgroundColor: 'rgba(40, 167, 69, 0.2)',
        tension: 0.4,
      },
      {
        label: 'Neutral Trend',
        data: [28, 48, 40, 19, 86, 27, 90],
        borderColor: '#ffc107',
        backgroundColor: 'rgba(255, 193, 7, 0.2)',
        tension: 0.4,
      },
    ],
  };

  const sentimentOptions = {
    responsive: true,
    plugins: {
      legend: { display: false },
      title: { display: false },
    },
    scales: {
      y: { beginAtZero: true, grid: { color: '#e9ecef' } },
      x: { grid: { display: false } },
    },
  };

  // New dummy data for social media platforms
  const socialMediaMentions = [
    {
      platform: 'Twitter',
      icon: <TwitterIcon style={{ color: '#1DA1F2' }} />,
      totalMentions: 15430,
      verifiedSignals: 11200,
    },
    {
      platform: 'Facebook',
      icon: <FacebookIcon style={{ color: '#4267B2' }} />,
      totalMentions: 21500,
      verifiedSignals: 14800,
    },
    {
      platform: 'YouTube',
      icon: <YouTubeIcon style={{ color: '#FF0000' }} />,
      totalMentions: 9870,
      verifiedSignals: 7120,
    },
    {
      platform: 'Instagram',
      icon: <InstagramIcon style={{ color: '#E4405F' }} />,
      totalMentions: 12345,
      verifiedSignals: 8900,
    },
  ];

  // Dummy data for the Word Cloud
  const wordCloudWords = [
    { word: 'OilSpill', size: '3.5em', color: '#0056b3', weight: 'bold' },
    { word: 'Pollution', size: '2.8em', color: '#007bff', weight: 'bold' },
    { word: 'SeaBleaching', size: '2.5em', color: '#17a2b8', weight: 'bold' },
    { word: 'FishKill', size: '2.2em', color: '#20c997' },
    { word: 'Acidification', size: '1.8em', color: '#fd7e14' },
    { word: 'CoralBleaching', size: '1.5em', color: '#dc3545' },
    { word: 'PollSpill', size: '1.2em', color: '#6f42c1' },
    { word: 'Adduition', size: '1em', color: '#6c757d' },
    { word: 'Seorti', size: '0.9em', color: '#343a40' },
    { word: '#SeaLeveRise', size: '1.8em', color: '#007bff' },
    { word: 'Floirtitionies', size: '0.8em', color: '#28a745' },
    { word: 'Sotldolny', size: '1.1em', color: '#17a2b8' },
    { word: 'Enerewer', size: '0.7em', color: '#6c757d' },
    { word: 'Wordceatn', size: '1.5em', color: '#fd7e14', weight: 'bold' },
    { word: 'Liderant', size: '1.3em', color: '#dc3545' },
    { word: 'Madout', size: '0.9em', color: '#6f42c1' },
    { word: 'Faatls', size: '0.8em', color: '#20c997' },
    { word: 'Feiwtl', size: '0.6em', color: '#17a2b8' },
    { word: 'Podqaop', size: '1.2em', color: '#007bff' },
    { word: 'Poltucation', size: '1.5em', color: '#fd7e14', weight: 'bold' },
  ];

  const wordCloudCount = 'Count: 6.13; 5,123';

  return (
    <div className="dashboard-container">
      {/* Header from Image 3 */}
      <header className="main-header">
        <div className="header-logo">JalRakshak</div>
        <nav className="header-nav">
          <a href="/">Home</a>
          <a href="/report">Report Hazard</a>
          <a href="/emergency">Emergency</a>
          <a href="/dashboard">Live Dashboard</a>
          <a href="/contact">Contact</a>
        </nav>
      </header>

      {/* Social Media Analytics Heading */}
      <h1 className="main-title">Social Media Analytics</h1>

      {/* Top statistics section */}
      <div className="stats-grid">
        <div className="stat-card">
          <i className="icon">👤</i>
          <div className="stat-value">12.4K</div>
          <div className="stat-label">Total Mentions</div>
        </div>
        <div className="stat-card">
          <i className="icon">✅</i>
          <div className="stat-value">8.9K</div>
          <div className="stat-label">Verified Reports</div>
        </div>
        <div className="stat-card">
          <i className="icon">💬</i>
          <div className="stat-value">#CoralBleaching</div>
          <div className="stat-label">Top Keywords</div>
        </div>
        <div className="stat-card">
          <i className="icon">🔔</i>
          <div className="stat-value">12</div>
          <div className="stat-label">Alerts Triggered</div>
        </div>
      </div>

      <div className="content-grid">
        {/* Videos & Photos Submitted by Users from Image 1 */}
        <div className="videos-photos-section card">
          <h3>Videos & Photos Submitted by Users</h3>
          <div className="media-grid">
            <div className="media-item video"></div>
            <div className="media-item photo"></div>
            <div className="media-item video"></div>
            <div className="media-item photo"></div>
            <div className="media-item photo"></div>
            <div className="media-item video"></div>
            <div className="media-item photo"></div>
            <div className="media-item video"></div>
            <div className="media-item photo"></div>
            <div className="media-item photo"></div>
            <div className="media-item video"></div>
            <div className="media-item photo"></div>
          </div>
          <p className="media-footer">Videos & Photos Submitted by Users</p>
        </div>

        {/* Improved Word Cloud section */}
        <div className="card word-cloud-card">
          <h3>Word Cloud</h3>
          <div className="word-cloud-display">
            {wordCloudWords.map((item, index) => (
              <span
                key={index}
                className="word-cloud-item"
                style={{
                  fontSize: item.size,
                  color: item.color,
                  fontWeight: item.weight || 'normal',
                }}
              >
                {item.word}
              </span>
            ))}
            <div className="word-cloud-count">{wordCloudCount}</div>
          </div>
        </div>

        {/* Sentiment Analysis */}
        <div className="card">
          <h3>Sentiment Analysis</h3>
          <div className="sentiment-chart-container">
            <div className="chart-legend">
              <span className="positive-trend-color"></span> Positive Trend
              <span className="neutral-trend-color"></span> Neutral Trend
            </div>
            <Line data={sentimentData} options={sentimentOptions} />
          </div>
        </div>

        {/* Updated Social Media Mentions */}
        {socialMediaMentions.map((platformData, index) => (
          <div className="card social-mentions-card" key={index}>
            <div className="social-mentions-header">
              <div className="platform-title">
                {platformData.icon}
                <h3>{platformData.platform} Mentions</h3>
              </div>
              {index === 0 && (
                <div className="platform-date-selector">
                  <span>Platform</span>
                  <span>Date Range <span className="arrow">›</span></span>
                </div>
              )}
            </div>
            <div className="mention-stats">
              <div className="stat-line">
                <span className="stat-label">Total Mentions</span>
                <span className="stat-value">{platformData.totalMentions.toLocaleString()}</span>
              </div>
              <div className="progress-bar-stack-container">
                <div
                  className="progress-bar-stack verified-bar"
                  style={{ width: `${(platformData.verifiedSignals / platformData.totalMentions) * 100}%` }}
                ></div>
                <div
                  className="progress-bar-stack total-bar"
                  style={{ width: `${(platformData.totalMentions / platformData.totalMentions) * 100}%` }}
                ></div>
                <div className="info-icon-wrapper">!</div>
              </div>
              <div className="stat-line verified-line">
                <span className="stat-label">Verified Signals</span>
                <span className="stat-value">{platformData.verifiedSignals.toLocaleString()}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default SocialMedia;