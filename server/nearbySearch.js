import axios from 'axios';
import puppeteer from 'puppeteer';
import { load } from 'cheerio';

/**
 * Known Bangalore neighborhoods with approximate lat/lng for distance calculations.
 * Used as a local geocoding fallback when Google API is unavailable.
 */
const BANGALORE_NEIGHBORHOODS = [
  { name: 'Koramangala',      lat: 12.9352, lng: 77.6245 },
  { name: 'Indiranagar',      lat: 12.9784, lng: 77.6408 },
  { name: 'HSR Layout',       lat: 12.9116, lng: 77.6389 },
  { name: 'Whitefield',       lat: 12.9698, lng: 77.7500 },
  { name: 'Marathahalli',     lat: 12.9591, lng: 77.6974 },
  { name: 'BTM Layout',       lat: 12.9166, lng: 77.6101 },
  { name: 'Jayanagar',        lat: 12.9250, lng: 77.5938 },
  { name: 'JP Nagar',         lat: 12.9063, lng: 77.5857 },
  { name: 'Electronic City',  lat: 12.8399, lng: 77.6770 },
  { name: 'Electronics City Phase 1', lat: 12.8400, lng: 77.6770 },
  { name: 'Yelahanka',        lat: 13.1007, lng: 77.5963 },
  { name: 'Hebbal',           lat: 13.0358, lng: 77.5970 },
  { name: 'Sarjapur Road',    lat: 12.9107, lng: 77.6831 },
  { name: 'Bellandur',        lat: 12.9255, lng: 77.6760 },
  { name: 'Bannerghatta Road',lat: 12.8876, lng: 77.5973 },
  { name: 'Malleshwaram',     lat: 13.0035, lng: 77.5647 },
  { name: 'Rajajinagar',      lat: 12.9910, lng: 77.5537 },
  { name: 'Basavanagudi',     lat: 12.9430, lng: 77.5745 },
  { name: 'Domlur',           lat: 12.9610, lng: 77.6387 },
  { name: 'CV Raman Nagar',   lat: 12.9860, lng: 77.6630 },
  { name: 'Old Airport Road', lat: 12.9600, lng: 77.6500 },
  { name: 'Banashankari',     lat: 12.9255, lng: 77.5468 },
  { name: 'Vijayanagar',      lat: 12.9700, lng: 77.5370 },
  { name: 'RT Nagar',         lat: 13.0210, lng: 77.5950 },
  { name: 'Hennur',           lat: 13.0450, lng: 77.6380 },
  { name: 'Thanisandra',      lat: 13.0600, lng: 77.6350 },
  { name: 'Nagarbhavi',       lat: 12.9600, lng: 77.5100 },
  { name: 'Kengeri',          lat: 12.9100, lng: 77.4850 },
  { name: 'Yelachenahalli',   lat: 12.8830, lng: 77.5720 },
  { name: 'Kadugodi',         lat: 12.9900, lng: 77.7600 },
  { name: 'KR Puram',         lat: 13.0070, lng: 77.6960 },
  { name: 'Electronics City Phase 2', lat: 12.8250, lng: 77.6700 }, // ~1.8km from E-City
  { name: 'Bommasandra',      lat: 12.8160, lng: 77.6830 },         // ~2.7km from E-City
  { name: 'Singasandra',      lat: 12.8750, lng: 77.6400 },         // ~5.5km from E-City
  { name: 'Hosa Road',        lat: 12.8640, lng: 77.6520 },         // ~3.8km from E-City
];

/**
 * Calculate Haversine distance between two lat/lng points in km.
 */
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Geocode a neighborhood name using Google Maps Geocoding API.
 * Returns { lat, lng } or null.
 */
