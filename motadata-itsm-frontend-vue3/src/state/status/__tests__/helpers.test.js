import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

// Must mock all dependencies before the store / helpers are imported
vi.mock('@state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({
    availableModules: ['request', 'problem', 'change', 'release', 'asset'],
  })),
}))

vi.mock('../api.js', () => ({
  fetchStatusesApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

describe('status/helpers.js', () => {
  let useStatusStore
  let useStatusComputed
  let useStatusMethods

  beforeEach(async () => {
    vi.clearAllMocks()

    const pinia = createPinia()
    setActivePinia(pinia)

    const storeMod = await import('../statusStore.js')
    useStatusStore = storeMod.useStatusStore

    const helpersMod = await import('../helpers.js')
    useStatusComputed = helpersMod.useStatusComputed
    useStatusMethods = helpersMod.useStatusMethods
  })

  describe('useStatusComputed', () => {
    it('returns an object with computed properties for all modules', () => {
      const store = useStatusStore()
      const computed = useStatusComputed()

      expect(computed).toHaveProperty('requestStatus')
      expect(computed).toHaveProperty('problemStatus')
      expect(computed).toHaveProperty('changeStatus')
      expect(computed).toHaveProperty('releaseStatus')
      expect(computed).toHaveProperty('taskStatus')
      expect(computed).toHaveProperty('assetStatus')
      expect(computed).toHaveProperty('cmdbStatus')
      expect(computed).toHaveProperty('purchaseStatus')
      expect(computed).toHaveProperty('asset_movementStatus')
    })

    it('requestStatus.value reflects store getRequestStatus', () => {
      const store = useStatusStore()
      store.statuses['request'] = [
        { id: 1, name: 'Open', color: '#green', systemName: 'open', archived: false, default: true, runSla: true, supportPortalStatusName: 'Open' },
      ]
      const computed = useStatusComputed()
      const statuses = computed.requestStatus.value
      expect(statuses).toHaveLength(1)
      expect(statuses[0].id).toBe(1)
    })

    it('problemStatus.value reflects store getProblemStatus', () => {
      const store = useStatusStore()
      store.statuses['problem'] = [
        { id: 2, name: 'Investigating', color: '#blue', systemName: 'investigating', archived: false, default: false, runSla: false, supportPortalStatusName: 'Investigating' },
      ]
      const computed = useStatusComputed()
      const statuses = computed.problemStatus.value
      expect(statuses).toHaveLength(1)
      expect(statuses[0].name).toBe('Investigating')
    })

    it('changeStatus.value reflects store getChangeStatus', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        { id: 3, name: 'Submitted', color: '#gray', systemName: 'submitted', archived: false, default: true, runSla: true, stage: 'submitted' },
      ]
      const computed = useStatusComputed()
      const statuses = computed.changeStatus.value
      expect(statuses).toHaveLength(1)
      expect(statuses[0].stage).toBe('submitted')
    })

    it('taskStatus.value reflects store getTaskStatus', () => {
      const store = useStatusStore()
      store.statuses['task'] = [
        { id: 4, name: 'Not Started', color: '#yellow', systemName: 'not_started', archived: true, default: true, runSla: false },
      ]
      const computed = useStatusComputed()
      const statuses = computed.taskStatus.value
      expect(statuses).toHaveLength(1)
      expect(statuses[0].name).toBe('Not Started')
    })

    it('requestFindStatus.value is a function that finds status by name', () => {
      const store = useStatusStore()
      store.statuses['request'] = [
        { id: 1, name: 'Open', systemName: 'open' },
      ]
      const computed = useStatusComputed()
      const findFn = computed.requestFindStatus.value
      expect(typeof findFn).toBe('function')
      const found = findFn('open')
      expect(found).toBeDefined()
      expect(found.id).toBe(1)
    })

    it('changeFindStatusFromId.value is a function that finds status by id', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        { id: 5, name: 'Review', systemName: 'review', stage: 'review' },
      ]
      const computed = useStatusComputed()
      const findFn = computed.changeFindStatusFromId.value
      expect(typeof findFn).toBe('function')
      const found = findFn(5)
      expect(found).toBeDefined()
      expect(found.name).toBe('Review')
    })

    it('asset_movementStatus.value reflects store getAssetMovementStatus', () => {
      const store = useStatusStore()
      store.statuses['asset_movement'] = [
        { id: 6, name: 'Transfer', color: '#purple', systemName: 'transfer', archived: false, default: false, runSla: false, stage: 'complete' },
      ]
      const computed = useStatusComputed()
      const statuses = computed.asset_movementStatus.value
      expect(statuses).toHaveLength(1)
    })

    it('problemFindStatus.value is a function that finds status by name', () => {
      const store = useStatusStore()
      store.statuses['problem'] = [{ id: 2, name: 'Investigating', systemName: 'investigating' }]
      const computed = useStatusComputed()
      const findFn = computed.problemFindStatus.value
      expect(typeof findFn).toBe('function')
      const found = findFn('investigating')
      expect(found).toBeDefined()
      expect(found.id).toBe(2)
    })

    it('releaseFindStatus.value is a function that finds status by name', () => {
      const store = useStatusStore()
      store.statuses['release'] = [{ id: 3, name: 'Planning', systemName: 'planning' }]
      const computed = useStatusComputed()
      const findFn = computed.releaseFindStatus.value
      const found = findFn('planning')
      expect(found).toBeDefined()
      expect(found.id).toBe(3)
    })

    it('releaseFindStatusFromId.value finds release status by id', () => {
      const store = useStatusStore()
      store.statuses['release'] = [{ id: 4, name: 'Deployed', systemName: 'deployed' }]
      const computed = useStatusComputed()
      const findFn = computed.releaseFindStatusFromId.value
      const found = findFn(4)
      expect(found).toBeDefined()
      expect(found.name).toBe('Deployed')
    })

    it('taskFindStatus.value is a function that finds task status', () => {
      const store = useStatusStore()
      store.statuses['task'] = [{ id: 4, name: 'In Progress', systemName: 'in_progress' }]
      const computed = useStatusComputed()
      const findFn = computed.taskFindStatus.value
      const found = findFn('in_progress')
      expect(found).toBeDefined()
      expect(found.id).toBe(4)
    })

    it('assetFindStatus.value is a function that finds asset status', () => {
      const store = useStatusStore()
      store.statuses['asset'] = [{ id: 5, name: 'In Use', systemName: 'in_use' }]
      const computed = useStatusComputed()
      const findFn = computed.assetFindStatus.value
      const found = findFn('in_use')
      expect(found).toBeDefined()
    })

    it('cmdbFindStatus.value is a function that finds cmdb status', () => {
      const store = useStatusStore()
      store.statuses['cmdb'] = [{ id: 6, name: 'Active', systemName: 'active' }]
      const computed = useStatusComputed()
      const findFn = computed.cmdbFindStatus.value
      const found = findFn('active')
      expect(found).toBeDefined()
    })

    it('purchaseFindStatus.value is a function that finds purchase status', () => {
      const store = useStatusStore()
      store.statuses['purchase'] = [{ id: 7, name: 'Ordered', systemName: 'ordered' }]
      const computed = useStatusComputed()
      const findFn = computed.purchaseFindStatus.value
      const found = findFn('ordered')
      expect(found).toBeDefined()
    })

    it('asset_movementFindStatus.value is a function that finds status', () => {
      const store = useStatusStore()
      store.statuses['asset_movement'] = [{ id: 8, name: 'Transfer', systemName: 'transfer' }]
      const computed = useStatusComputed()
      const findFn = computed.asset_movementFindStatus.value
      const found = findFn('transfer')
      expect(found).toBeDefined()
    })

    it('asset_movementFindStatusFromId.value finds status by id', () => {
      const store = useStatusStore()
      store.statuses['asset_movement'] = [{ id: 9, name: 'Return', systemName: 'return' }]
      const computed = useStatusComputed()
      const findFn = computed.asset_movementFindStatusFromId.value
      const found = findFn(9)
      expect(found).toBeDefined()
      expect(found.name).toBe('Return')
    })

    it('releaseStatus.value reflects store getReleaseStatus', () => {
      const store = useStatusStore()
      store.statuses['release'] = [{ id: 10, name: 'Done', color: '#green', systemName: 'done', stage: 'close' }]
      const computed = useStatusComputed()
      const statuses = computed.releaseStatus.value
      expect(statuses).toHaveLength(1)
    })

    it('purchaseStatus.value reflects store getPurchaseStatus', () => {
      const store = useStatusStore()
      store.statuses['purchase'] = [{ id: 11, name: 'Draft', color: '#gray', systemName: 'draft' }]
      const computed = useStatusComputed()
      const statuses = computed.purchaseStatus.value
      expect(statuses).toHaveLength(1)
    })

    it('cmdbStatus.value reflects store getCmdbStatus', () => {
      const store = useStatusStore()
      store.statuses['cmdb'] = [{ id: 12, name: 'Active', color: '#blue', systemName: 'active' }]
      const computed = useStatusComputed()
      const statuses = computed.cmdbStatus.value
      expect(statuses).toHaveLength(1)
    })

    it('assetStatus.value reflects store getAssetStatus', () => {
      const store = useStatusStore()
      store.statuses['asset'] = [{ id: 13, name: 'Deployed', color: '#green', systemName: 'deployed' }]
      const computed = useStatusComputed()
      const statuses = computed.assetStatus.value
      expect(statuses).toHaveLength(1)
    })

    it('purchaseFindStatusFromId.value finds status by id', () => {
      const store = useStatusStore()
      store.statuses['purchase'] = [
        { id: 7, name: 'Ordered', systemName: 'ordered', color: '#green', archived: false, default: false, runSla: false },
      ]
      const computed = useStatusComputed()
      const findFn = computed.purchaseFindStatusFromId.value
      expect(typeof findFn).toBe('function')
      const found = findFn(7)
      expect(found).toBeDefined()
      expect(found.name).toBe('Ordered')
    })
  })

  describe('useStatusMethods', () => {
    it('returns an object with method functions', () => {
      const methods = useStatusMethods()

      expect(typeof methods.fetchRequestStatus).toBe('function')
      expect(typeof methods.fetchProblemStatus).toBe('function')
      expect(typeof methods.fetchChangeStatus).toBe('function')
      expect(typeof methods.fetchReleaseStatus).toBe('function')
      expect(typeof methods.fetchTaskStatus).toBe('function')
      expect(typeof methods.fetchAssetStatus).toBe('function')
      expect(typeof methods.fetchCmdbStatus).toBe('function')
      expect(typeof methods.fetchPurchaseStatus).toBe('function')
      expect(typeof methods.fetchAsset_movementStatus).toBe('function')
      expect(typeof methods.fetch).toBe('function')
      expect(typeof methods.init).toBe('function')
      expect(typeof methods.destroy).toBe('function')
      expect(typeof methods.findStatus).toBe('function')
      expect(typeof methods.findStatusFromId).toBe('function')
    })

    it('destroy clears store statuses', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open' }]

      const methods = useStatusMethods()
      methods.destroy()

      expect(store.statuses).toEqual({})
    })

    it('findStatus delegates to the store', () => {
      const store = useStatusStore()
      store.statuses['problem'] = [
        { id: 2, name: 'Investigating', systemName: 'investigating' },
      ]

      const methods = useStatusMethods()
      const result = methods.findStatus('problem', 'investigating')
      expect(result).toBeDefined()
      expect(result.id).toBe(2)
    })

    it('findStatusFromId delegates to the store', () => {
      const store = useStatusStore()
      store.statuses['release'] = [
        { id: 3, name: 'Planning', systemName: 'planning', stage: 'planning' },
      ]

      const methods = useStatusMethods()
      const result = methods.findStatusFromId('release', 3)
      expect(result).toBeDefined()
      expect(result.name).toBe('Planning')
    })

    it('findRequestStatus convenience method works', () => {
      const store = useStatusStore()
      store.statuses['request'] = [
        { id: 1, name: 'Open', systemName: 'open' },
      ]

      const methods = useStatusMethods()
      const result = methods.findRequestStatus('open')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('findChangeStatus with stage filters correctly', () => {
      const store = useStatusStore()
      store.statuses['change'] = [
        { id: 1, name: 'Approval Status', systemName: 'pending', stage: 'approval' },
        { id: 2, name: 'Planning Status', systemName: 'pending', stage: 'planning' },
      ]

      const methods = useStatusMethods()
      const result = methods.findChangeStatus('pending', 'planning')
      expect(result).toBeDefined()
      expect(result.id).toBe(2)
    })

    it('fetchProblemStatus delegates to store', async () => {
      const store = useStatusStore()
      const spy = vi.spyOn(store, 'fetchProblemStatus')
      const methods = useStatusMethods()
      await methods.fetchProblemStatus({ limit: 10 })
      expect(spy).toHaveBeenCalledWith({ limit: 10 })
    })

    it('fetchChangeStatus delegates to store', async () => {
      const store = useStatusStore()
      const spy = vi.spyOn(store, 'fetchChangeStatus')
      const methods = useStatusMethods()
      await methods.fetchChangeStatus()
      expect(spy).toHaveBeenCalled()
    })

    it('fetchReleaseStatus delegates to store', async () => {
      const store = useStatusStore()
      const spy = vi.spyOn(store, 'fetchReleaseStatus')
      const methods = useStatusMethods()
      await methods.fetchReleaseStatus()
      expect(spy).toHaveBeenCalled()
    })

    it('fetchTaskStatus delegates to store', async () => {
      const store = useStatusStore()
      const spy = vi.spyOn(store, 'fetchTaskStatus')
      const methods = useStatusMethods()
      await methods.fetchTaskStatus()
      expect(spy).toHaveBeenCalled()
    })

    it('fetchAssetStatus delegates to store', async () => {
      const store = useStatusStore()
      const spy = vi.spyOn(store, 'fetchAssetStatus')
      const methods = useStatusMethods()
      await methods.fetchAssetStatus()
      expect(spy).toHaveBeenCalled()
    })

    it('fetchCmdbStatus delegates to store', async () => {
      const store = useStatusStore()
      const spy = vi.spyOn(store, 'fetchCmdbStatus')
      const methods = useStatusMethods()
      await methods.fetchCmdbStatus()
      expect(spy).toHaveBeenCalled()
    })

    it('fetchPurchaseStatus delegates to store', async () => {
      const store = useStatusStore()
      const spy = vi.spyOn(store, 'fetchPurchaseStatus')
      const methods = useStatusMethods()
      await methods.fetchPurchaseStatus()
      expect(spy).toHaveBeenCalled()
    })

    it('fetchAsset_movementStatus delegates to store', async () => {
      const store = useStatusStore()
      const spy = vi.spyOn(store, 'fetchAssetMovementStatus')
      const methods = useStatusMethods()
      await methods.fetchAsset_movementStatus()
      expect(spy).toHaveBeenCalled()
    })

    it('getStatusesByModule delegates to store', () => {
      const store = useStatusStore()
      store.statuses['request'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      const methods = useStatusMethods()
      const result = methods.getStatusesByModule('request')
      expect(result).toHaveLength(1)
    })

    it('fetch delegates to store', async () => {
      const store = useStatusStore()
      const spy = vi.spyOn(store, 'fetch')
      const methods = useStatusMethods()
      await methods.fetch('request', { limit: 5 })
      expect(spy).toHaveBeenCalledWith('request', { limit: 5 })
    })

    it('init delegates to store', async () => {
      const store = useStatusStore()
      const spy = vi.spyOn(store, 'init')
      const methods = useStatusMethods()
      await methods.init()
      expect(spy).toHaveBeenCalled()
    })

    it('findProblemStatus convenience method works', () => {
      const store = useStatusStore()
      store.statuses['problem'] = [{ id: 1, name: 'Open', systemName: 'open' }]
      const methods = useStatusMethods()
      const result = methods.findProblemStatus('open')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('findReleaseStatus convenience method works', () => {
      const store = useStatusStore()
      store.statuses['release'] = [{ id: 1, name: 'Planning', systemName: 'planning' }]
      const methods = useStatusMethods()
      const result = methods.findReleaseStatus('planning')
      expect(result).toBeDefined()
      expect(result.id).toBe(1)
    })

    it('findAssetStatus convenience method works', () => {
      const store = useStatusStore()
      store.statuses['asset'] = [{ id: 1, name: 'In Use', systemName: 'in_use' }]
      const methods = useStatusMethods()
      const result = methods.findAssetStatus('in_use')
      expect(result).toBeDefined()
    })

    it('findCmdbStatus convenience method works', () => {
      const store = useStatusStore()
      store.statuses['cmdb'] = [{ id: 1, name: 'Active', systemName: 'active' }]
      const methods = useStatusMethods()
      const result = methods.findCmdbStatus('active')
      expect(result).toBeDefined()
    })

    it('findPurchaseStatus convenience method works', () => {
      const store = useStatusStore()
      store.statuses['purchase'] = [{ id: 1, name: 'Ordered', systemName: 'ordered' }]
      const methods = useStatusMethods()
      const result = methods.findPurchaseStatus('ordered')
      expect(result).toBeDefined()
    })

    it('findTaskStatus convenience method works', () => {
      const store = useStatusStore()
      store.statuses['task'] = [{ id: 1, name: 'Not Started', systemName: 'not_started' }]
      const methods = useStatusMethods()
      const result = methods.findTaskStatus('not_started')
      expect(result).toBeDefined()
    })

    it('findAssetMovementStatus convenience method works', () => {
      const store = useStatusStore()
      store.statuses['asset_movement'] = [{ id: 1, name: 'Transfer', systemName: 'transfer' }]
      const methods = useStatusMethods()
      const result = methods.findAssetMovementStatus('transfer')
      expect(result).toBeDefined()
    })
  })
})
