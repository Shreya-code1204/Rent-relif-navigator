import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;

export const supabase = (supabaseUrl && supabaseKey && !supabaseUrl.includes('your_')) 
  ? createClient(supabaseUrl, supabaseKey) 
  : null;

/**
 * Log a benchmark result to Supabase
 */
export async function logBenchmark(bhkType, neighborhood, estimatedRent, aiScore, ruleScore, totalScore) {
  if (!supabase) return null;
  
  try {
    const { data, error } = await supabase
      .from('rent_benchmarks')
      .insert([
        { 
          bhk_type: bhkType, 
          neighborhood: neighborhood,
          estimated_rent: estimatedRent,
          ai_score: aiScore,
          rule_score: ruleScore,
          total_score: totalScore
        }
      ])
      .select();
      
    if (error) throw error;
    return data;
  } catch (err) {
    console.error('Supabase logging error:', err.message);
    return null;
  }
}

/**
 * Log scraped listing to Supabase
 */
export async function logScrapedListing(listingData) {
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('scraped_listings')
      .insert([listingData])
      .select();
      
    if (error) throw error;
    return data;
  } catch (err) {
    console.error('Supabase insert error (scraped_listings):', err.message);
    return null;
  }
}

/**
 * Log nearby search history
 */
export async function logNearbySearch(originalNeighborhood, radiusKm) {
  if (!supabase) return null;

  try {
    const { data, error } = await supabase
      .from('nearby_searches')
      .insert([{
        original_neighborhood: originalNeighborhood,
        radius_km: radiusKm
      }])
      .select();
      
    if (error) throw error;
    return data;
  } catch (err) {
    console.error('Supabase insert error (nearby_searches):', err.message);
    return null;
  }
}