async function geocodeNeighborhood(neighborhood, apiKey) {
  try {
    const response = await axios.get(
      'https://maps.googleapis.com/maps/api/geocode/json',
      {
        params: {
          address: `${neighborhood}, Bangalore, India`,
          key: apiKey
        },
        timeout: 5000
      }
    );

    if (response.data.status === 'OK' && response.data.results.length > 0) {
      const location = response.data.results[0].geometry.location;
      return { lat: location.lat, lng: location.lng };
    }
  } catch (err) {
    console.error('Geocoding failed:', err.message);
  }
  return null;
}

/**
 * Find nearby neighborhoods within a given radius.
 * Uses Google Geocoding when available, falls back to local coordinate database.
 */
export async function findNearbyAreas(neighborhood, radiusKm = 5, apiKey = null) {
  let originCoords = null;

  // Try Google Geocoding first
  if (apiKey && !apiKey.startsWith('your_')) {
    originCoords = await geocodeNeighborhood(neighborhood, apiKey);
  }

  // Fallback: check our local database
  if (!originCoords) {
    const localMatch = BANGALORE_NEIGHBORHOODS.find(
      (n) => n.name.toLowerCase() === neighborhood.toLowerCase().trim()
    );
    if (localMatch) {
      originCoords = { lat: localMatch.lat, lng: localMatch.lng };
    } else {
      // Default to Bangalore center if nothing matches
      originCoords = { lat: 12.9716, lng: 77.5946 };
    }
  }

  // Calculate distance from origin to every known neighborhood
  const nearbyAreas = BANGALORE_NEIGHBORHOODS
    .filter((n) => n.name.toLowerCase() !== neighborhood.toLowerCase().trim())
    .map((n) => ({
      name: n.name,
      lat: n.lat,
      lng: n.lng,
      distance_km: parseFloat(
        haversineDistance(originCoords.lat, originCoords.lng, n.lat, n.lng).toFixed(1)
      )
    }))
    .filter((n) => n.distance_km <= radiusKm)
    .sort((a, b) => a.distance_km - b.distance_km);

  return nearbyAreas;
}

/**
 * Scrape rental listings for a specific area from 99acres search.
 * Returns an array of listing objects.
 */
export async function scrapeListingsForArea(areaName, bhkType = '2BHK', city = 'Bangalore') {
  let browser;
  try {
    // Construct a 99acres search URL
    const bhkNum = bhkType.replace(/\D/g, '') || '2';
    const areaSlug = areaName.toLowerCase().replace(/\s+/g, '-');
    const searchUrl = `https://www.99acres.com/rent-property-in-${areaSlug}-${city.toLowerCase()}-ffid?bhk=${bhkNum}`;

    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-gpu']
    });

    const page = await browser.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    );

    await page.goto(searchUrl, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForSelector('body', { timeout: 5000 });

    const html = await page.content();
    const $ = load(html);

    const listings = [];

    // Try to extract listing cards from 99acres search results
    const listingSelectors = [
      '[class*="tupleNew"]',
      '[class*="srpTuple"]',
      '[class*="property-card"]',
      '.nb__cardWrap',
      'article',
      '[data-listing]'
    ];

    let listingElements = $([]);
    for (const sel of listingSelectors) {
      listingElements = $(sel);
      if (listingElements.length > 0) break;
    }

    listingElements.slice(0, 6).each((_, el) => {
      const card = $(el);
      const title = card.find('h2, h3, [class*="title"], [class*="name"]').first().text().trim();
      
      // Extract rent
      let rent = null;
      const priceText = card.find('[class*="price"], [class*="rent"], [class*="amount"]').first().text().trim();
      const rentMatch = priceText.match(/(?:₹|Rs\.?)\s*([0-9,]+)/i) || priceText.match(/\b([0-9]{2,3},[0-9]{2,3}|[0-9]{4,6})\b/);
      if (rentMatch) {
        rent = parseInt(rentMatch[1].replace(/,/g, ''), 10);
      }

      // Extract area sqft
      let areaSqft = null;
      const areaText = card.find('[class*="area"], [class*="size"], [class*="sqft"]').first().text().trim();
      const areaMatch = areaText.match(/([0-9,]+)\s*(?:sq\.?\s*ft|sqft)/i);
      if (areaMatch) {
        areaSqft = parseInt(areaMatch[1].replace(/,/g, ''), 10);
      }

      // Extract owner info
      const ownerDetails = extractOwnerFromCard($, card);

      // Extract source link
      let sourceUrl = card.find('a[href]').first().attr('href') || '';
      if (sourceUrl && !sourceUrl.startsWith('http')) {
        sourceUrl = `https://www.99acres.com${sourceUrl}`;
      }

      if (title || rent) {
        listings.push({
          listing_title: title || `${bhkType} in ${areaName}`,
          rent_amount: rent,
          bhk_type: bhkType,
          neighborhood: areaName,
          area_sqft: areaSqft,
          source_url: sourceUrl,
          owner_name: ownerDetails.name,
          owner_phone: ownerDetails.phone,
          owner_email: ownerDetails.email,
          owner_type: ownerDetails.type
        });
      }
    });

    return listings;
  } catch (err) {
    console.error(`Scraping failed for ${areaName}:`, err.message);
    return [];
  } finally {
    if (browser) await browser.close();
  }
}

