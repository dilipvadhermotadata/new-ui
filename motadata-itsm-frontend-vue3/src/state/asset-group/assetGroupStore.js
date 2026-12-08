import { defineStore } from 'pinia'
import { getAssetGroupsApi } from '@/modules/asset-management/api/asset-group-api'
import { lookupCacheStore } from '@/state/_lookup-cache'

export const useAssetGroupStore = defineStore(
  'assetGroup',
  lookupCacheStore(
    (filter, limit, offset, params, scope) =>
      getAssetGroupsApi(scope, filter, limit, offset, params),
    { pageSize: 1000 }
  )
)
