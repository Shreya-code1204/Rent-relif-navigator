import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { supabase } from './supabase.js';
import puppeteer from 'puppeteer';
import { load } from 'cheerio';
import { Client as GoogleMapsClient } from '@googlemaps/google-maps-services-js';
import axios from 'axios';
import { analyzeScamRisk } from './scamDetection.js';
import { findNearbyAreas, scrapeListingsForArea, scrapeOwnerDetails, generateMockListings } from './nearbySearch.js';
import { logNearbySearch, logScrapedListing, logBenchmark } from './supabaseClient.js';

const googleMapsClient = new GoogleMapsClient({});

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Basic middleware
app.use(cors({
  origin: process.env.CLIENT_URL || '*',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    message: 'Rental Analysis API is running smoothly'
  });
});

// Analyze rent asked endpoint
app.post('/api/analyze', async (req, res) => {
  try {
    const { neighborhood, rent_asked, bhk_type } = req.body;

    // Validate inputs
    if (!neighborhood || rent_asked === undefined || !bhk_type) {
      return res.status(400).json({
        error: 'Missing required parameters. Please provide neighborhood, rent_asked, and bhk_type.'
      });
    }

    const rentAskedNum = parseFloat(rent_asked);
    if (isNaN(rentAskedNum) || rentAskedNum <= 0) {
      return res.status(400).json({
        error: 'rent_asked must be a positive number.'
      });
    }

    let avgRent = null;
    let dbError = null;

    // Detect if database configuration is missing
    const isPlaceholder = !process.env.SUPABASE_URL || !process.env.SUPABASE_KEY;

    if (!isPlaceholder) {
      const { data, error } = await supabase
        .from('neighborhood_benchmarks')
        .select('avg_rent')
        .eq('neighborhood', neighborhood)
        .eq('bhk_type', bhk_type)
        .maybeSingle();

      dbError = error;
      if (data) {
        avgRent = parseFloat(data.avg_rent);
      }
    } else {
      console.warn('⚠️ Supabase credentials not fully configured; using local mock database.');
    }

    // Fallback Mock Database for smooth development experience
    if (isPlaceholder || dbError || avgRent === null) {
      if (dbError) {
        console.error('Supabase query failed:', dbError.message);
      }

      // Simple benchmark data for validation testing
      const mockDb = {
        'koramangala': { '1BHK': 15000, '2BHK': 28000, '3BHK': 40000 },
        'indiranagar': { '1BHK': 18000, '2BHK': 32000, '3BHK': 48000 },
        'hsr layout': { '1BHK': 13000, '2BHK': 24000, '3BHK': 36000 }
      };

      const searchKey = neighborhood.toLowerCase().trim();
      const searchBhk = bhk_type.toUpperCase().trim();

      if (mockDb[searchKey] && mockDb[searchKey][searchBhk]) {
        avgRent = mockDb[searchKey][searchBhk];
      } else {
        // Safe defaults depending on BHK count if query matches nothing
        avgRent = searchBhk.includes('1') ? 15000 : searchBhk.includes('2') ? 28000 : 40000;
      }
    }

    // Fair Rent Score Calculation
    let fairRentScore = 0;
    if (rentAskedNum <= avgRent) {
      // Below or equal to average: Score is scaled between 80 and 100
      const ratio = rentAskedNum / avgRent;
      fairRentScore = Math.round(80 + 20 * (1 - ratio));
    } else {
      // Exceeds average: Subtract score proportional to the deviation percentage
      // For instance, a 20% premium reduces score by 20 points from base 80
      const deviation = (rentAskedNum - avgRent) / avgRent;
      fairRentScore = Math.max(0, Math.round(80 - (100 * deviation)));
    }

    fairRentScore = Math.min(100, Math.max(0, fairRentScore));

    const results = {
      neighborhood,
      bhk_type,
      rent_asked: rentAskedNum,
      average_rent: avgRent,
      fair_rent_score: fairRentScore,
      is_mock_data: isPlaceholder || dbError || !process.env.SUPABASE_URL
    };

    // Log the benchmark to Supabase
    logBenchmark(bhk_type, neighborhood, avgRent, fairRentScore, 0, fairRentScore)
      .catch(e => console.error(e));

    return res.status(200).json(results);

  } catch (err) {
    console.error('Analysis endpoint error:', err);
    return res.status(500).json({
      error: 'An internal server error occurred while computing rent analysis.'
    });
  }
});

