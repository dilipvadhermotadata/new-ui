import { computed } from 'vue'
import i18n from '@/i18n'
import { useCurrencyComputed } from '@/state/currency'
import { useOrganizationComputed } from '@/state/organization'

export function useCurrencyFormatter() {
  const { organization } = useOrganizationComputed()
  const { currencyIdOptions: currencyOptions, allCurrencyIdOptions: allCurrencyOptions } =
    useCurrencyComputed()

  const enabledCurrencyFormat = computed(() => {
    return !!organization.value?.enabledCurrencyFormat
  })

  const currentLocale = computed(() => {
    // Fall back to 'en' if not set
    return i18n?.global?.locale?.value || 'en'
  })

  const resolveCurrencyCode = (currencyId) => {
    // Options are objects having id/key/name/code. The enabled list is checked first because
    // it is the one loaded everywhere; the full catalogue then covers a currency field
    // pointed at a currency the account has not enabled (or has since archived).
    if (currencyId) {
      const lists = [currencyOptions.value, allCurrencyOptions.value]
      for (const list of lists) {
        if (!Array.isArray(list)) {
          continue
        }
        const found = list.find(
          (c) => c?.id === currencyId || c?.key === currencyId || c?.name === currencyId
        )
        if (found) return found.code || found.name || null
      }
    }
    if (typeof currencyId === 'string') return currencyId
    return null
  }

  /**
   * @param {number} amount - Numeric amount to format
   * @param {number|string} currencyId - currency id/key/name/code
   * @param {('symbol'|'code')} mode - display mode when formatting switch is OFF
   * @param {Array<Object>} currencyOptions - optional list to resolve currency code
   * @returns {string}
   */
  const formatCurrency = (amount, currencyId, mode = 'symbol') => {
    const formatEnabled = enabledCurrencyFormat.value
    const locale = currentLocale.value || 'en'
    const nfOptions = { minimumFractionDigits: 2, maximumFractionDigits: 2 }

    const currencyCode = resolveCurrencyCode(currencyId)
    const codeForDisplay = currencyCode || ''

    // When formatEnabled is true, always format and show the symbol (never the code)
    if (formatEnabled) {
      if (currencyCode) {
        nfOptions.style = 'currency'
        nfOptions.currency = currencyCode
        nfOptions.currencyDisplay = 'symbol'
      }
      try {
        return new Intl.NumberFormat(locale, nfOptions).format(amount)
      } catch (e) {
        return amount != null ? parseFloat(amount).toFixed(2) : ''
      }
    }

    // When switch is OFF
    if (!formatEnabled) {
      if (mode === 'code') {
        // Show plain number and code
        return codeForDisplay
          ? `${amount != null ? parseFloat(amount).toFixed(2) : ''} ${codeForDisplay}`
          : amount != null
            ? parseFloat(amount).toFixed(2)
            : ''
      } else {
        // For 'symbol' (or default), show plain number only
        return amount != null ? parseFloat(amount).toFixed(2) : ''
      }
    }

    // fallback
    return amount != null ? parseFloat(amount).toFixed(2) : ''
  }

  return { formatCurrency }
}
