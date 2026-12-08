import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const { getApi, updateApi, routerPush, routerReplace, getModuleRoute, formStub } = vi.hoisted(
  () => ({
    getApi: vi.fn(),
    updateApi: vi.fn(),
    routerPush: vi.fn(),
    routerReplace: vi.fn(),
    getModuleRoute: vi.fn((m, r, args = {}) => ({ name: `${m}.${r}`, ...args })),
    formStub: {
      name: 'RemoteDeploymentForm',
      template: '<div class="stub-RemoteDeploymentForm" />',
      props: ['moduleName', 'defaultValue'],
      emits: ['submit'],
      setup(_, { emit, expose }) {
        const submit = () => emit('submit', { id: 7, foo: 'bar' })
        expose({ submit })
        return { submit }
      },
    },
  })
)

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { configType: 'patch_remote_deployment', id: '7' } }),
  useRouter: () => ({ push: routerPush, replace: routerReplace }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({}),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute }),
}))
vi.mock('../../remote-deployment-api', () => ({
  getApi: (...a) => getApi(...a),
  updateApi: (...a) => updateApi(...a),
}))
vi.mock('../../components/form-components/remote-deployment-form.vue', () => ({
  default: formStub,
}))

import Edit from '../edit.vue'

describe('views/edit.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getApi.mockResolvedValue({ id: 7, name: 'rd-7' })
    updateApi.mockResolvedValue({ id: 7 })
  })

  it('mounts and fetches existing record via getApi', async () => {
    mount(Edit)
    await flushPromises()
    expect(getApi).toHaveBeenCalledWith('7', 'patch_remote_deployment')
  })

  it('redirects to 404 when getApi rejects', async () => {
    getApi.mockRejectedValueOnce(new Error('boom'))
    mount(Edit)
    await flushPromises()
    expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('submitForm submits draft (publish=false → remoteDeployStage: draft)', async () => {
    const w = mount(Edit)
    await flushPromises()
    w.vm.$.setupState.submitForm()
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({ id: 7, foo: 'bar', remoteDeployStage: 'draft' }),
      'patch_remote_deployment'
    )
  })

  it('submitPublishForm submits publish (publish=true → remoteDeployStage: ready_to_deploy)', async () => {
    const w = mount(Edit)
    await flushPromises()
    w.vm.$.setupState.submitPublishForm()
    await flushPromises()
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({ remoteDeployStage: 'ready_to_deploy' }),
      'patch_remote_deployment'
    )
  })

  it('after successful update, navigates to view route with returned id', async () => {
    updateApi.mockResolvedValueOnce({ id: 99 })
    const w = mount(Edit)
    await flushPromises()
    w.vm.$.setupState.submitForm()
    await flushPromises()
    expect(routerPush).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'remote-deployment.view' })
    )
  })
})
