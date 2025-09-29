import React, { useState, useEffect, useCallback } from "react";
import { Upload, CheckCircle, AlertCircle, Loader, MapPin } from "lucide-react";
import { useNavigate } from 'react-router-dom';
// import HomePage from "./HomePage";

function HazardReport() { 
  const navigate = useNavigate();

  const [reportData, setReportData] = useState({
    description: "",
    hazardType: "Flood",
    file: null,
    lat: "0",
    lng: "0",
    timestamp: null,
  });
  const [formStatus, setFormStatus] = useState("");
  const [map, setMap] = useState(null);
  const [marker, setMarker] = useState(null);
  const [locationStatus, setLocationStatus] = useState("Getting your location...");
  const [isLoadingLocation, setIsLoadingLocation] = useState(true);
  const [locationError, setLocationError] = useState(false);
  const [address, setAddress] = useState("");

  const defaultLocation = [28.4595, 77.0266]; // Default to Gurugram, Haryana

  // Get address from coordinates using reverse geocoding
  const getAddressFromCoords = useCallback(async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      );
      const data = await response.json();
      if (data && data.display_name) {
        setAddress(data.display_name);
      }
    } catch (error) {
      console.error("Error getting address:", error);
    }
  }, []);

  // Initialize map with better error handling and location detection
  useEffect(() => {
    let isMounted = true;

    // Load Leaflet CSS
    const link = document.createElement("link");
    link.href = "https://unpkg.com/leaflet@1.7.1/dist/leaflet.css";
    link.rel = "stylesheet";
    document.head.appendChild(link);

    // Load Leaflet JS
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.7.1/dist/leaflet.js";
    script.onload = () => {
      if (!isMounted) return;

      // Function to initialize the map with given coordinates
      const initializeMap = (initialCoords, isUserLocation = false) => {
        if (!isMounted) return;
        
        const newMap = window.L.map('map-container').setView(initialCoords, 15);
        window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(newMap);

        // Custom marker icon for better visibility
        const customIcon = window.L.divIcon({
          html: '<div style="background: #dc2626; width: 20px; height: 20px; border-radius: 50%; border: 3px solid white; box-shadow: 0 2px 4px rgba(0,0,0,0.3);"></div>',
          iconSize: [20, 20],
          className: 'custom-marker'
        });

        const newMarker = window.L.marker(initialCoords, { 
          draggable: true,
          icon: customIcon 
        }).addTo(newMap);

        newMarker.on('dragend', (e) => {
          const coords = e.target.getLatLng();
          const newLat = coords.lat.toFixed(6);
          const newLng = coords.lng.toFixed(6);
          
          setReportData(prev => ({
            ...prev,
            lat: newLat,
            lng: newLng,
            timestamp: Date.now(),
          }));
          
          getAddressFromCoords(newLat, newLng);
        });

        // Add click event to map to move marker
        newMap.on('click', (e) => {
          const coords = e.latlng;
          newMarker.setLatLng(coords);
          setReportData(prev => ({
            ...prev,
            lat: coords.lat.toFixed(6),
            lng: coords.lng.toFixed(6),
            timestamp: Date.now(),
          }));
          getAddressFromCoords(coords.lat.toFixed(6), coords.lng.toFixed(6));
        });

        setMap(newMap);
        setMarker(newMarker);
        
        setReportData(prev => ({
          ...prev,
          lat: initialCoords[0].toFixed(6),
          lng: initialCoords[1].toFixed(6),
          timestamp: Date.now(),
        }));

        if (isUserLocation) {
          getAddressFromCoords(initialCoords[0], initialCoords[1]);
        }

        setIsLoadingLocation(false);
      };

      // Enhanced geolocation with better options
      if (navigator.geolocation) {
        setLocationStatus("Detecting your location...");
        
        const options = {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 300000 // 5 minutes
        };

        navigator.geolocation.getCurrentPosition(
          (position) => {
            if (!isMounted) return;
            const userLocation = [position.coords.latitude, position.coords.longitude];
            initializeMap(userLocation, true);
            setLocationStatus("Current location detected!");
            setLocationError(false);
          },
          (error) => {
            if (!isMounted) return;
            console.error("Geolocation error:", error);
            let errorMessage = "Unable to detect location. ";
            
            switch(error.code) {
              case error.PERMISSION_DENIED:
                errorMessage += "Location access denied. Please enable location services.";
                break;
              case error.POSITION_UNAVAILABLE:
                errorMessage += "Location information unavailable.";
                break;
              case error.TIMEOUT:
                errorMessage += "Location request timed out.";
                break;
              default:
                errorMessage += "Unknown location error.";
                break;
            }
            
            setLocationStatus(errorMessage);
            setLocationError(true);
            initializeMap(defaultLocation);
          },
          options
        );
      } else {
        setLocationStatus("Geolocation not supported by your browser.");
        setLocationError(true);
        initializeMap(defaultLocation);
      }
    };
    
    document.body.appendChild(script);

    return () => {
      isMounted = false;
      if (map) {
        map.remove();
      }
      if (document.head.contains(link)) {
        document.head.removeChild(link);
      }
      if (document.body.contains(script)) {
        document.body.removeChild(script);
      }
    };
  }, []);

  // Effect to sync map marker with manual input fields
  useEffect(() => {
    if (map && marker) {
      const lat = parseFloat(reportData.lat);
      const lng = parseFloat(reportData.lng);
      if (!isNaN(lat) && !isNaN(lng)) {
        marker.setLatLng([lat, lng]);
        map.panTo([lat, lng]);
        getAddressFromCoords(lat, lng);
      }
    }
  }, [reportData.lat, reportData.lng, map, marker, getAddressFromCoords]);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Check file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setFormStatus("File size should be less than 10MB");
        return;
      }
      setReportData((prev) => ({ ...prev, file }));
      setFormStatus("");
    }
  };

  const handleLocationChange = (e) => {
    const { name, value } = e.target;
    setReportData((prev) => ({
      ...prev,
      [name]: value,
      timestamp: Date.now(),
    }));
  };

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      setFormStatus("Geolocation is not supported by your browser");
      return;
    }

    setIsLoadingLocation(true);
    setLocationStatus("Getting your current location...");

    const options = {
      enableHighAccuracy: true,
      timeout: 10000,
      maximumAge: 0
    };

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const userLocation = [position.coords.latitude, position.coords.longitude];
        setReportData(prev => ({
          ...prev,
          lat: userLocation[0].toFixed(6),
          lng: userLocation[1].toFixed(6),
          timestamp: Date.now(),
        }));
        
        if (map && marker) {
          marker.setLatLng(userLocation);
          map.panTo(userLocation);
        }
        
        setLocationStatus("Current location updated!");
        setLocationError(false);
        setIsLoadingLocation(false);
        getAddressFromCoords(userLocation[0], userLocation[1]);
      },
      (error) => {
        console.error("Geolocation error:", error);
        setLocationStatus("Unable to get current location");
        setLocationError(true);
        setIsLoadingLocation(false);
      },
      options
    );
  };

  const handleSubmitReport = async (e) => {
    e.preventDefault();

    // Validation
    if (!reportData.description.trim()) {
      setFormStatus("Please provide a hazard description");
      return;
    }

    if (reportData.lat === "0" && reportData.lng === "0") {
      setFormStatus("Please set the location on the map");
      return;
    }

    const formData = new FormData();
    formData.append("description", reportData.description);
    formData.append("hazardType", reportData.hazardType);
    formData.append("lat", reportData.lat);
    formData.append("lng", reportData.lng);
    if (reportData.timestamp) {
      formData.append("timestamp", reportData.timestamp);
    }
    if (reportData.file) {
     if (reportData.file.type.startsWith("image/")) {
     formData.append("photo", reportData.file);  // 👈 matches backend
     } else if (reportData.file.type.startsWith("video/")) {
    formData.append("video", reportData.file);  // 👈 matches backend
  }
}
 for (let pair of formData.entries()) {
    console.log(pair[0], pair[1]);
  }
    try {
      setFormStatus("Submitting report...");
      const res = await fetch("http://localhost:5000/report", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      setFormStatus(data.message || "Report submitted successfully!");
      
      // Reset form after successful submission
      if (res.ok) {
        setTimeout(() => {
          setReportData({
            description: "",
            hazardType: "Flood",
            file: null,
            lat: "0",
            lng: "0",
            timestamp: null,
          });
          setFormStatus("");
          setAddress("");
        }, 2000);
      }
    } catch (err) {
      console.error(err);
      setFormStatus("Error submitting report. Please try again.");
    }
  };

  const hazardTypes = [
    { value: "Flood", icon: "🌊", color: "#1060e1ff" },
    { value: "Tsunami", icon: "🌊", color: "#dc2626" },
    { value: "High Tide", icon: "🌀", color: "#059669" },
    { value: "Storm", icon: "⛈️", color: "#7c2d12" },
    { value: "Landslide", icon: "🏔️", color: "#92400e" },
    { value: "Others", icon: "⚠️", color: "#0f41a5ff" }
  ];

  return (
    <div style={{ fontFamily: 'Inter, sans-serif', margin: 0, padding: 0, backgroundColor: '#f8fafc', minHeight: '100vh' }}>
      {/* Header */}
      <header style={{
        background: '#ffffff',
        padding: '1.5rem 2rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 1000,
        boxShadow: '0 2px 5px rgba(0, 0, 0, 0.1)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 600, fontSize: '1.25rem' }}>
          <div style={{
            width: '30px',
            height: '30px',
            backgroundColor: '#007bff',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: 'bold'
          }}>J</div>
          <span>JalRakshak</span>
        </div>
        <nav>
          <ul style={{ display: 'flex', gap: '2rem', listStyle: 'none', margin: 0, padding: 0 }}>
            <li>
              <button 
                onClick={() => window.location.href = "/"}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#333',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  padding: '0.5rem 1rem',
                  borderRadius: '0.5rem',
                  transition: 'background-color 0.3s'
                }}
                onMouseOver={(e) => e.target.style.backgroundColor = '#f0f2f5'}
                onMouseOut={(e) => e.target.style.backgroundColor = 'transparent'}
              >
                Home
              </button>
            </li>
            <li><a href="/report"  onClick={() => navigate('/')} style={{ color: '#007bff', textDecoration: 'none', fontWeight: 600 }}>Report Hazard</a></li>
            <li><a href="#emergency" style={{ color: '#333', textDecoration: 'none' }}>Emergency</a></li>
            <li><a href="/dashboard" style={{ color: '#333', textDecoration: 'none' }}>Live Dashboard</a></li>
            <li><a href="#contact" style={{ color: '#333', textDecoration: 'none' }}>Contact</a></li>
          </ul>
        </nav>
      </header>

      {/* Main Content */}
      <div style={{
        paddingTop: '6rem',
        minHeight: '100vh',
        backgroundColor: '#fff',
        padding: '2rem 3rem',
        boxSizing: 'border-box'
      }}>
          <h2 style={{
            fontSize: '2.5rem',
            fontWeight: 700,
            marginBottom: '3rem',
            textAlign: 'center',
            color: '#333',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.75rem'
          }}>
            <span style={{ color: '#dc2626', fontSize: '2.5rem' }}>⚠️</span>
            Report a Hazard in Seconds
          </h2>

          <div style={{ display: 'flex', gap: '4rem', minHeight: 'calc(100vh - 200px)' }}>
            {/* Left Column */}
            <div style={{ flex: '1', minWidth: '400px', paddingRight: '2rem' }}>
              {/* Description */}
              <div style={{ marginBottom: '2.5rem' }}>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  fontWeight: 600,
                  color: '#555'
                }}>Hazard Description *</label>
                <textarea
                  placeholder="e.g., HIGH TIDES, EMERGENCY , water level rising rapidly..."
                  rows="4"
                  value={reportData.description}
                  onChange={(e) => setReportData({ ...reportData, description: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '1rem',
                    borderRadius: '0.75rem',
                    border: '2px solid #e2e8f0',
                    backgroundColor: '#f8fafc',
                    color: '#333',
                    boxSizing: 'border-box',
                    fontSize: '1rem',
                    fontFamily: 'inherit',
                    resize: 'vertical',
                    minHeight: '100px',
                    outline: 'none',
                    transition: 'border-color 0.2s'
                  }}
                  onFocus={(e) => e.target.style.borderColor = '#007bff'}
                  onBlur={(e) => e.target.style.borderColor = '#e2e8f0'}
                />
              </div>

              {/* File Upload */}
              <div style={{ marginBottom: '2rem' }}>
                <label style={{
                  display: 'block',
                  marginBottom: '0.5rem',
                  fontWeight: 600,
                  color: '#555'
                }}>Upload Photo or Video</label>
                <div style={{ display: 'flex', gap: '1rem' }}>
                  <label style={{
                    flex: 1,
                    backgroundColor: '#007bff',
                    color: 'white',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.75rem',
                    cursor: 'pointer',
                    fontWeight: 600,
                    textAlign: 'center',
                    transition: 'background-color 0.3s',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem'
                  }}>
                    <input
                      type="file"
                      accept="image/*,video/*"
                      style={{ display: 'none' }}
                      onChange={handleFileChange}
                    />
                    <Upload size={18} />
                    Choose File
                  </label>
                </div>
                {reportData.file && (
                  <div style={{
                    marginTop: '0.75rem',
                    padding: '0.5rem',
                    backgroundColor: '#f0f9ff',
                    borderRadius: '0.5rem',
                    border: '1px solid #e0f2fe',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                  }}>
                    <CheckCircle size={16} color="#059669" />
                    <span style={{ color: '#0369a1', fontSize: '0.9rem' }}>
                      {reportData.file.name}
                    </span>
                  </div>
                )}
              </div>

              {/* Hazard Type */}
              <div style={{ marginBottom: '2.5rem' }}>
                <label style={{
                  display: 'block',
                  marginBottom: '0.75rem',
                  fontWeight: 600,
                  color: '#555'
                }}>Hazard Type *</label>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))',
                  gap: '0.75rem'
                }}>
                  {hazardTypes.map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      onClick={() => setReportData({ ...reportData, hazardType: type.value })}
                      style={{
                        backgroundColor: reportData.hazardType === type.value ? type.color : '#f8fafc',
                        color: reportData.hazardType === type.value ? 'white' : '#64748b',
                        border: `2px solid ${reportData.hazardType === type.value ? type.color : '#e2e8f0'}`,
                        borderRadius: '0.75rem',
                        padding: '0.75rem 0.5rem',
                        cursor: 'pointer',
                        transition: 'all 0.2s',
                        fontSize: '0.9rem',
                        fontWeight: 600,
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '0.25rem'
                      }}
                    >
                      <span style={{ fontSize: '1.25rem' }}>{type.icon}</span>
                      {type.value}
                    </button>
                  ))}
                </div>
              </div>

              {/* Submit Button - Moved here */}
              <button
                onClick={handleSubmitReport}
                disabled={!reportData.description.trim() || (reportData.lat === "0" && reportData.lng === "0")}
                style={{
                  backgroundColor: '#f80101ff',
                  color: 'white',
                  padding: '1.25rem 2.5rem',
                  borderRadius: '12px',
                  width: '100%',
                  fontWeight: 700,
                  fontSize: '1.2rem',
                  transition: 'all 0.3s',
                  border: 'none',
                  cursor: 'pointer',
                  opacity: (!reportData.description.trim() || (reportData.lat === "0" && reportData.lng === "0")) ? 0.6 : 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.75rem',
                  boxShadow: '0 4px 12px rgba(127, 29, 29, 0.3)'
                }}
                onMouseOver={(e) => {
                  if (!e.target.disabled) {
                    e.target.style.backgroundColor = '#991b1b';
                    e.target.style.transform = 'translateY(-2px)';
                    e.target.style.boxShadow = '0 6px 16px rgba(127, 29, 29, 0.4)';
                  }
                }}
                onMouseOut={(e) => {
                  e.target.style.backgroundColor = '#7f1d1d';
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 4px 12px rgba(127, 29, 29, 0.3)';
                }}
              >
                <AlertCircle size={22} />
                Submit Emergency Report
              </button>

              {formStatus && (
                <div style={{
                  marginTop: '1.5rem',
                  padding: '1rem',
                  textAlign: 'center',
                  fontWeight: 600,
                  borderRadius: '0.5rem',
                  backgroundColor: formStatus.includes('Error') || formStatus.includes('Unable') ? '#fef2f2' : '#f0f9ff',
                  color: formStatus.includes('Error') || formStatus.includes('Unable') ? '#dc2626' : '#0369a1',
                  border: `1px solid ${formStatus.includes('Error') || formStatus.includes('Unable') ? '#fecaca' : '#bae6fd'}`
                }}>
                  {formStatus}
                </div>
              )}
            </div>

            {/* Right Column */}
            <div style={{ flex: '1', minWidth: '400px', paddingLeft: '2rem' }}>
              <div style={{ marginBottom: '2rem' }}>
                <label style={{
                  display: 'block',
                  marginBottom: '0.75rem',
                  fontWeight: 600,
                  color: '#555',
                  fontSize: '1.1rem'
                }}>Location *</label>
                
                {/* Location Status - Made bigger */}
                <div style={{
                  padding: '1.25rem 1.5rem',
                  backgroundColor: locationError ? '#fef2f2' : '#f0f9ff',
                  borderRadius: '0.75rem',
                  marginBottom: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.75rem',
                  border: `2px solid ${locationError ? '#fecaca' : '#bae6fd'}`,
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)'
                }}>
                  {isLoadingLocation ? (
                    <Loader size={20} className="animate-spin" color="#007bff" />
                  ) : locationError ? (
                    <AlertCircle size={20} color="#dc2626" />
                  ) : (
                    <CheckCircle size={20} color="#059669" />
                  )}
                  <span style={{
                    fontSize: '1.05rem',
                    fontWeight: 600,
                    color: locationError ? '#dc2626' : '#0369a1'
                  }}>
                    {locationStatus}
                  </span>
                  {!isLoadingLocation && (
                    <button
                      onClick={getCurrentLocation}
                      style={{
                        marginLeft: 'auto',
                        background: '#007bff',
                        color: 'white',
                        border: 'none',
                        borderRadius: '0.5rem',
                        padding: '0.5rem 0.75rem',
                        fontSize: '0.9rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.375rem',
                        transition: 'all 0.2s'
                      }}
                      onMouseOver={(e) => {
                        e.target.style.backgroundColor = '#0056b3';
                        e.target.style.transform = 'scale(1.05)';
                      }}
                      onMouseOut={(e) => {
                        e.target.style.backgroundColor = '#007bff';
                        e.target.style.transform = 'scale(1)';
                      }}
                    >
                      <MapPin size={14} />
                      Refresh
                    </button>
                  )}
                </div>

                {/* Map */}
                <div id="map-container" style={{
                  height: '400px',
                  borderRadius: '0.75rem',
                  border: '2px solid #e2e8f0',
                  marginBottom: '1rem',
                  overflow: 'hidden',
                  boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                }}></div>

                {/* Coordinates Input */}
                <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                  <input
                    type="text"
                    name="lat"
                    placeholder="Latitude"
                    value={reportData.lat}
                    onChange={handleLocationChange}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      borderRadius: '0.5rem',
                      border: '2px solid #e2e8f0',
                      backgroundColor: '#f8fafc',
                      fontSize: '0.9rem'
                    }}
                  />
                  <input
                    type="text"
                    name="lng"
                    placeholder="Longitude"
                    value={reportData.lng}
                    onChange={handleLocationChange}
                    style={{
                      flex: 1,
                      padding: '0.75rem',
                      borderRadius: '0.5rem',
                      border: '2px solid #e2e8f0',
                      backgroundColor: '#f8fafc',
                      fontSize: '0.9rem'
                    }}
                  />
                </div>

                {/* Address Display */}
                {address && (
                  <div style={{
                    padding: '0.75rem',
                    backgroundColor: '#f8fafc',
                    borderRadius: '0.5rem',
                    fontSize: '0.9rem',
                    color: '#64748b',
                    marginBottom: '1rem'
                  }}>
                    <strong>Address:</strong> {address}
                  </div>
                )}

                {/* Timestamp */}
                {reportData.timestamp && (
                  <div style={{
                    fontSize: '0.85rem',
                    color: '#6b7280',
                    fontStyle: 'italic'
                  }}>
                    Last updated: {new Date(reportData.timestamp).toLocaleString()}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    
  );
}

export default HazardReport;
