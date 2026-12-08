import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

const { store, route, router } = vi.hoisted(() => ({
  store: { pages: {}, fetchOnce: vi.fn(), destroy: vi.fn() },
  route: {
    name: 'support-portal.my-requests',
    path: '/support-portal/request',
    meta: { moduleName: 'support-portal' },
  },
  router: { hooks: [], afterEach: vi.fn((hook) => router.hooks.push(hook)) },
}))
store.getPageProperty = (key, prop) => store.pages[key]?.[prop]

vi.mock('@state/page/pageStore', () => ({ usePageStore: () => store }))
vi.mock('vue-router', () => ({ useRoute: () => route, useRouter: () => router }))
vi.mock('@data/search', () => ({
  transformSearchCriteriasForServer: (moduleName, quals = []) => ({ moduleName, quals }),
}))

import { usePersistedSearch } from '../usePersistedSearch'

const LIST = { name: 'support-portal.my-requests', path: '/support-portal/request' }
const go = async (from, [name, path], moduleName = 'support-portal') => {
  router.hooks.forEach((hook) => hook({ name, path, meta: { moduleName } }, from))
  await nextTick()
}

describe('usePersistedSearch', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    store.pages = {}
  })

  it('returns the stored search in the shape the bar emits, for the page to fetch with', () => {
    // Nothing kept: the empty search the bar emits when cleared, so pages need no fallback.
    expect(usePersistedSearch('request', { key: 'my_requests' })).toEqual({
      moduleName: 'request',
      quals: [],
    })

    store.pages.my_requests = { searchCriterias: [{ paramName: 'subject' }] }
    expect(usePersistedSearch('request', { key: 'my_requests' })).toEqual({
      moduleName: 'request',
      quals: [{ paramName: 'subject' }],
    })
  })

  it('loads saved searches through fetchOnce only when asked', () => {
    usePersistedSearch('packages')
    expect(store.fetchOnce).not.toHaveBeenCalled()

    usePersistedSearch('technician', { savedSearches: true })
    expect(store.fetchOnce).toHaveBeenCalledWith('technician')
  })

  it("keeps the search while the user is on the list's own pages (list -> record -> back)", async () => {
    usePersistedSearch('request', { key: 'my_requests' })
    await go(LIST, ['support-portal.view-request', '/support-portal/request/5'])
    await go({ name: 'support-portal.view-request' }, [LIST.name, LIST.path])
    expect(store.destroy).not.toHaveBeenCalledWith('my_requests')
  })

  it('does not follow the user around the same module', async () => {
    usePersistedSearch('request', { key: 'my_requests' })
    await go(LIST, ['support-portal.home', '/support-portal/home'])
    expect(store.destroy).not.toHaveBeenCalledWith('my_requests')

    await go({ name: 'support-portal.home' }, [
      'support-portal.read',
      '/support-portal/knowledge/3',
    ])
    expect(store.destroy).toHaveBeenCalledWith('my_requests')
  })

  it('keeps it across records opened in another module, then clears it elsewhere', async () => {
    usePersistedSearch('request', { key: 'my_requests' })
    await go(LIST, ['asset.view', '/asset/asset_hardware/7'], 'asset')
    await go({ name: 'asset.view' }, ['asset.view', '/asset/asset_hardware/8'], 'asset')
    expect(store.destroy).not.toHaveBeenCalledWith('my_requests')

    await go({ name: 'asset.view' }, ['contract', '/contract'], 'contract')
    expect(store.destroy).toHaveBeenCalledWith('my_requests')
  })

  it('keeps it on sub-pages of a same-module page the list opened (view -> edit -> back)', async () => {
    usePersistedSearch('request', { key: 'my_requests' })
    await go(LIST, ['support-portal.view-task', '/support-portal/task/9'])
    await go({ name: 'support-portal.view-task' }, [
      'support-portal.edit-task',
      '/support-portal/task/9/edit',
    ])
    await go({ name: 'support-portal.edit-task' }, [LIST.name, LIST.path])
    expect(store.destroy).not.toHaveBeenCalledWith('my_requests')
  })

  it('forgets an earlier redirect once the list remounts, so that module no longer keeps it', async () => {
    usePersistedSearch('request', { key: 'my_requests' })
    await go(LIST, ['asset.view', '/asset/asset_hardware/7'], 'asset')
    await go({ name: 'asset.view' }, [LIST.name, LIST.path])
    usePersistedSearch('request', { key: 'my_requests' }) // list remounts on the way back

    await go(LIST, ['support-portal.home', '/support-portal/home'])
    await go({ name: 'support-portal.home' }, ['asset.view', '/asset/asset_hardware/7'], 'asset')
    expect(store.destroy).toHaveBeenCalledWith('my_requests')
  })

  it('does not treat a sibling path with the same prefix as one of its own pages', async () => {
    route.path = '/packages'
    route.name = 'packages'
    usePersistedSearch('packages')
    route.path = LIST.path
    route.name = LIST.name

    await go({ name: 'other' }, ['packages-computers', '/packages-computers'], 'packages-computers')
    expect(store.destroy).toHaveBeenCalledWith('packages')
  })

  it('installs a single route hook however many pages use it', () => {
    usePersistedSearch('request', { key: 'a' })
    usePersistedSearch('request', { key: 'b' })
    expect(router.hooks).toHaveLength(1)
  })
})
