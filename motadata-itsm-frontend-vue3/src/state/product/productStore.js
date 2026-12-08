import { defineStore } from 'pinia'
import { getProductCatalogsApi } from '@/modules/asset-management/api/product-catalog-api'
import { lookupCacheStore } from '@/state/_lookup-cache'

export const useProductStore = defineStore(
  'product',
  lookupCacheStore(
    (filter, limit, offset, params) => getProductCatalogsApi(filter, limit, offset, params),
    {
      pageSize: 1000,
    }
  )
)
