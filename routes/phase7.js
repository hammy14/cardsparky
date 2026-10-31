/**
 * Phase 7: International & Scale Routes
 * Tasks 1306-1317
 */

import express from 'express';
import InternationalizationService from '../src/services/internationalizationService.js';
import InternationalShippingService from '../src/services/internationalShippingService.js';
import ContentScalingService from '../src/services/contentScalingService.js';

const router = express.Router();
const i18nService = new InternationalizationService();
const shippingService = new InternationalShippingService();
const contentService = new ContentScalingService();

export function initializePhase7Routes(dbConfig) {
  i18nService.initialize(dbConfig);
  shippingService.initialize(dbConfig);
  contentService.initialize(dbConfig);
}

// ============ INTERNATIONALIZATION ROUTES (Tasks 1306-1307) ============

/**
 * GET /api/phase7/languages
 * Get all supported languages
 */
router.get('/languages', async (req, res) => {
  try {
    const languages = await i18nService.getSupportedLanguages();
    res.json(languages);
  } catch (error) {
    console.error('Error fetching languages:', error);
    res.status(500).json({ error: 'Failed to fetch languages' });
  }
});

/**
 * GET /api/phase7/user-language/:userId
 * Get user's language preference
 */
router.get('/user-language/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const language = await i18nService.getUserLanguage(parseInt(userId));
    res.json({ language });
  } catch (error) {
    console.error('Error fetching user language:', error);
    res.status(500).json({ error: 'Failed to fetch user language' });
  }
});

/**
 * POST /api/phase7/user-language/:userId
 * Set user's language preference
 */
router.post('/user-language/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { languageCode } = req.body;
    
    if (!languageCode) {
      return res.status(400).json({ error: 'Language code is required' });
    }

    const result = await i18nService.setUserLanguage(parseInt(userId), languageCode);
    res.json(result);
  } catch (error) {
    console.error('Error setting user language:', error);
    res.status(500).json({ error: 'Failed to set user language' });
  }
});

/**
 * GET /api/phase7/translations/:languageCode
 * Get all translations for a language
 */
router.get('/translations/:languageCode', async (req, res) => {
  try {
    const { languageCode } = req.params;
    const translations = await i18nService.getAllTranslations(languageCode);
    res.json(translations);
  } catch (error) {
    console.error('Error fetching translations:', error);
    res.status(500).json({ error: 'Failed to fetch translations' });
  }
});

/**
 * GET /api/phase7/currencies
 * Get all supported currencies
 */
router.get('/currencies', async (req, res) => {
  try {
    const currencies = await i18nService.getSupportedCurrencies();
    res.json(currencies);
  } catch (error) {
    console.error('Error fetching currencies:', error);
    res.status(500).json({ error: 'Failed to fetch currencies' });
  }
});

/**
 * GET /api/phase7/user-currency/:userId
 * Get user's currency preference
 */
router.get('/user-currency/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const currency = await i18nService.getUserCurrency(parseInt(userId));
    res.json({ currency });
  } catch (error) {
    console.error('Error fetching user currency:', error);
    res.status(500).json({ error: 'Failed to fetch user currency' });
  }
});

/**
 * POST /api/phase7/user-currency/:userId
 * Set user's currency preference
 */
router.post('/user-currency/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { currencyCode } = req.body;
    
    if (!currencyCode) {
      return res.status(400).json({ error: 'Currency code is required' });
    }

    const result = await i18nService.setUserCurrency(parseInt(userId), currencyCode);
    res.json(result);
  } catch (error) {
    console.error('Error setting user currency:', error);
    res.status(500).json({ error: 'Failed to set user currency' });
  }
});

/**
 * POST /api/phase7/convert-price
 * Convert price between currencies
 */
router.post('/convert-price', async (req, res) => {
  try {
    const { amount, fromCurrency, toCurrency } = req.body;
    
    if (!amount || !fromCurrency || !toCurrency) {
      return res.status(400).json({ error: 'Amount, fromCurrency, and toCurrency are required' });
    }

    const converted = await i18nService.convertPrice(amount, fromCurrency, toCurrency);
    res.json({ original: amount, converted, fromCurrency, toCurrency });
  } catch (error) {
    console.error('Error converting price:', error);
    res.status(500).json({ error: 'Failed to convert price' });
  }
});

/**
 * GET /api/phase7/regional-settings/:region
 * Get regional settings
 */
router.get('/regional-settings/:region', async (req, res) => {
  try {
    const { region } = req.params;
    const settings = await i18nService.getRegionalSettings(region);
    res.json(settings);
  } catch (error) {
    console.error('Error fetching regional settings:', error);
    res.status(500).json({ error: 'Failed to fetch regional settings' });
  }
});

// ============ INTERNATIONAL SHIPPING ROUTES (Task 1309) ============

/**
 * GET /api/phase7/shipping-countries
 * Get supported shipping countries
 */
router.get('/shipping-countries', async (req, res) => {
  try {
    const countries = await shippingService.getSupportedCountries();
    res.json(countries);
  } catch (error) {
    console.error('Error fetching shipping countries:', error);
    res.status(500).json({ error: 'Failed to fetch shipping countries' });
  }
});

/**
 * GET /api/phase7/shipping-rates/:countryCode
 * Get shipping rates for a country
 */
