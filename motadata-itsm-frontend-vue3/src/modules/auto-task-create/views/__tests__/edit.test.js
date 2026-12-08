import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { updateAutoTaskCreateApi, getAutoTaskCreateApi, routerPush, routerReplace } = vi.hoisted(() => ({
  updateAutoTaskCreateApi: vi.fn(),
  getAutoTaskCreateApi: vi.fn(),
  routerPush: vi.fn(),
  routerReplace: vi.fn(),
}))

vi.mock('../../auto-task-create-api', () => ({
  updateAutoTaskCreateApi,
  getAutoTaskCreateApi,
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush, replace: routerReplace }),
  useRoute: () => ({ params: { id: 42 } }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (mod, route) => ({ name: route ? `admin.${mod}.${route}` : `admin.${mod}` }),
  }),
}))

vi.mock('@/constants', () => ({
  default: { TASK: 'task' },
}))

vi.mock('../../components/auto-task-create-form.vue', () => ({
  default: {
    name: 'AutoTaskCreateForm',
    // Boolean type required so the shortcut attribute `avoid-default-value` resolves to `true`
    // (a string-array props declaration would coerce it to '').
    props: {
      moduleName: { type: String },
      processing: { type: Boolean },
      avoidDefaultValue: { type: Boolean },
      defaultValue: { type: Object },
      loading: { type: Boolean },
    },
    emits: ['submit'],
    template: '<div class="stub-AutoTaskCreateForm" />',
  },
}))

import EditView from '../edit.vue'

describe('views/edit.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders FlotoContentLoader and starts in loading state', () => {
    getAutoTaskCreateApi.mockReturnValueOnce(new Promise(() => {})) // never resolves
    const wrapper = shallowMount(EditView)
    expect(wrapper.find('.stub-FlotoContentLoader').exists()).toBe(true)
  })

  it('does not render the form until defaultValue.id is populated', () => {
    getAutoTaskCreateApi.mockReturnValueOnce(new Promise(() => {}))
    const wrapper = shallowMount(EditView)
    expect(wrapper.findComponent({ name: 'AutoTaskCreateForm' }).exists()).toBe(false)
  })

  it('fetches the task by route param id on mount and renders the form when data arrives', async () => {
    getAutoTaskCreateApi.mockResolvedValueOnce({ id: 42, name: 'Loaded' })
    const wrapper = shallowMount(EditView)

    expect(getAutoTaskCreateApi).toHaveBeenCalledWith(42)
    await flushPromises()

    const form = wrapper.findComponent({ name: 'AutoTaskCreateForm' })
    expect(form.exists()).toBe(true)
    expect(form.props('defaultValue')).toEqual({ id: 42, name: 'Loaded' })
    expect(form.props('avoidDefaultValue')).toBe(true)
  })

  it('redirects to 404 when the fetch rejects', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      getAutoTaskCreateApi.mockRejectedValueOnce(new Error('not found'))
      shallowMount(EditView)
      await flushPromises()
      await flushPromises()
      expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })

  it('on submit: calls updateAutoTaskCreateApi and navigates back on success', async () => {
    getAutoTaskCreateApi.mockResolvedValueOnce({ id: 42 })
    updateAutoTaskCreateApi.mockResolvedValueOnce({})
    const wrapper = shallowMount(EditView)
    await flushPromises()

    const form = wrapper.findComponent({ name: 'AutoTaskCreateForm' })
    form.vm.$emit('submit', { id: 42, name: 'Edited' })
    await flushPromises()

    expect(updateAutoTaskCreateApi).toHaveBeenCalledWith({ id: 42, name: 'Edited' })
    expect(routerPush).toHaveBeenCalledWith({ name: 'admin.auto-task-create' })
    expect(form.props('processing')).toBe(false)
  })

  it('on submit failure: clears processing and does not navigate', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      getAutoTaskCreateApi.mockResolvedValueOnce({ id: 42 })
      updateAutoTaskCreateApi.mockRejectedValueOnce(new Error('save failed'))
      const wrapper = shallowMount(EditView)
      await flushPromises()

      const form = wrapper.findComponent({ name: 'AutoTaskCreateForm' })
      form.vm.$emit('submit', { id: 42 })
      await flushPromises()
      await flushPromises()

      expect(form.props('processing')).toBe(false)
      expect(routerPush).not.toHaveBeenCalled()
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})
