import api from '@api'
import { transformCurrency } from '@data/currency'
import { portalPublicOrAdminPrefix } from '@utils/portal-path'

export function fetchCurrencyApi(params) {
  return api
    .get(
      `${portalPublicOrAdminPrefix(true)}/currency/enabled`,
      {},
      {
        params: {
          offset: 0,
          size: 1000,
        },
        notify: false,
      }
    )
    .then((data) => {
      return (data.objectList || []).map(transformCurrency)
    })
}

export function fetchAllCurrencyApi(params) {
  return api
    .get(
      `${portalPublicOrAdminPrefix(true)}/currency`,
      {},
      {
        params: {
          offset: 0,
          size: 1000,
        },
        notify: false,
      }
    )
    .then((data) => {
      return (data.objectList || []).map(transformCurrency)
    })
}