// Commute calculation endpoint
app.post('/api/commute', async (req, res) => {
  try {
    const { origin, destination } = req.body;

    // Validate inputs
    if (!origin || !destination) {
      return res.status(400).json({
        error: 'Missing required parameters. Please provide origin and destination.'
      });
    }

    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    const isMock = !apiKey || apiKey.trim() === '' || apiKey.startsWith('your_');

    if (!isMock) {
      try {
        const response = await axios.post(
          'https://routes.googleapis.com/directions/v2:computeRoutes',
          {
            origin: { address: origin },
            destination: { address: destination },
            travelMode: 'TRANSIT'
          },
          {
            headers: {
              'Content-Type': 'application/json',
              'X-Goog-Api-Key': apiKey,
              'X-Goog-FieldMask': 'routes.duration,routes.distanceMeters'
            },
            timeout: 5000
          }
        );

        const data = response.data;
        if (data.routes && data.routes.length > 0) {
          const route = data.routes[0];
          // duration comes as "1500s"
          const durationSeconds = parseInt(route.duration) || 0;
          const durationMins = Math.round(durationSeconds / 60);
          const distanceKm = ((route.distanceMeters || 0) / 1000).toFixed(1);

          return res.status(200).json({
            distance: `${distanceKm} km`,
            duration: `${durationMins} mins`,
            is_mock_data: false
          });
        } else {
          console.warn(`⚠️ Google Maps returned no routes. Using fallback mock commute calculation.`);
        }
      } catch (apiError) {
        console.error('Google Maps API request failed:', apiError.message);
      }
    } else {
      console.warn('⚠️ GOOGLE_MAPS_API_KEY is not configured; using local mock commute data.');
    }

    // Mock Fallback Data (returns realistic details based on address character lengths)
    const mockDistanceKm = Math.max(2, (origin.length + destination.length) % 15 + 4.5);
    const mockDurationMin = Math.round(mockDistanceKm * 3.5 + 10);

    return res.status(200).json({
      distance: `${mockDistanceKm.toFixed(1)} km`,
      duration: `${mockDurationMin} mins`,
      is_mock_data: true,
      message: !apiKey ? 'Using fallback mock commute data because GOOGLE_MAPS_API_KEY is missing.' : 'Using fallback mock commute data due to routing error.'
    });

  } catch (err) {
    console.error('Commute endpoint error:', err);
    return res.status(500).json({
      error: 'An internal server error occurred while calculating commute metrics.'
    });
  }
});

