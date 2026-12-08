import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const {
  createApi,
  searchPatchBasedOnComputerApi,
  searchComputerBasedOnPatchApi,
  routerPush,
  getModuleRoute,
  formStub,
} = vi.hoisted(() => ({
  createApi: vi.fn(),
  searchPatchBasedOnComputerApi: vi.fn(),
  searchComputerBasedOnPatchApi: vi.fn(),
  routerPush: vi.fn(),
  getModuleRoute: vi.fn((m, r, args = {}) => ({ name: `${m}${r ? `.${r}` : ''}`, ...args })),
  formStub: {
    name: 'RemoteDeploymentForm',
    template: '<div class="stub-RemoteDeploymentForm" />',
    props: ['moduleName', 'defaultValue'],
    emits: ['submit'],
    setup(_, { emit, expose }) {
      const submit = () => emit('submit', { name: 'rd', endPointIds: [1] })
      expose({ submit })
      return { submit }
    },
  },
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { configType: 'patch_remote_deployment' } }),
  useRouter: () => ({ push: routerPush }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute, getRoute: vi.fn() }),
}))
vi.mock('../../remote-deployment-api', () => ({
  createApi: (...a) => createApi(...a),
}))
vi.mock('@modules/patch/patch-api', () => ({
  searchPatchBasedOnComputerApi: (...a) => searchPatchBasedOnComputerApi(...a),
}))
vi.mock('@modules/computer/computer-api', () => ({
  searchComputerBasedOnPatchApi: (...a) => searchComputerBasedOnPatchApi(...a),
}))
vi.mock('../../components/form-components/remote-deployment-form.vue', () => ({
  default: formStub,
}))

import Create from '../create.vue'

describe('views/create.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    history.replaceState({}, '', '/')
    createApi.mockResolvedValue({ id: 11 })
    searchPatchBasedOnComputerApi.mockResolvedValue({ items: [{ id: 1 }, { id: 2 }] })
    searchComputerBasedOnPatchApi.mockResolvedValue({ items: [{ id: 5 }] })
  })

  it('mounts and exposes submitForm + submitPublishForm via setupState', async () => {
    const w = mount(Create)
    await flushPromises()
    expect(typeof w.vm.$.setupState.submitForm).toBe('function')
    expect(typeof w.vm.$.setupState.submitPublishForm).toBe('function')
  })

  it('initial canSaveAsDraft is true (no patchId/endPointId in history.state)', async () => {
    const w = mount(Create)
    await flushPromises()
    expect(w.vm.$.setupState.canSaveAsDraft).toBe(true)
  })

  it('submitting form (publish=false) calls createApi with draft stage', async () => {
    const w = mount(Create)
    await flushPromises()
    w.vm.$.setupState.submitForm()
    await flushPromises()
    expect(createApi).toHaveBeenCalledWith(
      expect.objectContaining({ remoteDeployStage: 'draft' }),
      'patch_remote_deployment'
    )
  })

  it('submitting publish form calls createApi with ready_to_deploy stage', async () => {
    const w = mount(Create)
    await flushPromises()
    w.vm.$.setupState.submitPublishForm()
    await flushPromises()
    expect(createApi).toHaveBeenCalledWith(
      expect.objectContaining({ remoteDeployStage: 'ready_to_deploy' }),
      'patch_remote_deployment'
    )
  })

  it('after createApi resolves, navigates to view route with the new id', async () => {
    createApi.mockResolvedValueOnce({ id: 77 })
    const w = mount(Create)
    await flushPromises()
    w.vm.$.setupState.submitPublishForm()
    await flushPromises()
    expect(routerPush).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'remote-deployment.view' })
    )
  })

  it('history.state.patchId triggers searchComputerBasedOnPatchApi and disables save-as-draft', async () => {
    history.replaceState({ patchId: '5', action: ['install'] }, '', '/')
    searchComputerBasedOnPatchApi.mockResolvedValueOnce({
      items: [{ id: 1 }, { id: 2 }],
    })
    const w = mount(Create)
    await flushPromises()
    expect(searchComputerBasedOnPatchApi).toHaveBeenCalledWith(5, 'missing', {})
    expect(w.vm.$.setupState.canSaveAsDraft).toBe(false)
  })

  it('history.state.patchIds resolves immediately and disables save-as-draft', async () => {
    history.replaceState({ patchIds: [1, 2] }, '', '/')
    const w = mount(Create)
    await flushPromises()
    expect(w.vm.$.setupState.canSaveAsDraft).toBe(false)
    expect(w.vm.$.setupState.defaultRemoteDeployment).toMatchObject({ patchIds: [1, 2] })
  })

  it('history.state.endPointIds resolves immediately and disables save-as-draft', async () => {
    history.replaceState({ endPointIds: [3, 4] }, '', '/')
    const w = mount(Create)
    await flushPromises()
    expect(w.vm.$.setupState.canSaveAsDraft).toBe(false)
    expect(w.vm.$.setupState.defaultRemoteDeployment).toMatchObject({ endPointIds: [3, 4] })
  })

  it('history.state.endPointId triggers searchPatchBasedOnComputerApi', async () => {
    history.replaceState({ endPointId: '7' }, '', '/')
    searchPatchBasedOnComputerApi.mockResolvedValueOnce({ items: [{ id: 11 }, { id: 12 }] })
    const w = mount(Create)
    await flushPromises()
    expect(searchPatchBasedOnComputerApi).toHaveBeenCalledWith(7, 'missing', {})
    expect(w.vm.$.setupState.canSaveAsDraft).toBe(false)
  })

  it('history.state.action is forwarded into the default form data when patchIds passed', async () => {
    history.replaceState({ patchIds: [1], action: ['uninstall'] }, '', '/')
    const w = mount(Create)
    await flushPromises()
    expect(w.vm.$.setupState.defaultRemoteDeployment.action).toEqual(['uninstall'])
  })

  it('handles searchComputerBasedOnPatchApi rejection gracefully (loading clears)', async () => {
    history.replaceState({ patchId: '5' }, '', '/')
    searchComputerBasedOnPatchApi.mockRejectedValueOnce(new Error('boom'))
    const w = mount(Create)
    await flushPromises()
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  it('clears loading even when no history state is set', async () => {
    history.replaceState({}, '', '/')
    const w = mount(Create)
    await flushPromises()
    expect(w.vm.$.setupState.loading).toBe(false)
  })
})
