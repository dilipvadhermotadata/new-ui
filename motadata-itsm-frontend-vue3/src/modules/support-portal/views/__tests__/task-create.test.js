import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/modules/my-tasks/views/create.vue', () => ({
  default: {
    name: 'TaskCreate',
    inheritAttrs: false,
    template: '<div class="task-create" v-bind="$attrs" />',
  },
}))

vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: {
    name: 'FormRulesProvider',
    props: ['moduleName'],
    template: '<div class="form-rules-provider"><slot /></div>',
  },
}))

import TaskCreate from '@/modules/my-tasks/views/create.vue'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import SupportPortalTaskCreate from '../task-create.vue'

describe('support-portal/views/task-create.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  const mountComponent = (options = {}) =>
    mount(SupportPortalTaskCreate, {
      global: { plugins: [createPinia()] },
      ...options,
    })

  it('renders', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('is named SupportPortalTaskCreate', () => {
    expect(SupportPortalTaskCreate.name || SupportPortalTaskCreate.__name).toBe(
      'SupportPortalTaskCreate'
    )
  })

  it('scopes form rules to the task module', () => {
    const provider = mountComponent().findComponent(FormRulesProvider)

    expect(provider.exists()).toBe(true)
    expect(provider.props('moduleName')).toBe('task')
  })

  it('renders the my-tasks create view inside the provider', () => {
    const provider = mountComponent().findComponent(FormRulesProvider)

    expect(provider.findComponent(TaskCreate).exists()).toBe(true)
  })

  it('forwards attrs to the wrapped create view', () => {
    const wrapper = mountComponent({ attrs: { 'data-task-id': '42' } })

    expect(wrapper.findComponent(TaskCreate).attributes('data-task-id')).toBe('42')
  })
})
