const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { TwitterApi } = require('twitter-api-v2');
const snoowrap = require('snoowrap');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// API Keys (Store these in .env file for security)
const GOOGLE_MAPS_API_KEY = 'AIzaSyC4Fc0b03-d0d6q_YCClk0h1PNoKN_TLg8';
const AQICN_API_KEY = 'a0db4e0da5ff17ff4b2d41b0ae5c8675f280fe34';
const TWITTER_BEARER_TOKEN = process.env.TWITTER_BEARER_TOKEN; // Add your bearer token
const REDDIT_CLIENT_ID = 'Nya9POziKwB01f42NkasuUJtDYx4bw';
const REDDIT_CLIENT_SECRET = process.env.REDDIT_CLIENT_SECRET; // Add your secret

// Twitter API client
const twitterClient = new TwitterApi(TWITTER_BEARER_TOKEN);

// Reddit API client
const reddit = new snoowrap({
  userAgent: 'OceanHazardBot/1.0.0',
  clientId: REDDIT_CLIENT_ID,
  clientSecret: REDDIT_CLIENT_SECRET,
  refreshToken: process.env.REDDIT_REFRESH_TOKEN // Add your refresh token
});

// 1. Weather API - OpenMeteo Integration
app.get('/api/weather/:lat/:lon', async (req, res) => {
  try {
    const { lat, lon } = req.params;
    
    const weatherResponse = await axios.get(`https://api.open-meteo.com/v1/forecast`, {
      params: {
        latitude: lat,
        longitude: lon,
        current: 'temperature_2m,apparent_temperature,relative_humidity_2m,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m',
        hourly: 'temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,wind_speed_10m,wind_direction_10m,weather_code',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max,uv_index_max',
        timezone: 'auto',
        past_days: 1,
        forecast_days: 7
      }
    });

    // Get air quality data
    const airQualityResponse = await axios.get(`https://api.waqi.info/feed/geo:${lat};${lon}/?token=${AQICN_API_KEY}`);
    
    res.json({
      weather: weatherResponse.data,
      airQuality: airQualityResponse.data,
      location: { lat: parseFloat(lat), lon: parseFloat(lon) }
    });
  } catch (error) {
    console.error('Weather API Error:', error.message);
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
});

// 2. Location Services - Google Maps Reverse Geocoding
app.get('/api/location/:lat/:lon', async (req, res) => {
  try {
    const { lat, lon } = req.params;
    
    const response = await axios.get(`https://maps.googleapis.com/maps/api/geocode/json`, {
      params: {
        latlng: `${lat},${lon}`,
        key: GOOGLE_MAPS_API_KEY
      }
    });

    if (response.data.results.length > 0) {
      const result = response.data.results[0];
      res.json({
        formatted_address: result.formatted_address,
        components: result.address_components,
        place_id: result.place_id,
        coordinates: { lat: parseFloat(lat), lon: parseFloat(lon) }
      });
    } else {
      res.status(404).json({ error: 'Location not found' });
    }
  } catch (error) {
    console.error('Geocoding Error:', error.message);
    res.status(500).json({ error: 'Failed to fetch location data' });
  }
});

// 3. Social Media Analytics - Twitter Integration
app.get('/api/social/twitter/:query', async (req, res) => {
  try {
    const { query } = req.params;
    const { lat, lon, radius = '50km' } = req.query;
    
    let searchParams = {
      query: `${query} (ocean OR tsunami OR flood OR storm OR coastal OR waves OR surge) -is:retweet lang:en`,
      max_results: 50,
      'tweet.fields': 'created_at,public_metrics,context_annotations,geo',
      'user.fields': 'location,verified,public_metrics'
    };

    // Add geolocation if provided
    if (lat && lon) {
      searchParams.query += ` point_radius:[${lon} ${lat} ${radius}]`;
    }

    const tweets = await twitterClient.v2.search(searchParams.query, searchParams);
    
    // Analyze sentiment and extract insights
    const analyzedTweets = tweets.data.map(tweet => ({
      id: tweet.id,
      text: tweet.text,
      created_at: tweet.created_at,
      metrics: tweet.public_metrics,
      sentiment: analyzeSentiment(tweet.text),
      hazard_keywords: extractHazardKeywords(tweet.text),
      location: tweet.geo || null
    }));

    res.json({
      tweets: analyzedTweets,
      meta: tweets.meta,
      analytics: {
        total_tweets: analyzedTweets.length,
        sentiment_distribution: getSentimentDistribution(analyzedTweets),
        top_keywords: getTopKeywords(analyzedTweets),
        hazard_types: getHazardTypes(analyzedTweets)
      }
    });
  } catch (error) {
    console.error('Twitter API Error:', error.message);
    res.status(500).json({ error: 'Failed to fetch Twitter data' });
  }
});

// 4. Social Media Analytics - Reddit Integration
app.get('/api/social/reddit/:query', async (req, res) => {
  try {
    const { query } = req.params;
    const { limit = 25, time = 'week' } = req.query;
    
    // Search relevant subreddits
    const subreddits = ['india', 'IndiaSpeaks', 'Kerala', 'TamilNadu', 'Mumbai', 'Chennai', 'weather', 'tsunami', 'naturaldisasters'];
    
    let allPosts = [];
    
    for (const subreddit of subreddits.slice(0, 5)) { // Limit to avoid rate limits
      try {
        const posts = await reddit.getSubreddit(subreddit)
          .search({
            query: `${query} ocean tsunami flood storm coastal`,
            time: time,
            limit: parseInt(limit) / 5
          });
        
        const processedPosts = posts.map(post => ({
          id: post.id,
          title: post.title,
          selftext: post.selftext,
          subreddit: post.subreddit.display_name,
          score: post.score,
          upvote_ratio: post.upvote_ratio,
          num_comments: post.num_comments,
          created_utc: post.created_utc,
          url: post.url,
          sentiment: analyzeSentiment(post.title + ' ' + post.selftext),
          hazard_keywords: extractHazardKeywords(post.title + ' ' + post.selftext)
        }));
        
        allPosts = allPosts.concat(processedPosts);
      } catch (subError) {
        console.error(`Error fetching from r/${subreddit}:`, subError.message);
      }
    }

    res.json({
      posts: allPosts,
      analytics: {
        total_posts: allPosts.length,
        sentiment_distribution: getSentimentDistribution(allPosts),
        top_keywords: getTopKeywords(allPosts),
        subreddit_distribution: getSubredditDistribution(allPosts)
      }
    });
  } catch (error) {
    console.error('Reddit API Error:', error.message);
    res.status(500).json({ error: 'Failed to fetch Reddit data' });
  }
});

// 5. Ocean Hazard Data - Mock INCOIS Integration
app.get('/api/hazards/current', async (req, res) => {
  try {
    const { lat, lon, radius = 100 } = req.query;
    
    // Mock INCOIS data structure
    const mockHazards = [
      {
        id: 'H001',
        type: 'High Waves',
        severity: 'Moderate',
        location: { lat: 19.0760, lon: 72.8777 },
        description: 'Wave height 3-4 meters expected',
        issued_at: new Date().toISOString(),
        valid_until: new Date(Date.now() + 24*60*60*1000).toISOString(),
        source: 'INCOIS'
      },
      {
        id: 'H002',
        type: 'Storm Surge',
        severity: 'High',
        location: { lat: 13.0827, lon: 80.2707 },
        description: 'Storm surge up to 2 meters along Chennai coast',
        issued_at: new Date().toISOString(),
        valid_until: new Date(Date.now() + 12*60*60*1000).toISOString(),
        source: 'INCOIS'
      }
    ];

    // Filter by location if provided
    let filteredHazards = mockHazards;
    if (lat && lon) {
      filteredHazards = mockHazards.filter(hazard => {
        const distance = calculateDistance(
          parseFloat(lat), parseFloat(lon),
          hazard.location.lat, hazard.location.lon
        );
        return distance <= radius;
      });
    }

    res.json({
      hazards: filteredHazards,
      total_active: filteredHazards.length,
      last_updated: new Date().toISOString()
    });
  } catch (error) {
    console.error('Hazards API Error:', error.message);
    res.status(500).json({ error: 'Failed to fetch hazard data' });
  }
});

// 6. User Reports Management
let userReports = []; // In production, use a database

app.post('/api/reports', (req, res) => {
  try {
    const { lat, lon, hazard_type, description, media_url, user_id } = req.body;
    
    const report = {
      id: `RPT_${Date.now()}`,
      lat: parseFloat(lat),
      lon: parseFloat(lon),
      hazard_type,
      description,
      media_url,
      user_id,
      timestamp: new Date().toISOString(),
      verified: false,
      votes: 0
    };
    
    userReports.push(report);
    
    res.json({
      success: true,
      report_id: report.id,
      message: 'Report submitted successfully'
    });
  } catch (error) {
    console.error('Report submission error:', error.message);
    res.status(500).json({ error: 'Failed to submit report' });
  }
});

app.get('/api/reports', (req, res) => {
  try {
    const { lat, lon, radius = 50, hazard_type } = req.query;
    
    let filteredReports = userReports;
    
    // Filter by location
    if (lat && lon) {
      filteredReports = filteredReports.filter(report => {
        const distance = calculateDistance(
          parseFloat(lat), parseFloat(lon),
          report.lat, report.lon
        );
        return distance <= radius;
      });
    }
    
    // Filter by hazard type
    if (hazard_type) {
      filteredReports = filteredReports.filter(report => 
        report.hazard_type === hazard_type
      );
    }
    
    res.json({
      reports: filteredReports,
      total: filteredReports.length
    });
  } catch (error) {
    console.error('Reports fetch error:', error.message);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// Helper Functions
function analyzeSentiment(text) {
  // Simple sentiment analysis - in production use proper NLP library
  const positiveWords = ['safe', 'clear', 'calm', 'normal', 'good', 'fine'];
  const negativeWords = ['danger', 'warning', 'flood', 'tsunami', 'storm', 'damage', 'emergency', 'evacuate'];
  
  const words = text.toLowerCase().split(/\W+/);
  const positiveCount = words.filter(word => positiveWords.includes(word)).length;
  const negativeCount = words.filter(word => negativeWords.includes(word)).length;
  
  if (negativeCount > positiveCount) return 'negative';
  if (positiveCount > negativeCount) return 'positive';
  return 'neutral';
}

function extractHazardKeywords(text) {
  const hazardKeywords = ['tsunami', 'flood', 'storm', 'surge', 'waves', 'cyclone', 'hurricane', 'tide', 'coastal', 'ocean', 'sea', 'water'];
  const words = text.toLowerCase().split(/\W+/);
  return words.filter(word => hazardKeywords.includes(word));
}

function getSentimentDistribution(items) {
  const distribution = { positive: 0, negative: 0, neutral: 0 };
  items.forEach(item => distribution[item.sentiment]++);
  return distribution;
}

function getTopKeywords(items) {
  const keywordCount = {};
  items.forEach(item => {
    item.hazard_keywords.forEach(keyword => {
      keywordCount[keyword] = (keywordCount[keyword] || 0) + 1;
    });
  });
  return Object.entries(keywordCount)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10)
    .map(([keyword, count]) => ({ keyword, count }));
}

function getHazardTypes(items) {
  const types = {};
  items.forEach(item => {
    item.hazard_keywords.forEach(keyword => {
      types[keyword] = (types[keyword] || 0) + 1;
    });
  });
  return types;
}

function getSubredditDistribution(posts) {
  const distribution = {};
  posts.forEach(post => {
    distribution[post.subreddit] = (distribution[post.subreddit] || 0) + 1;
  });
  return distribution;
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    apis: {
      weather: 'OpenMeteo',
      location: 'Google Maps',
      social: 'Twitter + Reddit',
      air_quality: 'AQICN'
    }
  });
});

app.listen(PORT, () => {
  console.log(`Ocean Hazard Reporting API Server running on port ${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});