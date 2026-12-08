import { defineStore } from 'pinia'
import { getRemoteOfficesApi } from '@/modules/patch-management/api/remote-office-api'
import { lookupCacheStore } from '@/state/_lookup-cache'

export const useRemoteOfficeStore = defineStore(
  'remoteOffice',
  lookupCacheStore(
    (filter, limit, offset, params) => getRemoteOfficesApi(filter, limit, offset, params),
    {
      pageSize: 1000,
    }
  )
)