/**
 * Extract owner/agent details from a listing card element.
 */
function extractOwnerFromCard($, card) {
  const details = { name: null, phone: null, email: null, type: 'Unknown' };

  // Try common selectors for owner info
  const nameSelectors = [
    '[class*="owner"]', '[class*="agent"]', '[class*="seller"]',
    '[class*="dealer"]', '[class*="posted"]', '[class*="contact-name"]'
  ];
  
  for (const sel of nameSelectors) {
    const text = card.find(sel).first().text().trim();
    if (text && text.length > 1 && text.length < 100) {
      details.name = text;
      break;
    }
  }

  // Detect owner type from text
  const fullText = card.text().toLowerCase();
  if (fullText.includes('owner')) details.type = 'Owner';
  else if (fullText.includes('agent') || fullText.includes('dealer') || fullText.includes('broker')) details.type = 'Agent';
  else if (fullText.includes('builder') || fullText.includes('developer')) details.type = 'Builder';

  // Try to find phone number pattern
  const phoneMatch = card.text().match(/(?:\+91|91|0)?[\s-]?[6-9]\d{9}/);
  if (phoneMatch) {
    details.phone = phoneMatch[0].trim();
  }

  // Try to find email pattern
  const emailMatch = card.text().match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  if (emailMatch) {
    details.email = emailMatch[0];
  }

  return details;
}

/**
 * Scrape owner details from a single listing page URL.
 * More thorough than card-level extraction.
 */
