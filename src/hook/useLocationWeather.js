// src/hooks/useLocationWeather.js
import { useState, useEffect, useCallback, useRef } from 'react';
import { weatherService, socialService, hazardService, locationService } from '../services/api';


export const useLocationWeather = (options = {}) => {
  const {
    autoUpdate = false,
    updateInterval = 300000, // 5 minutes
    enableSocialAnalytics = true,
    enableHazardTracking = true,
    watchPosition = false
  } = options;

  // Core state
  const [location, setLocation] = useState(null);
  const [weather, setWeather] = useState(null);
  const [locationDetails, setLocationDetails] = useState(null);
  const [socialAnalytics, setSocialAnalytics] = useState(null);
  const [hazards, setHazards] = useState(null);

  // Loading and error states
  const [isLocationLoading, setIsLocationLoading] = useState(false);
  const [isWeatherLoading, setIsWeatherLoading] = useState(false);
  const [isSocialLoading, setIsSocialLoading] = useState(false);
  const [isHazardsLoading, setIsHazardsLoading] = useState(false);

  const [locationError, setLocationError] = useState(null);
  const [weatherError, setWeatherError] = useState(null);
  const [socialError, setSocialError] = useState(null);
  const [hazardsError, setHazardsError] = useState(null);

  // Refs for cleanup
  const watchIdRef = useRef(null);
  const updateIntervalRef = useRef(null);

  // Get current location
  const getCurrentLocation = useCallback(async () => {
    setIsLocationLoading(true);
    setLocationError(null);
    
    try {
      const position = await locationService.getCurrentPosition();
      setLocation(position);
      return position;
    } catch (error) {
      setLocationError(error.message);
      throw error;
    } finally {
      setIsLocationLoading(false);
    }
  }, []);

  // Get location details (address, place info)
  const getLocationDetails = useCallback(async (lat, lon) => {
    if (!lat || !lon) return null;
    
    try {
      const details = await weatherService.getLocationDetails(lat, lon);
      setLocationDetails(details);
      return details;
    } catch (error) {
      console.error('Failed to get location details:', error);
      return null;
    }
  }, []);

  // Get weather data
  const getWeatherData = useCallback(async (lat, lon) => {
    if (!lat || !lon) return null;
    
    setIsWeatherLoading(true);
    setWeatherError(null);
    
    try {
      const weatherData = await weatherService.getCurrentWeather(lat, lon);
      setWeather(weatherData);
      return weatherData;
    } catch (error) {
      setWeatherError(error.message);
      throw error;
    } finally {
      setIsWeatherLoading(false);
    }
  }, []);

  // Get social media analytics
  const getSocialAnalytics = useCallback(async (lat, lon, locationName = '') => {
    if (!enableSocialAnalytics) return null;
    
    setIsSocialLoading(true);
    setSocialError(null);
    
    try {
      // Create search queries based on location
      const baseQuery = locationName || 'coastal ocean';
      const queries = [
        `${baseQuery} tsunami flood storm`,
        'ocean hazard warning',
        'coastal emergency alert'
      ];

      const results = await Promise.allSettled(
        queries.map(query => socialService.getCombinedSocialAnalytics(query, lat, lon))
      );

      const successfulResults = results
        .filter(result => result.status === 'fulfilled')
        .map(result => result.value);

      if (successfulResults.length > 0) {
        // Combine all results
        const combinedData = combineMultipleSocialResults(successfulResults);
        setSocialAnalytics(combinedData);
        return combinedData;
      } else {
        throw new Error('No social data available');
      }
    } catch (error) {
      setSocialError(error.message);
      console.error('Social analytics error:', error);
      return null;
    } finally {
      setIsSocialLoading(false);
    }
  }, [enableSocialAnalytics]);

  // Get hazard information
  const getHazardData = useCallback(async (lat, lon) => {
    if (!enableHazardTracking) return null;
    
    setIsHazardsLoading(true);
    setHazardsError(null);
    
    try {
      const hazardData = await hazardService.getCurrentHazards(lat, lon);
      setHazards(hazardData);
      return hazardData;
    } catch (error) {
      setHazardsError(error.message);
      console.error('Hazard data error:', error);
      return null;
    } finally {
      setIsHazardsLoading(false);
    }
  }, [enableHazardTracking]);

  // Comprehensive data fetch
  const fetchAllData = useCallback(async (position = null) => {
    const currentPos = position || location;
    if (!currentPos) return;

    const { lat, lon } = currentPos;
    
    try {
      // Fetch location details first to get place name
      const details = await getLocationDetails(lat, lon);
      const locationName = details?.formatted_address?.split(',')[0] || '';

      // Fetch all data in parallel
      const promises = [
        getWeatherData(lat, lon),
        getSocialAnalytics(lat, lon, locationName),
        getHazardData(lat, lon)
      ];

      await Promise.allSettled(promises);
    } catch (error) {
      console.error('Error fetching comprehensive data:', error);
    }
  }, [location, getLocationDetails, getWeatherData, getSocialAnalytics, getHazardData]);

  // Initialize location and data
  const initialize = useCallback(async () => {
    try {
      const position = await getCurrentLocation();
      await fetchAllData(position);
      
      if (watchPosition) {
        startLocationWatch();
      }
      
      if (autoUpdate) {
        startAutoUpdate();
      }
    } catch (error) {
      console.error('Initialization failed:', error);
    }
  }, [getCurrentLocation, fetchAllData, watchPosition, autoUpdate]);

  // Start watching position changes
  const startLocationWatch = useCallback(() => {
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    watchIdRef.current = locationService.watchPosition(
      (newPosition) => {
        setLocation(newPosition);
        fetchAllData(newPosition);
      },
      (error) => {
        console.error('Position watch error:', error);
        setLocationError(error.message);
      }
    );
  }, [fetchAllData]);

  // Stop watching position
  const stopLocationWatch = useCallback(() => {
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  // Start auto-update interval
  const startAutoUpdate = useCallback(() => {
    if (updateIntervalRef.current) {
      clearInterval(updateIntervalRef.current);
    }

    updateIntervalRef.current = setInterval(() => {
      if (location) {
        fetchAllData();
      }
    }, updateInterval);
  }, [location, fetchAllData, updateInterval]);

  // Stop auto-update
  const stopAutoUpdate = useCallback(() => {
    if (updateIntervalRef.current) {
      clearInterval(updateIntervalRef.current);
      updateIntervalRef.current = null;
    }
  }, []);

  // Manual refresh
  const refresh = useCallback(async () => {
    if (location) {
      await fetchAllData();
    } else {
      await initialize();
    }
  }, [location, fetchAllData, initialize]);

  // Effect for initialization
  useEffect(() => {
    initialize();

    return () => {
      stopLocationWatch();
      stopAutoUpdate();
    };
  }, []); // Only run once on mount

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopLocationWatch();
      stopAutoUpdate();
    };
  }, [stopLocationWatch, stopAutoUpdate]);

  // Computed values
  const isLoading = isLocationLoading || isWeatherLoading || isSocialLoading || isHazardsLoading;
  const hasErrors = !!(locationError || weatherError || socialError || hazardsError);
  const isReady = !!(location && weather);

  // Weather insights
  const weatherInsights = weather ? generateWeatherInsights(weather) : null;
  
  // Risk assessment
  const riskAssessment = generateRiskAssessment(weather, hazards, socialAnalytics);

  return {
    // Core data
    location,
    weather,
    locationDetails,
    socialAnalytics,
    hazards,
    
    // Loading states
    isLocationLoading,
    isWeatherLoading,
    isSocialLoading,
    isHazardsLoading,
    isLoading,
    
    // Error states
    locationError,
    weatherError,
    socialError,
    hazardsError,
    hasErrors,
    
    // Status
    isReady,
    
    // Computed data
    weatherInsights,
    riskAssessment,
    
    // Actions
    getCurrentLocation,
    refresh,
    initialize,
    startLocationWatch,
    stopLocationWatch,
    startAutoUpdate,
    stopAutoUpdate,
    
    // Individual data fetchers
    getWeatherData,
    getSocialAnalytics,
    getHazardData,
    getLocationDetails
  };
};

