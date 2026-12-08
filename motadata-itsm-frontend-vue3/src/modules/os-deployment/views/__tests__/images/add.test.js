import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'

const { createImageApi, routerPush, getModuleRoute, formStub } = vi.hoisted(() => ({
  createImageApi: vi.fn(),
  routerPush: vi.fn(),
  getModuleRoute: vi.fn((m, r, args = {}) => ({ name: `${m}.${r}`, ...args })),
  formStub: {
    name: 'ImageForm',
    props: ['defaultValue', 'processing'],
    template: '<div class="stub-ImageForm" />',
    setup(_, { emit, expose }) {
      const submit = (
        data = {
          name: 'img1',
          imagePath: '/p',
          pollerId: 7,
          sharedDriveUsername: 'CORP\\svc',
          sharedDrivePassword: 'pw123',
        }
      ) => emit('submit', data)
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
  createImageApi: (...a) => createImageApi(...a),
}))

vi.mock('../../../components/image-form.vue', () => ({ default: formStub }))

import AddView from '../../../views/images/add.vue'

describe('views/images/add.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    createImageApi.mockResolvedValue({ id: 1 })
  })

  it('mounts and renders ImageForm', () => {
    const w = mount(AddView)
    expect(w.findComponent({ name: 'ImageForm' }).exists()).toBe(true)
  })

  it('passes default image and processing props', () => {
    const w = mount(AddView)
    const form = w.findComponent({ name: 'ImageForm' })
    expect(form.props('defaultValue')).toMatchObject({
      name: '',
      imagePath: '',
      pollerId: undefined,
    })
    expect(form.props('processing')).toBe(false)
  })

  it('handleSave calls createImageApi and navigates to image-list', async () => {
    const w = mount(AddView)
    w.findComponent({ name: 'ImageForm' }).vm.submit({
      name: 'img1',
      imagePath: '/p',
      pollerId: 7,
      sharedDriveUsername: 'CORP\\svc',
      sharedDrivePassword: 'pw123',
    })
    await flushPromises()
    expect(createImageApi).toHaveBeenCalledWith({
      name: 'img1',
      imagePath: '/p',
      pollerId: 7,
      sharedDriveUsername: 'CORP\\svc',
      sharedDrivePassword: 'pw123',
    })
    expect(getModuleRoute).toHaveBeenCalledWith('os-deployment', 'image-list')
    expect(routerPush).toHaveBeenCalled()
  })

  it('processing toggles around the API call', async () => {
    let resolveFn
    createImageApi.mockReturnValueOnce(
      new Promise((r) => {
        resolveFn = r
      })
    )
    const w = mount(AddView)
    w.findComponent({ name: 'ImageForm' }).vm.submit({})
    await flushPromises()
    expect(w.vm.$.setupState.processing).toBe(true)
    resolveFn({})
    await flushPromises()
    expect(w.vm.$.setupState.processing).toBe(false)
  })

  it('does not navigate when API rejects, processing reset', async () => {
    // Source's handleSave() does NOT return the promise — its .then().finally()
    // chain has no .catch — so the rejection bubbles as an unhandled rejection.
    // Swallow it at the process level for this test.
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      createImageApi.mockRejectedValueOnce(new Error('boom'))
      const w = mount(AddView)
      w.findComponent({ name: 'ImageForm' }).vm.submit({})
      await flushPromises()
      await flushPromises()
      expect(routerPush).not.toHaveBeenCalled()
      expect(w.vm.$.setupState.processing).toBe(false)
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})
