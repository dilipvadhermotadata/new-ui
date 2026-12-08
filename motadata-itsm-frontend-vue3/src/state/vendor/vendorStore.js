import { defineStore } from 'pinia'
import { getVendorCatalogsApi } from '@/modules/asset-management/api/vendor-catalog-api'
import { lookupCacheStore } from '@/state/_lookup-cache'

export const useVendorStore = defineStore(
  'vendor',
  lookupCacheStore(
    (filter, limit, offset, params) => getVendorCatalogsApi(filter, limit, offset, params),
    { pageSize: 1000, pageFilter: { displayName: '' } }
  )
)
