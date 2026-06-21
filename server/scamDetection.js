import axios from 'axios';

/**
 * Pure function rule engine to assess scam risk based on listing text and rent details.
 * Returns a score between 0 (very likely scam) and 100 (very safe).
 */
export function calculateRuleBasedScore(listingText, rentAsked, avgRent) {
  let score = 80; // Start with a fairly good baseline
  
  if (!listingText) return score;
  
  const text = listingText.toLowerCase();

  // Keyword rules
  const negativeKeywords = [
    { words: ['western union', 'wire transfer', 'moneygram'], weight: -40 }, // High risk payment methods
    { words: ['out of town', 'out of country', 'away on business', 'currently overseas'], weight: -30 }, // Classic absentee landlord scam
    { words: ['no background check', 'no credit check required', 'skip credit'], weight: -15 }, // Suspiciously easy
    { words: ['send deposit to reserve', 'wire the deposit', 'transfer the money first'], weight: -30 }, // Advance fee fraud
    { words: ['too good to be true'], weight: -10 }
  ];

  const positiveKeywords = [
    { words: ['tour available', 'schedule a viewing', 'open house'], weight: 15 },
    { words: ['background check required', 'credit check', 'application fee'], weight: 10 },
    { words: ['property manager', 'managed by', 'leasing office'], weight: 10 }
  ];

  negativeKeywords.forEach(rule => {
    if (rule.words.some(w => text.includes(w))) score += rule.weight;
  });

  positiveKeywords.forEach(rule => {
    if (rule.words.some(w => text.includes(w))) score += rule.weight;
  });

  // Rent sanity check (Too good to be true?)
  if (rentAsked && avgRent) {
    const ratio = rentAsked / avgRent;
    if (ratio < 0.5) {
      score -= 30; // 50% below market average is extremely suspicious
    } else if (ratio < 0.7) {
      score -= 15; // 30% below market is somewhat suspicious
    }
  }

  // Bound the score between 0 and 100
  return Math.min(100, Math.max(0, score));
}

/**
 * Main wrapper function that runs the pure rules, and if ambiguous, calls Hugging Face.
 */
export async function analyzeScamRisk(listingText, rentAsked, avgRent) {
  const ruleScore = calculateRuleBasedScore(listingText, rentAsked, avgRent);

  // Threshold decision:
  // < 40: High risk based on rules alone, no need for LLM
  // > 70: Low risk based on rules, no need for LLM
  // 40 - 70: Ambiguous, could be a false positive or nuanced situation. Ask LLM.
  const isAmbiguous = ruleScore >= 40 && ruleScore <= 70;

  let finalScore = ruleScore;
  let llmAnalysis = null;
  let usedLlmFallback = false;
  let isMockData = false;

  if (isAmbiguous) {
    const apiKey = process.env.HUGGINGFACE_API_TOKEN;
    const isMock = !apiKey || apiKey.trim() === '' || apiKey.startsWith('your_');

    if (!isMock) {
      try {
        const response = await axios.post(
          'https://api-inference.huggingface.co/models/facebook/bart-large-mnli',
          {
            inputs: `Analyze this rental listing for scam risk. Rent asked: ${rentAsked}, Market average: ${avgRent}. Listing text: "${listingText}"`,
            parameters: { candidate_labels: ["scam", "legitimate"] }
          },
          {
            headers: { Authorization: `Bearer ${apiKey}` },
            timeout: 5000
          }
        );

        if (response.data && response.data.labels && response.data.scores) {
          const scamIndex = response.data.labels.indexOf('scam');
          const scamProb = response.data.scores[scamIndex];
          
          if (scamProb > 0.6) {
            finalScore -= 20;
            llmAnalysis = "LLM flagged potential scam language.";
          } else if (scamProb < 0.4) {
            finalScore += 10;
            llmAnalysis = "LLM considered the language legitimate.";
          }
          usedLlmFallback = true;
        } else {
           console.warn(`⚠️ Unexpected Hugging Face API response format. Using fallback rule score.`);
        }
      } catch (apiError) {
        console.error('Hugging Face API request failed:', apiError.message);
        isMockData = true;
      }
    } else {
      console.warn('⚠️ HUGGINGFACE_API_TOKEN is not configured; using local mock LLM fallback data.');
      usedLlmFallback = true;
      isMockData = true;
      
      if (listingText && listingText.length < 50) {
         finalScore -= 10;
         llmAnalysis = "Mock LLM: Listing is suspiciously short.";
      } else {
         finalScore += 5;
         llmAnalysis = "Mock LLM: Listing details seem adequate.";
      }
    }
  }

  finalScore = Math.min(100, Math.max(0, finalScore));

  return {
    score: finalScore,
    rule_score: ruleScore,
    used_llm_fallback: usedLlmFallback,
    is_mock_data: isMockData,
    llm_analysis: llmAnalysis,
    risk_level: finalScore >= 75 ? 'Low' : finalScore >= 45 ? 'Medium' : 'High'
  };
}
