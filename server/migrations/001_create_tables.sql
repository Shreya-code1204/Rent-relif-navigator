-- ============================================================
-- RentRelief Navigator — Database Schema
-- Run this script in Supabase SQL Editor (supabase.com → your project → SQL Editor)
-- ============================================================

-- 1. Neighborhood Benchmarks
-- Stores average rent data per neighborhood + BHK type
CREATE TABLE IF NOT EXISTS neighborhood_benchmarks (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  neighborhood TEXT NOT NULL,
  bhk_type TEXT NOT NULL,
  avg_rent NUMERIC(10, 2) NOT NULL,
  city TEXT NOT NULL DEFAULT 'Bangalore',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (neighborhood, bhk_type)
);

-- Seed with initial benchmark data (Bangalore neighborhoods)
INSERT INTO neighborhood_benchmarks (neighborhood, bhk_type, avg_rent, city) VALUES
  ('Koramangala',  '1BHK', 15000, 'Bangalore'),
  ('Koramangala',  '2BHK', 28000, 'Bangalore'),
  ('Koramangala',  '3BHK', 40000, 'Bangalore'),
  ('Indiranagar',  '1BHK', 18000, 'Bangalore'),
  ('Indiranagar',  '2BHK', 32000, 'Bangalore'),
  ('Indiranagar',  '3BHK', 48000, 'Bangalore'),
  ('HSR Layout',   '1BHK', 13000, 'Bangalore'),
  ('HSR Layout',   '2BHK', 24000, 'Bangalore'),
  ('HSR Layout',   '3BHK', 36000, 'Bangalore'),
  ('Whitefield',   '1BHK', 12000, 'Bangalore'),
  ('Whitefield',   '2BHK', 22000, 'Bangalore'),
  ('Whitefield',   '3BHK', 34000, 'Bangalore'),
  ('Marathahalli', '1BHK', 11000, 'Bangalore'),
  ('Marathahalli', '2BHK', 20000, 'Bangalore'),
  ('Marathahalli', '3BHK', 30000, 'Bangalore'),
  ('BTM Layout',   '1BHK', 12000, 'Bangalore'),
  ('BTM Layout',   '2BHK', 22000, 'Bangalore'),
  ('BTM Layout',   '3BHK', 33000, 'Bangalore'),
  ('Jayanagar',    '1BHK', 14000, 'Bangalore'),
  ('Jayanagar',    '2BHK', 26000, 'Bangalore'),
  ('Jayanagar',    '3BHK', 38000, 'Bangalore'),
  ('JP Nagar',     '1BHK', 11000, 'Bangalore'),
  ('JP Nagar',     '2BHK', 20000, 'Bangalore'),
  ('JP Nagar',     '3BHK', 30000, 'Bangalore'),
  ('Electronic City', '1BHK', 9000,  'Bangalore'),
  ('Electronic City', '2BHK', 16000, 'Bangalore'),
  ('Electronic City', '3BHK', 25000, 'Bangalore'),
  ('Yelahanka',    '1BHK', 10000, 'Bangalore'),
  ('Yelahanka',    '2BHK', 18000, 'Bangalore'),
  ('Yelahanka',    '3BHK', 28000, 'Bangalore'),
  ('Hebbal',       '1BHK', 14000, 'Bangalore'),
  ('Hebbal',       '2BHK', 25000, 'Bangalore'),
  ('Hebbal',       '3BHK', 37000, 'Bangalore'),
  ('Sarjapur Road','1BHK', 11000, 'Bangalore'),
  ('Sarjapur Road','2BHK', 20000, 'Bangalore'),
  ('Sarjapur Road','3BHK', 31000, 'Bangalore'),
  ('Bellandur',    '1BHK', 13000, 'Bangalore'),
  ('Bellandur',    '2BHK', 24000, 'Bangalore'),
  ('Bellandur',    '3BHK', 36000, 'Bangalore'),
  ('Bannerghatta Road', '1BHK', 10000, 'Bangalore'),
  ('Bannerghatta Road', '2BHK', 18000, 'Bangalore'),
  ('Bannerghatta Road', '3BHK', 28000, 'Bangalore')
ON CONFLICT (neighborhood, bhk_type) DO UPDATE SET
  avg_rent = EXCLUDED.avg_rent,
  updated_at = NOW();


-- 2. Scraped Listings
-- Stores individual rental listings found via web scraping
CREATE TABLE IF NOT EXISTS scraped_listings (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  source_url TEXT,
  neighborhood TEXT NOT NULL,
  bhk_type TEXT,
  rent_amount NUMERIC(10, 2),
  deposit NUMERIC(10, 2),
  area_sqft INTEGER,
  listing_title TEXT,
  owner_name TEXT,
  owner_phone TEXT,
  owner_email TEXT,
  owner_type TEXT DEFAULT 'Unknown', -- Owner / Agent / Builder / Unknown
  city TEXT NOT NULL DEFAULT 'Bangalore',
  scraped_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  raw_text_snippet TEXT
);

CREATE INDEX IF NOT EXISTS idx_scraped_listings_neighborhood ON scraped_listings (neighborhood);
CREATE INDEX IF NOT EXISTS idx_scraped_listings_bhk ON scraped_listings (bhk_type);


-- 3. Nearby Searches
-- Logs each nearby area search performed by users
CREATE TABLE IF NOT EXISTS nearby_searches (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  origin_neighborhood TEXT NOT NULL,
  bhk_type TEXT,
  radius_km NUMERIC(5, 1) NOT NULL DEFAULT 5.0,
  city TEXT NOT NULL DEFAULT 'Bangalore',
  results_count INTEGER NOT NULL DEFAULT 0,
  search_timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW()
);


-- 4. Search Results
-- Links a nearby search to the listings found
CREATE TABLE IF NOT EXISTS search_results (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  search_id BIGINT NOT NULL REFERENCES nearby_searches(id) ON DELETE CASCADE,
  listing_id BIGINT NOT NULL REFERENCES scraped_listings(id) ON DELETE CASCADE,
  distance_km NUMERIC(5, 1),
  rent_difference NUMERIC(10, 2)
);

CREATE INDEX IF NOT EXISTS idx_search_results_search ON search_results (search_id);


-- 5. Enable Row Level Security (RLS) but allow public read/insert for anon key
ALTER TABLE neighborhood_benchmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE scraped_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE nearby_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_results ENABLE ROW LEVEL SECURITY;

-- Policies: allow anon reads and inserts (this is a dev/demo app)
CREATE POLICY "Allow public read benchmarks" ON neighborhood_benchmarks FOR SELECT USING (true);
CREATE POLICY "Allow public insert benchmarks" ON neighborhood_benchmarks FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update benchmarks" ON neighborhood_benchmarks FOR UPDATE USING (true);

CREATE POLICY "Allow public read listings" ON scraped_listings FOR SELECT USING (true);
CREATE POLICY "Allow public insert listings" ON scraped_listings FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read searches" ON nearby_searches FOR SELECT USING (true);
CREATE POLICY "Allow public insert searches" ON nearby_searches FOR INSERT WITH CHECK (true);

CREATE POLICY "Allow public read results" ON search_results FOR SELECT USING (true);
CREATE POLICY "Allow public insert results" ON search_results FOR INSERT WITH CHECK (true);
