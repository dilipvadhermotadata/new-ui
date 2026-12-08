import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { createAutoTicketCreateApi, routerPush, formStub } = vi.hoisted(() => ({
  createAutoTicketCreateApi: vi.fn(),
  routerPush: vi.fn(),
  formStub: {
    name: 'AutoTicketCreateForm',
    props: ['moduleName', 'processing', 'avoidDefaultValue', 'defaultValue'],
    emits: ['submit'],
    template: '<div class="stub-AutoTicketCreateForm" />',
  },
}))

vi.mock('../../auto-ticket-create-api', () => ({
  createAutoTicketCreateApi,
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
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
  default: formStub,
}))

import CreateView from '../create.vue'

describe('views/create.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders the AutoTicketCreateForm', () => {
    const wrapper = shallowMount(CreateView)
    expect(wrapper.findComponent({ name: 'AutoTicketCreateForm' }).exists()).toBe(true)
  })

  it('passes moduleName="request" and avoidDefaultValue=false', () => {
    const wrapper = shallowMount(CreateView)
    const form = wrapper.findComponent({ name: 'AutoTicketCreateForm' })
    expect(form.props('moduleName')).toBe('request')
    expect(form.props('avoidDefaultValue')).toBe(false)
  })

  it('starts with processing=false and seeds defaultValue with empty schedule', () => {
    const wrapper = shallowMount(CreateView)
    const form = wrapper.findComponent({ name: 'AutoTicketCreateForm' })
    expect(form.props('processing')).toBe(false)
    expect(form.props('defaultValue').flotoSchedule).toEqual({})
  })

  it('on submit: calls createAutoTicketCreateApi, sets processing during the call, navigates back on success', async () => {
    let resolveCreate
    createAutoTicketCreateApi.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveCreate = resolve
      })
    )
    const wrapper = shallowMount(CreateView)
    const form = wrapper.findComponent({ name: 'AutoTicketCreateForm' })

    form.vm.$emit('submit', { name: 'New Schedule' })
    await wrapper.vm.$nextTick()

    expect(createAutoTicketCreateApi).toHaveBeenCalledWith({ name: 'New Schedule' })
    expect(form.props('processing')).toBe(true)

    resolveCreate({})
    await flushPromises()

    expect(routerPush).toHaveBeenCalledWith({ name: 'admin.auto-ticket-create' })
    expect(form.props('processing')).toBe(false)
  })

  it('on submit failure: clears processing and does not navigate', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      createAutoTicketCreateApi.mockRejectedValueOnce(new Error('boom'))
      const wrapper = shallowMount(CreateView)
      const form = wrapper.findComponent({ name: 'AutoTicketCreateForm' })

      form.vm.$emit('submit', { name: 'X' })
      await flushPromises()
      await flushPromises()

      expect(form.props('processing')).toBe(false)
      expect(routerPush).not.toHaveBeenCalled()
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})