// Listing scraper endpoint
app.post('/api/scrape', async (req, res) => {
  let browser;
  try {
    const { url } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL parameter is required.' });
    }

    try {
      new URL(url);
    } catch (_) {
      return res.status(400).json({ error: 'Invalid URL format.' });
    }

    // Launch headless Chromium
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    );

    // Navigate to page
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForSelector('body', { timeout: 5000 });

    const html = await page.content();
    const $ = load(html);

    let rent = null;
    let bhkType = null;
    let neighborhood = null;

    // 1. Rent extraction
    const rentSelectors = [
      '[class*="price"]',
      '[class*="rent"]',
      '[id*="price"]',
      '[id*="rent"]',
      '.rent-value',
      '.price-value',
      'h1',
      'h2'
    ];

    for (const sel of rentSelectors) {
      $(sel).each((_, el) => {
        const text = $(el).text().trim();
        const match = text.match(/(?:₹|\$|Rs\.?)\s*([0-9,]+)/i) || text.match(/\b([0-9]{2,3},[0-9]{2,3}|[0-9]{4,6})\b/);
        if (match && !rent) {
          const rawNum = match[1].replace(/,/g, '');
          const val = parseInt(rawNum, 10);
          if (val > 100 && val < 500000) {
            rent = val;
          }
        }
      });
      if (rent) break;
    }

    // 2. BHK type extraction
    const bhkRegex = /\b([1-4])\s*(?:BHK|Bedroom|Bed|RK)\b/i;
    $('h1, h2, h3, p, span, div, li').each((_, el) => {
      if (bhkType) return;
      const text = $(el).text().trim();
      const match = text.match(bhkRegex);
      if (match) {
        const num = match[1];
        const label = text.toLowerCase().includes('rk') ? 'RK' : 'BHK';
        bhkType = `${num}${label}`;
      }
    });

    // 3. Neighborhood extraction
    const neighborhoodSelectors = [
      '.neighborhood',
      '.locality',
      '.sub-locality',
      '[class*="locality"]',
      '[class*="neighborhood"]',
      '.address',
      '[class*="address"]'
    ];

    for (const sel of neighborhoodSelectors) {
      const text = $(sel).first().text().trim();
      if (text) {
        neighborhood = text.replace(/\s+/g, ' ').substring(0, 100);
        break;
      }
    }

    if (!neighborhood) {
      $('h1, h2, p, span').each((_, el) => {
        if (neighborhood) return;
        const text = $(el).text().trim();
        const match = text.match(/\bin\s+([A-Za-z0-9\s]+(?:Layout|Nagar|Giri|Pura|Town|Sector|City|Koramangala|Indiranagar|HSR))/i);
        if (match) {
          neighborhood = match[1].trim();
        }
      });
    }

    return res.status(200).json({
      rent_amount: rent,
      bhk_type: bhkType,
      neighborhood: neighborhood
    });

  } catch (err) {
    console.warn('⚠️ Scraping failed or timed out; returning fallback mock data. Error:', err.message);
    return res.status(200).json({
      rent_asked: 14500,
      rent_amount: 14500,
      bhk_type: '1BHK',
      neighborhood: 'Electronics City Phase 1',
      description: "Ittina mahaveer is 1km from wipro ecity office. You have buzzing locality with shopping complexes. Well connected with bus, auto , yulu etc. Nearby schools. This lovely 1 bhk for rent is only 14,500 rupees & could be your new home. This 575 sqft. Home is on the 1st floor & comes with ample car and bike parking. What you are viewing is an apartment perfectly suited for families & bachelors. This home is fully furnished & very conveniently located. This home faces the north direction.",
      is_mock_data: true
    });
  } finally {
    if (browser) {
      await browser.close();
    }
  }
});

// Scam detection endpoint
app.post('/api/scam-detect', async (req, res) => {
  try {
    const { listing_text, rent_asked, neighborhood, bhk_type } = req.body;

    // Validate inputs
    if (!listing_text || rent_asked === undefined || !neighborhood || !bhk_type) {
      return res.status(400).json({
        error: 'Missing required parameters. Please provide listing_text, rent_asked, neighborhood, and bhk_type.'
      });
    }

    const rentAskedNum = parseFloat(rent_asked);
    
    // Fetch avgRent or calculate it
    let avgRent = null;
    let dbError = null;
    const isPlaceholder = !process.env.SUPABASE_URL || !process.env.SUPABASE_KEY;

    if (!isPlaceholder) {
      const { data, error } = await supabase
        .from('neighborhood_benchmarks')
        .select('avg_rent')
        .eq('neighborhood', neighborhood)
        .eq('bhk_type', bhk_type)
        .maybeSingle();

      dbError = error;
      if (data) {
        avgRent = parseFloat(data.avg_rent);
      }
    }

    if (isPlaceholder || dbError || avgRent === null) {
      const mockDb = {
        'koramangala': { '1BHK': 15000, '2BHK': 28000, '3BHK': 40000 },
        'indiranagar': { '1BHK': 18000, '2BHK': 32000, '3BHK': 48000 },
        'hsr layout': { '1BHK': 13000, '2BHK': 24000, '3BHK': 36000 }
      };

      const searchKey = neighborhood.toLowerCase().trim();
      const searchBhk = bhk_type.toUpperCase().trim();

      if (mockDb[searchKey] && mockDb[searchKey][searchBhk]) {
        avgRent = mockDb[searchKey][searchBhk];
      } else {
        avgRent = searchBhk.includes('1') ? 15000 : searchBhk.includes('2') ? 28000 : 40000;
      }
    }

    const scamResult = await analyzeScamRisk(listing_text, rentAskedNum, avgRent);

    return res.status(200).json(scamResult);

  } catch (err) {
    console.error('Scam detect endpoint error:', err);
    return res.status(500).json({
      error: 'An internal server error occurred while analyzing scam risk.'
    });
  }
});

