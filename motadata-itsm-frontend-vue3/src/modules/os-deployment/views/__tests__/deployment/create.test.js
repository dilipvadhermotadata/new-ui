import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const { createDeploymentTaskApi, routerPush, getModuleRoute, formStub } = vi.hoisted(() => ({
  createDeploymentTaskApi: vi.fn(),
  routerPush: vi.fn(),
  getModuleRoute: vi.fn((m, r, args = {}) => ({ name: `${m}.${r}`, ...args })),
  formStub: {
    name: 'DeploymentForm',
    props: ['defaultValue', 'processing'],
    template: '<div class="stub-DeploymentForm" />',
    setup(_, { emit, expose }) {
      const submit = (data = { deploymentName: 'd1', imageId: 1 }) => emit('submit', data)
      expose({ submit })
      return { submit }
    },
  },
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

vi.mock('../../../os-deployment-api', () => ({
  createDeploymentTaskApi: (...a) => createDeploymentTaskApi(...a),
}))

vi.mock('../../../components/deployment-form.vue', () => ({ default: formStub }))

import CreateView from '../../../views/deployment/create.vue'

describe('views/deployment/create.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    createDeploymentTaskApi.mockResolvedValue({ id: 99 })
  })

  it('mounts and renders DeploymentForm', () => {
    const w = mount(CreateView)
    expect(w.findComponent({ name: 'DeploymentForm' }).exists()).toBe(true)
  })

  it('passes defaultDeployment and processing props to form', () => {
    const w = mount(CreateView)
    const form = w.findComponent({ name: 'DeploymentForm' })
    expect(form.props('defaultValue')).toMatchObject({
      deploymentName: '',
      imageId: undefined,
      startDate: '',
      expiresOn: '',
    })
    expect(form.props('processing')).toBe(false)
  })

  it('calls createDeploymentTaskApi on submit and navigates to deployment-list', async () => {
    const w = mount(CreateView)
    const form = w.findComponent({ name: 'DeploymentForm' })
    form.vm.submit({ deploymentName: 'd1', imageId: 1 })
    await flushPromises()
    expect(createDeploymentTaskApi).toHaveBeenCalledWith({
      deploymentName: 'd1',
      imageId: 1,
    })
    expect(getModuleRoute).toHaveBeenCalledWith('os-deployment', 'deployment-list')
    expect(routerPush).toHaveBeenCalled()
  })

  it('sets processing to true while submitting and resets on finally', async () => {
    let resolveFn
    createDeploymentTaskApi.mockReturnValueOnce(
      new Promise((r) => {
        resolveFn = r
      })
    )
    const w = mount(CreateView)
    w.findComponent({ name: 'DeploymentForm' }).vm.submit({})
    await flushPromises()
    expect(w.vm.$.setupState.processing).toBe(true)
    resolveFn({})
    await flushPromises()
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  it('resets processing on API rejection', async () => {
    // The source's handleSave() does NOT return the promise — its
    // .then().finally() chain has no .catch — so the rejection bubbles up as
    // an unhandled rejection. Swallow it at the process level for this test.
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      createDeploymentTaskApi.mockRejectedValueOnce(new Error('boom'))
      const w = mount(CreateView)
      w.findComponent({ name: 'DeploymentForm' }).vm.submit({})
      await flushPromises()
      await flushPromises()
      expect(w.vm.$.setupState.processing).toBe(false)
      expect(routerPush).not.toHaveBeenCalled()
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})
