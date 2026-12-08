import { defineStore } from 'pinia'
import { searchAssetTypesApi } from '@modules/asset-management/api/asset-type-api'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import { lookupCacheStore } from '@/state/_lookup-cache'
import Constants from '@constants'

export const useAssetTypeLookupStore = defineStore(
  'assetTypeLookup',
  lookupCacheStore((filter, limit, offset, params) =>
    searchAssetTypesApi(
      Constants.ASSET,
      'assettype',
      { quals: [buildRelationalQualificationStructure('id', 'in', filter.ids, 'long', 'db')] },
      limit,
      offset,
      params
    )
  )
)
