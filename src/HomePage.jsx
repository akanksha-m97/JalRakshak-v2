import React, { useState, useEffect, useRef } from 'react';
import Chart from 'chart.js/auto';
import { useNavigate } from "react-router-dom";

// Utility functions
const pm25ToAQI = (pm25) => {
    const breaks = [
        [0.0, 12.0, 0, 50], [12.1, 35.4, 51, 100], [35.5, 55.4, 101, 150],
        [55.5, 150.4, 151, 200], [150.5, 250.4, 201, 300], [250.5, 350.4, 301, 400],
        [350.5, 500.4, 401, 500]
    ];
    if (pm25 === null || pm25 === undefined || isNaN(pm25)) return null;
    const C = Math.round(pm25 * 10) / 10;
    for (let i = 0; i < breaks.length; i++) {
        const [pmLo, pmHi, aLo, aHi] = breaks[i];
        if (C >= pmLo && C <= pmHi) return Math.round(((aHi - aLo) / (pmHi - pmLo)) * (C - pmLo) + aLo);
    }
    return Math.min(500, Math.round((C / 500.4) * 500));
};

const reverseGeocode = async (lat, lon) => {
    try {
        const url = `https://nominatim.openstreetmap.org/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&format=json&zoom=14&addressdetails=1`;
        const res = await fetch(url);
        if (!res.ok) throw new Error('Reverse geocode failed');
        const data = await res.json();
        const addr = data.address || {};
        const specificLocation = addr.neighbourhood || addr.suburb || addr.village || addr.town || addr.city;
        const broader = addr.city || addr.state_district || addr.state;
        if (specificLocation && broader && specificLocation !== broader) {
            return `${specificLocation}, ${broader}`;
        }
        return specificLocation || broader || data.display_name || `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
    } catch (err) {
        console.error('Reverse geocode error', err);
        return `${lat.toFixed(3)}, ${lon.toFixed(3)}`;
    }
};

const weatherCodeToText = (code) => {
    const map = {
        0: 'Clear sky', 1: 'Mainly clear', 2: 'Partly cloudy', 3: 'Overcast',
        45: 'Fog', 48: 'Depositing rime fog', 51: 'Drizzle: light', 53: 'Drizzle: moderate',
        55: 'Drizzle: dense', 56: 'Freezing drizzle', 57: 'Dense freezing drizzle',
        61: 'Rain: slight', 63: 'Rain: moderate', 65: 'Rain: heavy',
        66: 'Freezing rain', 67: 'Heavy freezing rain', 71: 'Snow: slight',
        73: 'Snow: moderate', 75: 'Snow: heavy', 77: 'Snow grains',
        80: 'Rain showers: slight', 81: 'Rain showers: moderate', 82: 'Rain showers: violent',
        85: 'Snow showers: slight', 86: 'Snow showers: heavy', 95: 'Thunderstorm',
        96: 'Thunderstorm with slight hail', 99: 'Thunderstorm with heavy hail'
    };
    return map[code] || 'N/A';
};

const getWeatherEmoji = (code) => {
    const now = new Date();
    const isDay = now.getHours() >= 6 && now.getHours() < 18;
    const emojiMap = {
        0: isDay ? '☀️' : '🌙', 1: isDay ? '🌤️' : '☁️', 2: '⛅', 3: '☁️', 45: '🌫️', 48: '🌫️', 51: '🌧️',
        53: '🌧️', 55: '🌧️', 56: '🧊🌧️', 57: '🧊🌧️', 61: '🌧️', 63: '🌧️', 65: '🌧️', 66: '🥶', 67: '🥶',
        71: '🌨️', 73: '🌨️', 75: '🌨️', 77: '🌨️', 80: '🌧️', 81: '🌧️', 82: '🌧️', 85: '🌨️', 86: '🌨️',
        95: '🌩️', 96: '⛈️', 99: '⛈️'
    };
    return emojiMap[code] || '❓';
};

const formatTime = (timeStr) => {
    if (!timeStr) return '--:--';
    const time = new Date(timeStr);
    return time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
};

const getDayName = (dateStr) => {
    const today = new Date();
    const date = new Date(dateStr);
    const dayDiff = Math.floor((date - today) / (1000 * 60 * 60 * 24));
    if (dayDiff === 0) return 'TODAY';
    if (dayDiff === 1) return 'SUN';
    if (dayDiff === 2) return 'MON';
    if (dayDiff === 3) return 'TUE';
    if (dayDiff === 4) return 'WED';
    if (dayDiff === 5) return 'THU';
    if (dayDiff === 6) return 'FRI';
    return date.toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();
};

const generateHealthSuggestions = (tempC, aqi, weatherCode, uvIndex, windSpeed, humidity) => {
    const suggestions = [];
    if (tempC > 35) suggestions.push({ icon: '🌡️', text: 'Extreme heat warning! Stay hydrated, avoid outdoor activities during peak hours, and wear light-colored clothing.' });
    if (tempC > 30) suggestions.push({ icon: '☀️', text: 'Hot weather ahead! Wear lightweight, breathable fabrics and seek shade when possible.' });
    if (tempC < 10) suggestions.push({ icon: '🧥', text: 'Cold weather! Layer your clothing and protect exposed skin to prevent frostbite.' });
    if (tempC < 20) suggestions.push({ icon: '🧤', text: 'Cool temperatures - wear a light jacket and consider gloves if going out early morning.' });
    if (aqi > 200) suggestions.push({ icon: '😷', text: 'Very unhealthy air! Wear N95 masks outdoors, avoid outdoor exercise, and consider air purifiers indoors.' });
    if (aqi > 150) suggestions.push({ icon: '😷', text: 'Unhealthy air quality! Wear masks outdoors and limit outdoor activities, especially for sensitive groups.' });
    if (aqi > 100) suggestions.push({ icon: '🌬️', text: 'Moderate air quality - sensitive individuals should consider wearing masks and reducing outdoor activities.' });
    if (aqi > 50) suggestions.push({ icon: '✅', text: 'Air quality is acceptable for most people, but sensitive individuals may experience minor issues.' });
    if (uvIndex > 8) suggestions.push({ icon: '🧴', text: 'Very high UV! Apply SPF 30+ sunscreen every 2 hours, wear wide-brimmed hats and UV-blocking sunglasses.' });
    if (uvIndex > 5) suggestions.push({ icon: '🕶️', text: 'High UV exposure - wear sunscreen, sunglasses, and seek shade during midday hours.' });
    if (uvIndex > 2) suggestions.push({ icon: '☀️', text: 'Moderate UV levels - consider sunscreen for extended outdoor activities.' });
    if (weatherCode >= 61 && weatherCode <= 67) suggestions.push({ icon: '☔', text: 'Rain expected! Carry an umbrella, wear waterproof shoes, and drive carefully on wet roads.' });
    if (weatherCode >= 71 && weatherCode <= 86) suggestions.push({ icon: '❄️', text: 'Snow conditions! Wear non-slip shoes, dress in layers, and allow extra travel time.' });
    if (weatherCode >= 95) suggestions.push({ icon: '⛈️', text: 'Thunderstorm warning! Avoid outdoor activities, unplug electronics, and stay away from windows.' });
    if (weatherCode >= 45 && weatherCode <= 48) suggestions.push({ icon: '🌫️', text: 'Foggy conditions! Drive with headlights on, reduce speed, and use fog lights if available.' });
    if (windSpeed > 30) suggestions.push({ icon: '💨', text: 'Strong winds! Secure loose objects, be cautious while driving, and avoid outdoor activities.' });
    if (humidity > 80) suggestions.push({ icon: '💦', text: 'High humidity! Stay in air-conditioned spaces when possible and wear moisture-wicking clothing.' });
    if (humidity < 30) suggestions.push({ icon: '🧴', text: 'Low humidity - use moisturizers, drink plenty of water, and consider a humidifier indoors.' });
    if (suggestions.length === 0) suggestions.push({ icon: '🌤️', text: 'Pleasant weather conditions! Great day for outdoor activities and fresh air.' });
    return suggestions.slice(0, 5);
};

const cssStyles = `
    * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
    }

    body, html, #root {
        margin: 0;
        padding: 0;
        font-family: 'Poppins', sans-serif;
        height: 100%;
        background: linear-gradient(180deg, #e3f2fd, #ffffff);
    }

    .header-container {
        position: relative;
        width: 100%;
        height: 300px;
        color: #fff;
        display: flex;
        flex-direction: column;
        background: url('./ocean2.jpg') no-repeat center center/cover;
    }

    .header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 15px 40px;
        background: rgba(0, 0, 0, 0.3);
    }

    .logo {
        font-size: 1.5rem;
        font-weight: 700;
    }

    .nav ul {
        list-style: none;
        display: flex;
        gap: 20px;
    }

    .nav a {
        color: #fff;
        text-decoration: none;
        font-size: 0.9rem;
        transition: opacity 0.2s;
        cursor: pointer;
    }

    .nav a:hover {
        opacity: 0.8;
    }

    .hero {
        flex-grow: 1;
        display: flex;
        align-items: center;
        padding: 0 40px;
    }

    .hero-content {
        max-width: 600px;
    }

    .hero-title {
        font-size: 2.5rem;
        font-weight: 900;
        margin-bottom: 10px;
        text-shadow: 2px 2px 4px rgba(0,0,0,0.5);
    }

    .hero-subtitle {
        font-size: 1rem;
        opacity: 0.9;
        margin-bottom: 20px;
        text-shadow: 1px 1px 2px rgba(0,0,0,0.5);
    }

    .hero-buttons {
        display: flex;
        gap: 15px;
    }

    .btn {
        padding: 10px 20px;
        border: none;
        border-radius: 5px;
        cursor: pointer;
        font-weight: 600;
        transition: transform 0.2s;
    }

    .btn-primary {
        background-color: #007bff;
        color: white;
    }

    .btn-secondary, .btn-tertiary {
        background-color: transparent;
        color: white;
        border: 2px solid white;
    }

    .btn:hover {
        transform: translateY(-2px);
    }

    .container {
        max-width: 1400px;
        margin: 30px auto;
        padding: 0 20px;
    }

    .content-section {
        margin-bottom: 30px;
    }

    .section-title {
        text-align: center;
        font-size: 1.8rem;
        font-weight: 600;
        margin-bottom: 25px;
        color: #333;
    }

    .stats-banner {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        border-radius: 12px;
        padding: 30px;
        margin-bottom: 30px;
        box-shadow: 0 8px 16px rgba(0,0,0,0.1);
    }

    .stats-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 20px;
    }

    .stat-item {
        text-align: center;
        color: white;
    }

    .stat-value {
        font-size: 2.5rem;
        font-weight: 700;
        display: block;
        margin-bottom: 8px;
    }

    .stat-label {
        font-size: 0.9rem;
        opacity: 0.9;
    }

    .main-content {
        display: grid;
        grid-template-columns: 1fr 2fr;
        gap: 20px;
    }

    .left-column, .right-column {
        display: flex;
        flex-direction: column;
        gap: 20px;
    }

    .card {
        background-color: #fff;
        border-radius: 12px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
        padding: 20px;
    }
    
    .card-header-flex {
        display: flex;
        justify-content: space-between;
        align-items: center;
        border-bottom: 2px solid #f0f0f0;
        padding-bottom: 12px;
        margin-bottom: 15px;
    }

    .card-header h3 {
        font-size: 1.1rem;
        color: #333;
        font-weight: 600;
    }

    .update-btn {
        background: #007bff;
        color: white;
        border: none;
        padding: 8px 15px;
        border-radius: 6px;
        font-size: 0.85rem;
        cursor: pointer;
        transition: all 0.2s;
        display: flex;
        align-items: center;
        gap: 5px;
    }
    
    .update-btn:hover {
        background: #0056b3;
        transform: translateY(-1px);
    }

    .location-weather-card {
        min-height: 200px;
    }

    .weather-info {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .info-item {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        padding: 15px;
        border-radius: 8px;
        font-size: 0.95rem;
        text-align: center;
    }

    .hazard-map-card {
        min-height: 400px;
    }

    .map-container {
        width: 100%;
        height: 350px;
        border-radius: 8px;
        overflow: hidden;
        background: #f5f5f5;
        position: relative;
    }

    .map-legend {
        position: absolute;
        bottom: 10px;
        right: 10px;
        background: white;
        padding: 10px;
        border-radius: 6px;
        box-shadow: 0 2px 8px rgba(0,0,0,0.15);
        z-index: 1000;
        font-size: 0.8rem;
    }

    .legend-item {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 5px;
    }

    .legend-color {
        width: 20px;
        height: 20px;
        border-radius: 3px;
    }

    .chart-card {
        min-height: 350px;
        display: flex;
        flex-direction: column;
    }

    .trend-chart-container {
        flex-grow: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 300px;
    }

    .detail-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 15px;
    }

    .detail-item {
        background-color: #f9f9f9;
        padding: 12px;
        border-radius: 8px;
    }

    .detail-item .label {
        display: block;
        font-size: 0.8rem;
        color: #777;
        margin-bottom: 4px;
    }

    .detail-item .value {
        font-size: 1.2rem;
        font-weight: 600;
        color: #333;
    }

    .daily-forecast, .hourly-forecast {
        display: flex;
        flex-wrap: nowrap;
        gap: 10px;
        overflow-x: auto;
        padding-bottom: 10px;
    }

    .daily-item, .hourly-item {
        flex: 0 0 auto;
        display: flex;
        flex-direction: column;
        align-items: center;
        padding: 12px;
        background-color: #f9f9f9;
        border-radius: 8px;
        text-align: center;
        width: 90px;
    }

    .hourly-item {
        width: 70px;
    }

    .day-name, .hour {
        font-size: 0.8rem;
        font-weight: bold;
        color: #777;
        margin-bottom: 8px;
    }

    .day-temps {
        font-weight: bold;
        color: #333;
        font-size: 0.9rem;
    }

    .day-precip, .hourly-precip {
        font-size: 0.75rem;
        color: #007bff;
        margin-top: 5px;
    }

    .day-condition {
        font-size: 0.7rem;
        color: #555;
        text-align: center;
        margin-top: 3px;
    }

    .health-suggestions {
        display: flex;
        flex-direction: column;
        gap: 12px;
    }

    .suggestion-item {
        display: flex;
        align-items: flex-start;
        background: linear-gradient(135deg, #e3f2fd 0%, #f3e5f5 100%);
        padding: 12px;
        border-radius: 8px;
    }

    .suggestion-icon {
        font-size: 1.3rem;
        margin-right: 12px;
        flex-shrink: 0;
    }

    .suggestion-text {
        font-size: 0.9rem;
        color: #333;
        line-height: 1.4;
    }

    @media (max-width: 1024px) {
        .stats-grid {
            grid-template-columns: repeat(2, 1fr);
        }
    }

    @media (max-width: 768px) {
        .main-content {
            grid-template-columns: 1fr;
        }

        .stats-grid {
            grid-template-columns: 1fr;
        }

        .hero-buttons {
            flex-direction: column;
        }
}
    .footer {
      background: #0d47a1;
      color: white;
      padding: 25px 20px;
      display: flex;
      justify-content: space-between;
      flex-wrap: wrap;
      font-size: 0.9rem;
      border-top: 4px solid #1976d2;
      margin-top: 40px;
  }

  .footer-col {
      flex: 1;
      min-width: 200px;
      margin-bottom: 15px;
  }

  .footer-logo {
      font-size: 1.4rem;
      font-weight: 700;
      margin-bottom: 10px;
  }

  .footer-col p, .footer-col a {
      color: #ffffffb3;
      text-decoration: none;
      margin-bottom: 6px;
      display: block;
  }

  .footer-col a:hover {
      color: #ffffff;
  }

  @media (max-width: 768px) {
      .footer {
          flex-direction: column;
          text-align: center;
      }
      .footer-col {
          margin-bottom: 20px;
      }
  }
`;

const HomePage = () => {
    const navigate = useNavigate();
    const [weatherData, setWeatherData] = useState(null);
    const [aqiData, setAqiData] = useState(null);
    const [location, setLocation] = useState('Loading...');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [hazardData, setHazardData] = useState([]);
    const chartRef = useRef(null);
    const mapRef = useRef(null);

    const fetchWeather = async (lat, lon) => {
        setLoading(true);
        setError(null);
        try {
            const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,relativehumidity_2m,apparent_temperature,precipitation,windspeed_10m,weathercode,visibility,pressure_msl,uv_index,uv_index_clear_sky&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,sunrise,sunset,weathercode,uv_index_max&current_weather=true&forecast_days=10&timezone=auto`;
            const aqiUrl = `https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,ozone`;

            const [weatherRes, aqiRes] = await Promise.all([
                fetch(weatherUrl),
                fetch(aqiUrl)
            ]);

            if (!weatherRes.ok || !aqiRes.ok) {
                throw new Error('Failed to fetch weather data');
            }

            const weatherJson = await weatherRes.json();
            const aqiJson = await aqiRes.json();
            const locName = await reverseGeocode(lat, lon);

            setLocation(locName);
            setWeatherData(weatherJson);
            setAqiData(aqiJson);

            // Simulate fetching hazard data
            fetchHazardData(lat, lon);
        } catch (err) {
            console.error("Data fetching error:", err);
            setError(`Error fetching data: ${err.message}`);
        } finally {
            setLoading(false);
        }
    };

    const fetchHazardData = (lat, lon) => {
        // Simulated hazard data - In production, fetch from your dashboard API
        const mockHazards = [
            { id: 1, lat: lat + 0.05, lon: lon + 0.05, severity: 'high', type: 'Flooding' },
            { id: 2, lat: lat - 0.03, lon: lon + 0.02, severity: 'medium', type: 'Storm Surge' },
            { id: 3, lat: lat + 0.02, lon: lon - 0.04, severity: 'low', type: 'Coastal Erosion' },
            { id: 4, lat: lat - 0.06, lon: lon - 0.03, severity: 'high', type: 'Sea Level Rise' }
        ];
        setHazardData(mockHazards);
    };
 const handleHazardReport = () => {
    navigate("/report"); // navigate to /report when called
  };
    const handleUpdateLocation = () => {
        if ("geolocation" in navigator) {
            setLoading(true);
            setLocation('Detecting your location...');
            navigator.geolocation.getCurrentPosition(
                (position) => {
                    const { latitude, longitude } = position.coords;
                    fetchWeather(latitude, longitude);
                },
                (err) => {
                    console.error('Geolocation failed:', err);
                    setError('Location access denied. Using default location.');
                    setLocation('New Delhi, Delhi');
                    fetchWeather(28.7041, 77.1025);
                }
            );
        } else {
            setError('Geolocation not supported.');
        }
    };

    useEffect(() => {
        handleUpdateLocation();
    }, []);

    useEffect(() => {
        if (weatherData && weatherData.daily && chartRef.current) {
            try {
                if (chartRef.current.chart) {
                    chartRef.current.chart.destroy();
                }
                const daily = weatherData.daily;
                const labels = daily.time || [];
                const tmax = daily.temperature_2m_max || [];
                const tmin = daily.temperature_2m_min || [];
                const precip = daily.precipitation_sum || [];

                chartRef.current.chart = new Chart(chartRef.current, {
                    type: 'bar',
                    data: {
                        labels: labels,
                        datasets: [
                            {
                                label: 'Max °C',
                                data: tmax,
                                type: 'line',
                                tension: 0.3,
                                borderColor: '#ff6b6b',
                                backgroundColor: 'rgba(255,107,107,0.1)',
                                yAxisID: 'y'
                            },
                            {
                                label: 'Min °C',
                                data: tmin,
                                type: 'line',
                                tension: 0.3,
                                borderColor: '#4ecdc4',
                                backgroundColor: 'rgba(78,205,196,0.1)',
                                yAxisID: 'y'
                            },
                            {
                                label: 'Precipitation (mm)',
                                data: precip,
                                backgroundColor: 'rgba(74,144,226,0.6)',
                                borderColor: '#4a90e2',
                                yAxisID: 'y1'
                            }
                        ]
                    },
                    options: {
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: {
                            legend: { display: true },
                            tooltip: { mode: 'index', intersect: false }
                        },
                        scales: {
                            x: { display: true },
                            y: {
                                type: 'linear',
                                display: true,
                                position: 'left',
                                title: { display: true, text: 'Temperature (°C)' }
                            },
                            y1: {
                                type: 'linear',
                                display: true,
                                position: 'right',
                                title: { display: true, text: 'Precipitation (mm)' },
                                grid: { drawOnChartArea: false }
                            }
                        }
                    }
                });
            } catch (chartErr) {
                console.error('Error creating chart:', chartErr);
            }
        }
    }, [weatherData]);

    // Initialize Leaflet map
    useEffect(() => {
        if (mapRef.current && hazardData.length > 0 && weatherData) {
            const lat = weatherData.latitude || 28.7041;
            const lon = weatherData.longitude || 77.1025;
            
            // Create Leaflet map HTML
            const mapHTML = `
                <!DOCTYPE html>
                <html>
                <head>
                    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.css" />
                    <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.js"></script>
                    <style>
                        body { margin: 0; padding: 0; }
                        #map { width: 100%; height: 100vh; }
                    </style>
                </head>
                <body>
                    <div id="map"></div>
                    <script>
                        const map = L.map('map').setView([${lat}, ${lon}], 11);
                        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                            attribution: '© OpenStreetMap contributors'
                        }).addTo(map);

                        const hazards = ${JSON.stringify(hazardData)};
                        const severityColors = {
                            high: '#e74c3c',
                            medium: '#f39c12',
                            low: '#f1c40f'
                        };

                        hazards.forEach(hazard => {
                            const circle = L.circle([hazard.lat, hazard.lon], {
                                color: severityColors[hazard.severity],
                                fillColor: severityColors[hazard.severity],
                                fillOpacity: 0.3,
                                radius: hazard.severity === 'high' ? 3000 : hazard.severity === 'medium' ? 2000 : 1000
                            }).addTo(map);

                            circle.bindPopup(\`
                                <strong>\${hazard.type}</strong><br>
                                Severity: \${hazard.severity.toUpperCase()}<br>
                                Location: \${hazard.lat.toFixed(4)}, \${hazard.lon.toFixed(4)}
                            \`);
                        });
                    </script>
                </body>
                </html>
            `;
            
            mapRef.current.srcdoc = mapHTML;
        }
    }, [hazardData, weatherData]);

    const weather = weatherData?.current_weather || {};
    const hourly = weatherData?.hourly || {};
    const daily = weatherData?.daily || {};
    const aqi = aqiData?.hourly || {};

    const aqiNow = pm25ToAQI(aqi.pm2_5?.[0]);
    const healthSuggestions = generateHealthSuggestions(
        weather.temperature,
        aqiNow,
        weather.weathercode,
        (hourly.uv_index?.[0] || daily.uv_index_max?.[0] || 0),
        weather.windspeed,
        hourly.relativehumidity_2m?.[0]
    );

    return (
        <>
            <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700&display=swap" rel="stylesheet" />
            <style>{cssStyles}</style>
            
            <div className="header-container">
                <header className="header">
                    <h1 className="logo">JalRakshak</h1>
                    <nav className="nav">
                        <ul>
                            <li><a href="/">Home</a></li>
                            <li><a href="/report">Report Hazard</a></li>
                             <li><a href="/socialmedia">Social Media</a></li>
                            <li><a href="/dashboard">Live Dashboard</a></li>
                             <li><a href="/socialmedia"> Connect with us</a></li>
                            <li><a href="/auth">Login</a></li>
                        </ul>
                    </nav>
                </header>

                <div className="hero">
                    <div className="hero-content">
                        <h2 className="hero-title">Stay Ahead of Water Hazards</h2>
                        <p className="hero-subtitle">
                            Real-time monitoring of weather, air quality, and water-related hazards to keep your community safe.
                        </p>
                        <div className="hero-buttons">
                            <button className="btn btn-primary" onClick={handleUpdateLocation}>Update Location</button>
                            <button className="btn btn-secondary" onClick={handleHazardReport}>Hazard Report</button>
                            
                        </div>
                    </div>
                </div>
            </div>

            <div className="container">
                {loading && <p>Loading data...</p>}
                {error && <p style={{ color: 'red' }}>{error}</p>}

                <div className="stats-banner">
                    <div className="stats-grid">
                        <div className="stat-item">
                            <span className="stat-value">{weather.temperature ?? '--'}°C</span>
                            <span className="stat-label">Current Temp</span>
                        </div>
                        <div className="stat-item">
                            <span className="stat-value">{aqiNow ?? '--'}</span>
                            <span className="stat-label">AQI</span>
                        </div>
                        <div className="stat-item">
                            <span className="stat-value">{weather.windspeed ?? '--'} km/h</span>
                            <span className="stat-label">Wind Speed</span>
                        </div>
                        <div className="stat-item">
                            <span className="stat-value">{hourly.relativehumidity_2m?.[0] ?? '--'}%</span>
                            <span className="stat-label">Humidity</span>
                        </div>
                    </div>
                </div>

                <div className="main-content">
                    <div className="left-column">
                        <div className="card location-weather-card">
                            <div className="card-header-flex">
                                <h3>Location & Current Weather</h3>
                                <button className="update-btn" onClick={handleUpdateLocation}>Update</button>
                            </div>
                            <div className="weather-info">
                                <div className="info-item">📍 {location}</div>
                                <div className="info-item">{getWeatherEmoji(weather.weathercode)} {weatherCodeToText(weather.weathercode)}</div>
                                <div className="info-item">🌡️ {weather.temperature ?? '--'}°C</div>
                                <div className="info-item">💨 {weather.windspeed ?? '--'} km/h</div>
                            </div>
                        </div>

                        <div className="card hazard-map-card">
                            <div className="card-header-flex">
                                <h3>Nearby Hazards</h3>
                            </div>
                            <div className="map-container">
                                <iframe ref={mapRef} title="Hazard Map" style={{ width: "100%", height: "100%", border: "none" }} />
                                <div className="map-legend">
                                    <div className="legend-item">
                                        <span className="legend-color" style={{ background: "#e74c3c" }}></span> High Severity
                                    </div>
                                    <div className="legend-item">
                                        <span className="legend-color" style={{ background: "#f39c12" }}></span> Medium Severity
                                    </div>
                                    <div className="legend-item">
                                        <span className="legend-color" style={{ background: "#f1c40f" }}></span> Low Severity
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="right-column">
                        <div className="card chart-card">
                            <div className="card-header-flex">
                                <h3>10-Day Forecast Trends</h3>
                            </div>
                            <div className="trend-chart-container">
                                <canvas ref={chartRef}></canvas>
                            </div>
                        </div>

                        <div className="card">
                            <div className="card-header-flex">
                                <h3>Detailed Forecast</h3>
                            </div>
                            <div className="daily-forecast">
                                {daily.time?.map((date, idx) => (
                                    <div key={idx} className="daily-item">
                                        <div className="day-name">{getDayName(date)}</div>
                                        <div>{getWeatherEmoji(daily.weathercode?.[idx])}</div>
                                        <div className="day-temps">
                                            {Math.round(daily.temperature_2m_max?.[idx])}° / {Math.round(daily.temperature_2m_min?.[idx])}°
                                        </div>
                                        <div className="day-precip">{daily.precipitation_sum?.[idx]} mm</div>
                                        <div className="day-condition">{weatherCodeToText(daily.weathercode?.[idx])}</div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="card">
                            <div className="card-header-flex">
                                <h3>Next 12 Hours</h3>
                            </div>
                            <div className="hourly-forecast">
                                {hourly.time?.slice(0, 12).map((time, idx) => (
                                    <div key={idx} className="hourly-item">
                                        <div className="hour">{formatTime(time)}</div>
                                        <div>{getWeatherEmoji(hourly.weathercode?.[idx])}</div>
                                        <div className="day-temps">{Math.round(hourly.temperature_2m?.[idx])}°</div>
                                        <div className="hourly-precip">{hourly.precipitation?.[idx]} mm</div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="card health-card">
                            <div className="card-header-flex">
                                <h3>Health & Safety Tips</h3>
                            </div>
                            <div className="health-suggestions">
                                {healthSuggestions.map((s, i) => (
                                    <div key={i} className="suggestion-item">
                                        <span className="suggestion-icon">{s.icon}</span>
                                        <span className="suggestion-text">{s.text}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <footer className="footer">
              <div className="footer-col">
                  <h3 className="footer-logo">JalRakshak</h3>
                  <p>Protecting coastal communities through real-time monitoring of weather,air quality,and water hazards.</p>
              </div>
              <div className="footer-col">
                  <h4>Quick Links</h4>
                  <a href="/">Home</a>
                  <a href="/report">Report Hazard</a>
                  <a href="/dashboard">Live Dashboard</a>
                  <a href="/socialmedia">Social Media</a>
                  <a href="/socialmedia">Connect with us</a>
              </div>
              <div className="footer-col">
                  <h4>Contact</h4>
                  <p>Email: support@jalrakshak.com</p>
                  <p>Phone: +91 1234567890</p>
                  <p>Address: New Delhi, India</p>
              </div>
          </footer>
            
        </>
    );
};

export default HomePage;
