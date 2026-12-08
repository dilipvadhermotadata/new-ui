import { defineStore } from 'pinia'
import { getContractsApi } from '@/modules/contracts/contracts-api'
import { lookupCacheStore } from '@/state/_lookup-cache'

export const useContractStore = defineStore(
  'contract',
  lookupCacheStore(
    (filter, limit, offset, params) => getContractsApi(filter, limit, offset, params),
    { pageSize: 1000, pageFilter: { contractStatus: ['not_started', 'active'] } }
  )
)
