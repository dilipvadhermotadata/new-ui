import axios from 'axios'

/**
 * Fetch locale data from API
 * API returns a flat object with all translations
 *
 * @param {string} locale - The locale code (e.g., 'en', 'fr')
 * @param {Array} moduleNames - Array of module names to fetch translations for
 * @returns {Promise<Object>} The translation data
 */
export function getLocaleDataApi(locale, moduleNames = []) {
  return axios
    .post(`/api/public/frontend/lang/data/${locale}`, moduleNames)
    .then((response) => response.data)
    .catch((error) => {
      console.error('❌ Failed to fetch locale data:', error)
      throw error
    })
}
