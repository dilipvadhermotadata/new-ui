import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick, reactive } from 'vue'

const initSpy = vi.fn().mockResolvedValue()

const mockRoute = reactive({
  fullPath: '/remote-deployment/patch_remote_deployment',
  params: { configType: 'patch_remote_deployment' },
})

vi.mock('vue-router', () => ({
  useRoute: () => mockRoute,
  RouterView: { name: 'RouterView', template: '<div class="stub-RouterView" />' },
}))
vi.mock('../../composables/useInitRemoteDeploymentModule', () => ({
  useInitRemoteDeploymentModule: () => initSpy(),
}))

import Main from '../main.vue'

describe('views/main.vue', () => {
  // mockRoute is shared and reactive, so a surviving instance's watcher would fire on the
  // next test's param reset and pollute initSpy.
  const wrappers = []
  const mountMain = () => {
    const w = mount(Main)
    wrappers.push(w)
    return w
  }

  beforeEach(() => {
    vi.clearAllMocks()
    mockRoute.fullPath = '/remote-deployment/patch_remote_deployment'
    mockRoute.params = { configType: 'patch_remote_deployment' }
  })

  afterEach(() => {
    while (wrappers.length) wrappers.pop().unmount()
  })

  it('mounts inside FlotoModule and renders the inner RouterView', () => {
    const w = mountMain()
    expect(w.exists()).toBe(true)
    expect(w.html()).toContain('stub-FlotoModule')
  })

  it('calls useInitRemoteDeploymentModule on mount', async () => {
    mountMain()
    await nextTick()
    expect(initSpy).toHaveBeenCalled()
  })

  // Regression: /remote-deployment/:configType reuses this component across Packages <->
  // Registry <-> Patch switches, so onMounted never re-runs. Without this watcher the new
  // config type's page state is never fetched and its `loading` flag stays on the store
  // default, hanging the list on an endless skeleton.
  it('re-initialises the module when the configType route param changes', async () => {
    mountMain()
    await nextTick()
    initSpy.mockClear()

    mockRoute.params = { configType: 'registry_remote_deployment' }
    await nextTick()

    expect(initSpy).toHaveBeenCalledTimes(1)
  })

  // init() refetches the page, which reseeds searchCriterias. That must NOT happen on
  // list <-> detail navigation, or the user's applied filter is wiped on every Back.
  it('does not re-initialise when only the path changes (list <-> detail)', async () => {
    mountMain()
    await nextTick()
    initSpy.mockClear()

    mockRoute.fullPath = '/remote-deployment/patch_remote_deployment/123'
    await nextTick()

    expect(initSpy).not.toHaveBeenCalled()
  })
})
