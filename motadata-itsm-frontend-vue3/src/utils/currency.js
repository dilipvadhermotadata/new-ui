import i18n from '@src/i18n'

/**
 * Formats a number as currency or plain number
 *
 * @param {number} amount - The numeric amount to format
 * @param {number|string} currencyId - The currency identifier (id, key, name, or code)
 * @param {Object} options - Additional options for formatting
 * @returns {string} - The formatted currency string
 */
export function formatCurrency(amount, currencyId, options = {}) {
  const locale = i18n.global.locale || 'en'
  const nfOptions = {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }

  // If currency is provided, add currency formatting
  if (currencyId) {
    nfOptions.style = 'currency'
    nfOptions.currency = typeof currencyId === 'string' ? currencyId : 'USD'
    nfOptions.currencyDisplay = 'symbol'
  }

  try {
    return new Intl.NumberFormat(locale, nfOptions).format(amount)
  } catch (e) {
    // Fallback to simple formatting
    return amount != null ? parseFloat(amount).toFixed(2) : ''
  }
}

export default {
  formatCurrency,
}
