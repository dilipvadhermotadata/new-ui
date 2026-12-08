import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { updateAutoTicketCreateApi, getAutoTicketCreateApi, routerPush, routerReplace } = vi.hoisted(() => ({
  updateAutoTicketCreateApi: vi.fn(),
  getAutoTicketCreateApi: vi.fn(),
  routerPush: vi.fn(),
  routerReplace: vi.fn(),
}))

vi.mock('../../auto-ticket-create-api', () => ({
  updateAutoTicketCreateApi,
  getAutoTicketCreateApi,
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush, replace: routerReplace }),
  useRoute: () => ({ params: { id: 42 } }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: (mod, route) => ({ name: route ? `admin.${mod}.${route}` : `admin.${mod}` }),
  }),
}))

vi.mock('@/constants', () => ({
  default: { REQUEST: 'request' },
}))

vi.mock('../../components/auto-ticket-create-form.vue', () => ({
  default: {
    name: 'AutoTicketCreateForm',
    // Boolean type required so the shortcut attribute `avoid-default-value` resolves to `true`
    // (declaring as a string array would coerce it to '').
    props: {
      moduleName: { type: String },
      processing: { type: Boolean },
      avoidDefaultValue: { type: Boolean },
      defaultValue: { type: Object },
    },
    emits: ['submit'],
    template: '<div class="stub-AutoTicketCreateForm" />',
  },
}))

import EditView from '../edit.vue'

describe('views/edit.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders FlotoContentLoader and starts in loading state', () => {
    getAutoTicketCreateApi.mockReturnValueOnce(new Promise(() => {})) // never resolves
    const wrapper = shallowMount(EditView)
    expect(wrapper.find('.stub-FlotoContentLoader').exists()).toBe(true)
  })

  it('does not render the form until defaultValue.id is populated', () => {
    getAutoTicketCreateApi.mockReturnValueOnce(new Promise(() => {}))
    const wrapper = shallowMount(EditView)
    expect(wrapper.findComponent({ name: 'AutoTicketCreateForm' }).exists()).toBe(false)
  })

  it('fetches the ticket by route param id on mount and renders the form when data arrives', async () => {
    getAutoTicketCreateApi.mockResolvedValueOnce({ id: 42, name: 'Loaded' })
    const wrapper = shallowMount(EditView)

    expect(getAutoTicketCreateApi).toHaveBeenCalledWith(42)
    await flushPromises()

    const form = wrapper.findComponent({ name: 'AutoTicketCreateForm' })
    expect(form.exists()).toBe(true)
    expect(form.props('defaultValue')).toEqual({ id: 42, name: 'Loaded' })
    expect(form.props('avoidDefaultValue')).toBe(true)
  })

  it('redirects to 404 when the fetch rejects', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      getAutoTicketCreateApi.mockRejectedValueOnce(new Error('not found'))
      shallowMount(EditView)
      await flushPromises()
      await flushPromises()
      expect(routerReplace).toHaveBeenCalledWith({ name: '404' })
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })

  it('on submit: calls updateAutoTicketCreateApi and navigates back on success', async () => {
    getAutoTicketCreateApi.mockResolvedValueOnce({ id: 42 })
    updateAutoTicketCreateApi.mockResolvedValueOnce({})
    const wrapper = shallowMount(EditView)
    await flushPromises()

    const form = wrapper.findComponent({ name: 'AutoTicketCreateForm' })
    form.vm.$emit('submit', { id: 42, name: 'Edited' })
    await flushPromises()

    expect(updateAutoTicketCreateApi).toHaveBeenCalledWith({ id: 42, name: 'Edited' })
    expect(routerPush).toHaveBeenCalledWith({ name: 'admin.auto-ticket-create' })
    expect(form.props('processing')).toBe(false)
  })

  it('on submit failure: clears processing and does not navigate', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      getAutoTicketCreateApi.mockResolvedValueOnce({ id: 42 })
      updateAutoTicketCreateApi.mockRejectedValueOnce(new Error('save failed'))
      const wrapper = shallowMount(EditView)
      await flushPromises()

      const form = wrapper.findComponent({ name: 'AutoTicketCreateForm' })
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
