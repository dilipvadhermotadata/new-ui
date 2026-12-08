import { defineStore } from 'pinia'
import { getAccessScopesApi } from '@/modules/access-scope/access-scope-api'
import { lookupCacheStore } from '@/state/_lookup-cache'

// The dropdown page holds enabled scopes only. Ids resolve whatever their state: one record per id
// serves every caller, and the Assign tab names disabled scopes too, so callers that show enabled
// scopes only filter on `enabled` themselves.
export const useAccessScopeStore = defineStore(
  'accessScope',
  lookupCacheStore((filter, limit, offset) => getAccessScopesApi(filter, limit, offset), {
    pageFilter: { filterType: 'enabled' },
  })
)