// Helper functions
function combineMultipleSocialResults(results) {
  const combined = {
    totalPosts: 0,
    sentiment: { positive: 0, negative: 0, neutral: 0 },
    keywords: new Map(),
    platforms: { twitter: 0, reddit: 0 },
    trends: []
  };

  results.forEach(result => {
    if (result?.combinedAnalytics) {
      const analytics = result.combinedAnalytics;
      combined.totalPosts += analytics.totalPosts || 0;
      
      // Combine sentiment
      Object.keys(combined.sentiment).forEach(key => {
        combined.sentiment[key] += analytics.sentiment?.[key] || 0;
      });
      
      // Combine keywords
      analytics.keywords?.forEach(({ keyword, count }) => {
        combined.keywords.set(keyword, (combined.keywords.get(keyword) || 0) + count);
      });
      
      // Count platform posts
      if (result.twitter?.tweets) combined.platforms.twitter += result.twitter.tweets.length;
      if (result.reddit?.posts) combined.platforms.reddit += result.reddit.posts.length;
    }
  });

  // Convert keywords map to sorted array
  combined.keywords = Array.from(combined.keywords.entries())
    .sort(([,a], [,b]) => b - a)
    .slice(0, 15)
    .map(([keyword, count]) => ({ keyword, count }));

  return combined;
}

