import React from "react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  MapContainer,
  TileLayer,
  Circle,
  Popup,
  Polygon,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import "./Dashboard.css";

// ------------ Dummy Data ------------

// Weekly hazard trends (different data sets)
const weeklyData1 = [
  { time: "0am", value: 120 },
  { time: "2am", value: 140 },
  { time: "6am", value: 170 },
  { time: "10am", value: 90 },
  { time: "2pm", value: 160 },
  { time: "6pm", value: 210 },
];

const weeklyData2 = [
  { time: "0am", value: 80 },
  { time: "2am", value: 110 },
  { time: "6am", value: 150 },
  { time: "10am", value: 130 },
  { time: "2pm", value: 180 },
  { time: "6pm", value: 220 },
];

// Monthly hazard data
const monthlyData1 = [
  { level: "Safe", value: 250 },
  { level: "Low", value: 120 },
  { level: "Medium", value: 160 },
  { level: "High", value: 190 },
];

const monthlyData2 = [
  { level: "Safe", value: 200 },
  { level: "Low", value: 80 },
  { level: "Medium", value: 140 },
  { level: "High", value: 230 },
];

// Volunteers data
const volunteers = [
  { name: "Jane Doe", img: "https://randomuser.me/api/portraits/women/44.jpg" },
  { name: "Mark Chen", img: "https://randomuser.me/api/portraits/men/32.jpg" },
  { name: "Volunteer", img: "https://randomuser.me/api/portraits/women/65.jpg" },
  { name: "Researcher", img: "https://randomuser.me/api/portraits/men/70.jpg" },
  { name: "Researcher", img: "https://randomuser.me/api/portraits/women/25.jpg" },
  { name: "Helper", img: "https://randomuser.me/api/portraits/men/45.jpg" },
  { name: "Scientist", img: "https://randomuser.me/api/portraits/women/50.jpg" },
];

// Map hazard circles
const hazardZones = [
  {
    position: [19.076, 72.8777],
    color: "red",
    label: "Mumbai - High Risk",
  },
  {
    position: [15.2993, 74.124],
    color: "yellow",
    label: "Goa - Medium Risk",
  },
  {
    position: [12.9716, 77.5946],
    color: "green",
    label: "Bangalore - Safe",
  },
];

// Dummy polygons for large zones
const zonePolygons = [
  {
    coords: [
      [18.5, 72.5],
      [19.5, 72.5],
      [19.5, 73.5],
      [18.5, 73.5],
    ],
    color: "red",
    label: "High Risk (Coastal)",
  },
  {
    coords: [
      [20.5, 74.0],
      [21.5, 74.0],
      [21.5, 75.0],
      [20.5, 75.0],
    ],
    color: "yellow",
    label: "Medium Risk",
  },
  {
    coords: [
      [22.5, 76.0],
      [23.5, 76.0],
      [23.5, 77.0],
      [22.5, 77.0],
    ],
    color: "green",
    label: "Safe Zone",
  },
];

// Legend component
function Legend() {
  const map = useMap();
  React.useEffect(() => {
    const legend = L.control({ position: "bottomright" });
    legend.onAdd = () => {
      const div = L.DomUtil.create("div", "legend");
      div.innerHTML = `
        <h4>Risk Levels</h4>
        <i style="background: red"></i> High Risk<br>
        <i style="background: yellow"></i> Medium Risk<br>
        <i style="background: green"></i> Safe Zone
      `;
      return div;
    };
    legend.addTo(map);
    return () => map.removeControl(legend);
  }, [map]);
  return null;
}

function VolunteerCard({ name, img }) {
  return (
    <div className="volunteer-card">
      <img src={img} alt={name} className="volunteer-img" />
      <p className="volunteer-name">{name}</p>
      <span className="verified">✔ Verified</span>
    </div>
  );
}

export default function Dashboard() {
  return (
    <div className="dashboard-container">
      {/* Header */}
      <header className="navbar">
  <div className="navbar-logo">JalRakshak</div>
  <nav className="navbar-links">
    <a href="/" >Home</a>
    <a href='/report'>Report Hazard</a>
    <a href="#">Emergency</a>
    <a href="#">Live Dashboard</a>
    <a href="#">Contact</a>
  </nav>
</header>
      {/* Stats */}
      <div className="stats-row">
        <div className="stat-card">Total Reports <br /> <b>1,245</b></div>
        <div className="stat-card">Alerts Issued <br /> <b>89</b></div>
        <div className="stat-card">Affected Zones <br /> Oil Spill, Coral Bleaching</div>
      </div>

      <div className="main-content">
        {/* Left Side - Charts */}
        <div className="charts-section">
          <h3>Trend Charts</h3>
          <div className="charts-grid">
            <div className="chart-card">
              <h4>Weekly Hazard Trends</h4>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={weeklyData1}>
                  <CartesianGrid stroke="#eee" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" stroke="orange" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-card">
              <h4>Monthly Hazard Trends</h4>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={monthlyData1}>
                  <CartesianGrid stroke="#eee" />
                  <XAxis dataKey="level" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="blue" barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-card">
              <h4>Weekly Hazard Trends</h4>
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={weeklyData2}>
                  <CartesianGrid stroke="#eee" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" stroke="green" />
                </LineChart>
              </ResponsiveContainer>
            </div>

            <div className="chart-card">
              <h4>Monthly Hazard Trends</h4>
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={monthlyData2}>
                  <CartesianGrid stroke="#eee" />
                  <XAxis dataKey="level" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="value" fill="red" barSize={30} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Side - Map + Quick Insights */}
        <div className="right-panel">
          <div className="map-card">
            <h3>Top-Risk Zones</h3>
            <MapContainer
              center={[18.5204, 73.8567]}
              zoom={6}
              style={{ height: "400px", width: "100%" }}
            >
              <TileLayer
                attribution='&copy; OpenStreetMap contributors'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />

              {/* Circles */}
              {hazardZones.map((z, i) => (
                <Circle
                  key={i}
                  center={z.position}
                  radius={20000}
                  color={z.color}
                  fillColor={z.color}
                  fillOpacity={0.4}
                >
                  <Popup>{z.label}</Popup>
                </Circle>
              ))}

              {/* Polygons */}
              {zonePolygons.map((z, i) => (
                <Polygon
                  key={i}
                  positions={z.coords}
                  pathOptions={{ color: z.color, fillColor: z.color, fillOpacity: 0.4 }}
                >
                  <Popup>{z.label}</Popup>
                </Polygon>
              ))}

              {/* Legend */}
              <Legend />
            </MapContainer>
            <p className="map-summary">Summary: 3 High-Severity Reports</p>
          </div>

          <div className="card quick-insights">
            <h3>Quick Insights</h3>
            <p>Total Reports <b>1,245</b></p>
            <p>Alerts Issued <b>89</b></p>
            <p>Affected Zones Oil Spill, Coral Bleaching</p>
          </div>
        </div>
      </div>

      {/* Volunteers */}
      <div className="card volunteers-card">
        <h3>Top Volunteers</h3>
        <div className="volunteers-list">
          {volunteers.map((vol, idx) => (
            <VolunteerCard key={idx} name={vol.name} img={vol.img} />
          ))}
        </div>
      </div>
    </div>
  );
}