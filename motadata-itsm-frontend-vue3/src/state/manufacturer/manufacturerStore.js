import { defineStore } from 'pinia'
import { getManufacturerCatalogsApi } from '@/modules/asset-management/api/manufacturer-catalog-api'
import { lookupCacheStore } from '@/state/_lookup-cache'

export const useManufacturerStore = defineStore(
  'manufacturer',
  lookupCacheStore((filter, limit, offset, params) =>
    getManufacturerCatalogsApi(filter, limit, offset, params)
  )
)
