import { defineStore } from 'pinia'
import { getComputerGroupsApi } from '@/modules/patch-management/patch-management-api'
import { lookupCacheStore } from '@/state/_lookup-cache'

export const useComputerGroupStore = defineStore(
  'computerGroup',
  lookupCacheStore((filter, limit, offset, params) =>
    getComputerGroupsApi(filter, limit, offset, params)
  )
)
