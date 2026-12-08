import { defineStore } from 'pinia'
import { packagesSearchByApi } from '@/modules/packages/packages-api'
import { lookupCacheStore } from '@/state/_lookup-cache'

export const usePackagesStore = defineStore(
  'packages',
  lookupCacheStore(
    (filter, limit, offset, params) => packagesSearchByApi(filter, limit, offset, params),
    {
      pageSize: 1000,
    }
  )
)
