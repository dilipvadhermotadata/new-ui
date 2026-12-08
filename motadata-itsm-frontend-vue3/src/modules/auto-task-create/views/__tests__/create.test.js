import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { createAutoTaskCreateApi, routerPush, formStub } = vi.hoisted(() => ({
  createAutoTaskCreateApi: vi.fn(),
  routerPush: vi.fn(),
  formStub: {
    name: 'AutoTaskCreateForm',
    props: ['moduleName', 'processing', 'avoidDefaultValue', 'defaultValue'],
    emits: ['submit'],
    template: '<div class="stub-AutoTaskCreateForm" />',
  },
}))

vi.mock('../../auto-task-create-api', () => ({
  createAutoTaskCreateApi,
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: routerPush }),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: (mod, route) => ({ name: route ? `admin.${mod}.${route}` : `admin.${mod}` }),
  }),
}))

vi.mock('@/constants', () => ({
  default: { TASK: 'task' },
}))

vi.mock('@/data/task', () => ({
  defaultTask: { subject: '', priority: 'medium' },
}))

vi.mock('../../components/auto-task-create-form.vue', () => ({
  default: formStub,
}))

import CreateView from '../create.vue'

describe('views/create.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders the AutoTaskCreateForm', () => {
    const wrapper = shallowMount(CreateView)
    expect(wrapper.findComponent({ name: 'AutoTaskCreateForm' }).exists()).toBe(true)
  })

  it('passes moduleName="task" and avoidDefaultValue=false', () => {
    const wrapper = shallowMount(CreateView)
    const form = wrapper.findComponent({ name: 'AutoTaskCreateForm' })
    expect(form.props('moduleName')).toBe('task')
    expect(form.props('avoidDefaultValue')).toBe(false)
  })

  it('starts with processing=false and seeds defaultValue with empty schedule', () => {
    const wrapper = shallowMount(CreateView)
    const form = wrapper.findComponent({ name: 'AutoTaskCreateForm' })
    expect(form.props('processing')).toBe(false)
    expect(form.props('defaultValue').flotoSchedule).toEqual({})
    // Cloned defaultTask fields are merged in
    expect(form.props('defaultValue').subject).toBe('')
  })

  it('on submit: calls createAutoTaskCreateApi, sets processing during the call, navigates back on success', async () => {
    let resolveCreate
    createAutoTaskCreateApi.mockReturnValueOnce(
      new Promise((resolve) => {
        resolveCreate = resolve
      })
    )
    const wrapper = shallowMount(CreateView)
    const form = wrapper.findComponent({ name: 'AutoTaskCreateForm' })

    form.vm.$emit('submit', { name: 'New Schedule' })
    await wrapper.vm.$nextTick()

    expect(createAutoTaskCreateApi).toHaveBeenCalledWith({ name: 'New Schedule' })
    expect(form.props('processing')).toBe(true)

    resolveCreate({})
    await flushPromises()

    expect(routerPush).toHaveBeenCalledWith({ name: 'admin.auto-task-create' })
    expect(form.props('processing')).toBe(false)
  })

  it('on submit failure: clears processing and does not navigate', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      createAutoTaskCreateApi.mockRejectedValueOnce(new Error('boom'))
      const wrapper = shallowMount(CreateView)
      const form = wrapper.findComponent({ name: 'AutoTaskCreateForm' })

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