function generateWeatherInsights(weather) {
  if (!weather?.weather) return null;

  const current = weather.weather.current;
  const insights = [];

  // Temperature insights
  if (current.temperature_2m > 35) {
    insights.push({ type: 'warning', message: 'Extremely high temperature detected' });
  } else if (current.temperature_2m < 5) {
    insights.push({ type: 'warning', message: 'Very low temperature detected' });
  }

  // Wind insights
  if (current.wind_speed_10m > 25) {
    insights.push({ type: 'danger', message: 'High wind speeds - potential storm conditions' });
  } else if (current.wind_speed_10m > 15) {
    insights.push({ type: 'warning', message: 'Moderate winds detected' });
  }

  // Precipitation insights
  if (current.precipitation > 10) {
    insights.push({ type: 'warning', message: 'Heavy precipitation detected' });
  }

  // Pressure insights
  if (current.pressure_msl < 1000) {
    insights.push({ type: 'warning', message: 'Low atmospheric pressure - storm possible' });
  }

  // Air quality insights
  if (weather.airQuality?.data?.aqi > 150) {
    insights.push({ type: 'warning', message: 'Poor air quality detected' });
  }

  return insights;
}

function generateRiskAssessment(weather, hazards, social) {
  let riskLevel = 'low';
  let riskFactors = [];

  // Weather-based risk factors
  if (weather?.weather?.current) {
    const current = weather.weather.current;
    
    if (current.wind_speed_10m > 25) {
      riskFactors.push('High wind speeds');
      riskLevel = 'high';
    }
    
    if (current.precipitation > 10) {
      riskFactors.push('Heavy precipitation');
      if (riskLevel === 'low') riskLevel = 'medium';
    }
    
    if (current.pressure_msl < 1000) {
      riskFactors.push('Low atmospheric pressure');
      if (riskLevel === 'low') riskLevel = 'medium';
    }
  }

  // Hazard-based risk factors
  if (hazards?.hazards?.length > 0) {
    hazards.hazards.forEach(hazard => {
      riskFactors.push(`${hazard.type}: ${hazard.severity}`);
      if (hazard.severity === 'High' && riskLevel !== 'high') {
        riskLevel = 'high';
      } else if (hazard.severity === 'Moderate' && riskLevel === 'low') {
        riskLevel = 'medium';
      }
    });
  }

  // Social media sentiment risk factors
  if (social?.sentiment) {
    const negativeRatio = social.sentiment.negative / (social.totalPosts || 1);
    if (negativeRatio > 0.6) {
      riskFactors.push('High negative sentiment in social media');
      if (riskLevel === 'low') riskLevel = 'medium';
    }
  }

  return {
    level: riskLevel,
    factors: riskFactors,
    recommendations: generateRecommendations(riskLevel, riskFactors)
  };
}

function generateRecommendations(riskLevel, factors) {
  const recommendations = [];

  if (riskLevel === 'high') {
    recommendations.push('Stay indoors and avoid coastal areas');
    recommendations.push('Monitor official weather alerts closely');
    recommendations.push('Ensure emergency supplies are ready');
  } else if (riskLevel === 'medium') {
    recommendations.push('Stay updated on weather conditions');
    recommendations.push('Avoid unnecessary travel to coastal areas');
 } else {
    recommendations.push('Normal precautions apply');
    recommendations.push('Stay informed about local conditions');
  }

  // Factor-specific recommendations
  if (factors.some(f => f.includes('wind'))) {
    recommendations.push('Secure loose outdoor items');
  }
  
  if (factors.some(f => f.includes('precipitation'))) {
    recommendations.push('Avoid flood-prone areas');
  }

  return recommendations;
}

export default useLocationWeather;