export async function scrapeOwnerDetails(url) {
  let browser;
  try {
    browser = await puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    });

    const page = await browser.newPage();
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    );

    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
    await page.waitForSelector('body', { timeout: 5000 });

    const html = await page.content();
    const $ = load(html);

    const details = {
      owner_name: null,
      owner_phone: null,
      owner_email: null,
      owner_type: 'Unknown',
      source_url: url,
      requires_login: false
    };

    // ---- 99acres specific selectors ----
    const acres99 = [
      { sel: '.agentDetailBlock .ownerName, .dealer_name, [class*="AgentName"]', field: 'owner_name' },
      { sel: '.agentDetailBlock .ownerContact, [class*="AgentPhone"], [class*="contactNumber"]', field: 'owner_phone' },
    ];

    // ---- MagicBricks specific selectors ----
    const magicBricks = [
      { sel: '.mb-ldp__dtl__name, [class*="seller-name"], [class*="agent-name"]', field: 'owner_name' },
      { sel: '.mb-ldp__dtl__cont, [class*="seller-phone"], [class*="agent-phone"]', field: 'owner_phone' },
    ];

    // ---- Housing.com specific selectors ----
    const housing = [
      { sel: '.seller-name, [class*="contactName"], [class*="ownerName"]', field: 'owner_name' },
      { sel: '.seller-details, [class*="contactPhone"]', field: 'owner_phone' },
    ];

    // ---- Generic selectors ----
    const generic = [
      { sel: '[class*="owner"], [class*="seller"], [class*="agent"], [class*="dealer"], [class*="posted-by"]', field: 'owner_name' },
    ];

    const allSelectors = [...acres99, ...magicBricks, ...housing, ...generic];

    for (const { sel, field } of allSelectors) {
      if (!details[field]) {
        const text = $(sel).first().text().trim();
        if (text && text.length > 1 && text.length < 150) {
          details[field] = text;
        }
      }
    }

    // Phone pattern search across the whole page
    if (!details.owner_phone) {
      const bodyText = $('body').text();
      const phoneMatch = bodyText.match(/(?:\+91|91|0)?[\s-]?[6-9]\d{9}/);
      if (phoneMatch) {
        details.owner_phone = phoneMatch[0].trim();
      }
    }

    // Email pattern search
    if (!details.owner_email) {
      const bodyText = $('body').text();
      const emailMatch = bodyText.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
      if (emailMatch) {
        details.owner_email = emailMatch[0];
      }
    }

    // Detect owner type
    const pageText = $('body').text().toLowerCase();
    if (pageText.includes('posted by owner') || pageText.includes('owner direct')) {
      details.owner_type = 'Owner';
    } else if (pageText.includes('agent') || pageText.includes('dealer') || pageText.includes('broker')) {
      details.owner_type = 'Agent';
    } else if (pageText.includes('builder') || pageText.includes('developer')) {
      details.owner_type = 'Builder';
    }

    // Detect login wall
    if (!details.owner_phone && !details.owner_name) {
      const hasLoginPrompt = pageText.includes('login to view') || pageText.includes('sign in') ||
        pageText.includes('register to view') || pageText.includes('view phone');
      if (hasLoginPrompt) {
        details.requires_login = true;
      }
    }

    return details;
  } catch (err) {
    console.error('Owner details scrape failed:', err.message);
    return {
      owner_name: null,
      owner_phone: null,
      owner_email: null,
      owner_type: 'Unknown',
      source_url: url,
      requires_login: false,
      error: err.message
    };
  } finally {
    if (browser) await browser.close();
  }
}

/**
 * Generate mock listings for an area when scraping is unavailable.
 */
export function generateMockListings(areaName, bhkType = '2BHK', count = 3) {
  const bhkNum = parseInt(bhkType) || 2;
  const baseRent = (bhkNum === 1 ? 12000 : bhkNum === 2 ? 22000 : 34000);
  const ownerTypes = ['Owner', 'Agent', 'Owner', 'Builder', 'Agent'];
  const firstNames = ['Rajesh', 'Priya', 'Amit', 'Sneha', 'Vikram', 'Anita', 'Suresh', 'Kavita'];
  const lastNames = ['Sharma', 'Patel', 'Kumar', 'Reddy', 'Singh', 'Nair', 'Gupta', 'Rao'];

  const listings = [];
  for (let i = 0; i < count; i++) {
    const variance = Math.round((Math.random() - 0.5) * baseRent * 0.4);
    const rent = baseRent + variance;
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const ownerType = ownerTypes[Math.floor(Math.random() * ownerTypes.length)];
    const sqft = 400 + (bhkNum * 300) + Math.round(Math.random() * 200);

    listings.push({
      listing_title: `${bhkType} Apartment in ${areaName} — ${sqft} sq.ft`,
      rent_amount: rent,
      bhk_type: bhkType,
      neighborhood: areaName,
      area_sqft: sqft,
      source_url: `https://www.99acres.com/mock-listing-${areaName.toLowerCase().replace(/\s/g, '-')}-${i + 1}`,
      owner_name: `${firstName} ${lastName}`,
      owner_phone: `+91 ${9000000000 + Math.floor(Math.random() * 999999999)}`,
      owner_email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@email.com`,
      owner_type: ownerType,
      is_mock: true
    });
  }

  return listings;
}