router.get('/shipping-rates/:countryCode', async (req, res) => {
  try {
    const { countryCode } = req.params;
    const { weight = 1 } = req.query;
    
    const rates = await shippingService.getShippingRates(countryCode, parseFloat(weight));
    res.json(rates);
  } catch (error) {
    console.error('Error fetching shipping rates:', error);
    res.status(500).json({ error: 'Failed to fetch shipping rates' });
  }
});

/**
 * POST /api/phase7/shipping-label
 * Create international shipping label
 */
router.post('/shipping-label', async (req, res) => {
  try {
    const { orderId, countryCode, weight, carrier } = req.body;
    
    if (!orderId || !countryCode || !weight) {
      return res.status(400).json({ error: 'orderId, countryCode, and weight are required' });
    }

    const label = await shippingService.createShippingLabel(orderId, countryCode, weight, carrier);
    res.json(label);
  } catch (error) {
    console.error('Error creating shipping label:', error);
    res.status(500).json({ error: 'Failed to create shipping label' });
  }
});

/**
 * GET /api/phase7/customs-info/:countryCode
 * Get customs information for a country
 */
router.get('/customs-info/:countryCode', async (req, res) => {
  try {
    const { countryCode } = req.params;
    const info = await shippingService.getCustomsInfo(countryCode);
    res.json(info);
  } catch (error) {
    console.error('Error fetching customs info:', error);
    res.status(500).json({ error: 'Failed to fetch customs info' });
  }
});

/**
 * GET /api/phase7/duties-taxes/:countryCode
 * Calculate duties and taxes
 */
router.get('/duties-taxes/:countryCode', async (req, res) => {
  try {
    const { countryCode } = req.params;
    const { itemValue, itemType = 'collectible' } = req.query;
    
    if (!itemValue) {
      return res.status(400).json({ error: 'itemValue is required' });
    }

    const duties = await shippingService.calculateDutiesAndTaxes(countryCode, parseFloat(itemValue), itemType);
    res.json(duties);
  } catch (error) {
    console.error('Error calculating duties and taxes:', error);
    res.status(500).json({ error: 'Failed to calculate duties and taxes' });
  }
});

// ============ CONTENT SCALING ROUTES (Tasks 1311-1317) ============

/**
 * GET /api/phase7/youtube-videos
 * Get YouTube videos
 */
router.get('/youtube-videos', async (req, res) => {
  try {
    const { limit = 20, offset = 0 } = req.query;
    const videos = await contentService.getYouTubeVideos(parseInt(limit), parseInt(offset));
    res.json(videos);
  } catch (error) {
    console.error('Error fetching YouTube videos:', error);
    res.status(500).json({ error: 'Failed to fetch YouTube videos' });
  }
});

/**
 * GET /api/phase7/podcast-episodes
 * Get podcast episodes
 */
router.get('/podcast-episodes', async (req, res) => {
  try {
    const { limit = 20, offset = 0 } = req.query;
    const episodes = await contentService.getPodcastEpisodes(parseInt(limit), parseInt(offset));
    res.json(episodes);
  } catch (error) {
    console.error('Error fetching podcast episodes:', error);
    res.status(500).json({ error: 'Failed to fetch podcast episodes' });
  }
});

/**
 * GET /api/phase7/contributors
 * Get contributors
 */
router.get('/contributors', async (req, res) => {
  try {
    const { limit = 20, offset = 0 } = req.query;
    const contributors = await contentService.getContributors(parseInt(limit), parseInt(offset));
    res.json(contributors);
  } catch (error) {
    console.error('Error fetching contributors:', error);
    res.status(500).json({ error: 'Failed to fetch contributors' });
  }
});

/**
 * POST /api/phase7/apply-contributor
 * Apply to contributor program
 */
router.post('/apply-contributor', async (req, res) => {
  try {
    const { userId, name, bio, profileImageUrl } = req.body;
    
    if (!userId || !name) {
      return res.status(400).json({ error: 'userId and name are required' });
    }

    const result = await contentService.applyForContributor(userId, name, bio, profileImageUrl);
    res.json(result);
  } catch (error) {
    console.error('Error applying for contributor:', error);
    res.status(500).json({ error: 'Failed to apply for contributor' });
  }
});

/**
 * GET /api/phase7/user-content
 * Get user-generated content
 */
router.get('/user-content', async (req, res) => {
  try {
    const { limit = 20, offset = 0, contentType } = req.query;
    const content = await contentService.getUserGeneratedContent(parseInt(limit), parseInt(offset), contentType);
    res.json(content);
  } catch (error) {
    console.error('Error fetching user content:', error);
    res.status(500).json({ error: 'Failed to fetch user content' });
  }
});

/**
 * POST /api/phase7/submit-content
 * Submit user-generated content
 */
router.post('/submit-content', async (req, res) => {
  try {
    const { userId, contentType, title, description, contentUrl, thumbnailUrl } = req.body;
    
    if (!userId || !contentType || !title || !contentUrl) {
      return res.status(400).json({ error: 'userId, contentType, title, and contentUrl are required' });
    }

    const result = await contentService.submitUserContent(userId, contentType, title, description, contentUrl, thumbnailUrl);
    res.json(result);
  } catch (error) {
    console.error('Error submitting content:', error);
    res.status(500).json({ error: 'Failed to submit content' });
  }
});

/**
 * GET /api/phase7/content-stats
 * Get content statistics
 */
router.get('/content-stats', async (req, res) => {
  try {
    const stats = await contentService.getContentStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Error fetching content stats:', error);
    res.status(500).json({ error: 'Failed to fetch content stats' });
  }
});

export default router;