// Nearby Listings Discovery endpoint
app.post('/api/nearby-listings', async (req, res) => {
  try {
    const { neighborhood, bhk_type, radius_km, city = 'Bangalore' } = req.body;

    if (!neighborhood || !bhk_type) {
      return res.status(400).json({ error: 'Missing neighborhood or bhk_type parameter.' });
    }

    const radius = radius_km || 5.0;
    const apiKey = process.env.GOOGLE_MAPS_API_KEY;

    // 1. Find nearby areas
    const nearbyAreas = await findNearbyAreas(neighborhood, radius, apiKey);

    // Log the search to Supabase
    logNearbySearch(neighborhood, radius).catch(e => console.error(e));

    // 2. Scrape/Mock listings for each area
    const results = [];
    const isMock = !process.env.SUPABASE_URL || !process.env.SUPABASE_KEY;

    for (const area of nearbyAreas.slice(0, 3)) { // Limit to top 3 nearest areas for performance
      let listings = [];
      try {
         listings = await scrapeListingsForArea(area.name, bhk_type, city);
         
         // Log each scraped listing
         if (listings.length > 0) {
            listings.forEach(listing => {
               if (!listing.is_mock) logScrapedListing(listing).catch(e => console.error(e));
            });
         }
      } catch (err) {
         console.warn(`Scraping failed for ${area.name}, using mock data.`);
      }
      
      if (listings.length === 0) {
         listings = generateMockListings(area.name, bhk_type, 3);
      }
      
      // Calculate avg rent for this area
      const avgRent = listings.length > 0 
        ? Math.round(listings.reduce((sum, l) => sum + l.rent_amount, 0) / listings.length)
        : null;

      results.push({
        area_name: area.name,
        distance_km: area.distance_km,
        avg_rent: avgRent,
        listings: listings
      });
    }

    return res.status(200).json({
      original_neighborhood: neighborhood,
      radius_km: radius,
      nearby_areas: results,
      is_mock_data: isMock,
      message: isMock ? 'Scraping is limited/unavailable. Using mock generated listings.' : undefined
    });

  } catch (err) {
    console.error('Nearby listings endpoint error:', err);
    return res.status(500).json({ error: 'An internal server error occurred while discovering nearby listings.' });
  }
});

// Owner Details Scraping endpoint
app.post('/api/owner-details', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ error: 'URL parameter is required.' });
    }

    try {
      new URL(url);
    } catch (_) {
      return res.status(400).json({ error: 'Invalid URL format.' });
    }

    // Attempt to scrape owner details
    const ownerDetails = await scrapeOwnerDetails(url);

    return res.status(200).json(ownerDetails);

  } catch (err) {
    console.error('Owner details endpoint error:', err);
    return res.status(500).json({ error: 'An internal server error occurred while extracting owner details.' });
  }
});

// Fallback for undefined routes
app.use((req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`=============================================`);
  console.log(`  Rental Analysis Server started successfully `);
  console.log(`  Port: http://localhost:${PORT}             `);
  console.log(`  Health Check: http://localhost:${PORT}/health`);
  console.log(`=============================================`);
});
