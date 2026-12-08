import { describe, it, expect, beforeEach, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/modules/my-tasks/views/edit.vue', () => ({
  default: {
    name: 'TaskEdit',
    inheritAttrs: false,
    template: '<div class="task-edit" v-bind="$attrs" />',
  },
}))

vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: {
    name: 'FormRulesProvider',
    props: ['moduleName'],
    template: '<div class="form-rules-provider"><slot /></div>',
  },
}))

import TaskEdit from '@/modules/my-tasks/views/edit.vue'
import FormRulesProvider from '@/components/providers/form-rules-provider/form-rules-provider.vue'
import SupportPortalTaskEdit from '../task-edit.vue'

describe('support-portal/views/task-edit.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  const mountComponent = (options = {}) =>
    mount(SupportPortalTaskEdit, {
      global: { plugins: [createPinia()] },
      ...options,
    })

  it('renders', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('is named SupportPortalTaskEdit', () => {
    expect(SupportPortalTaskEdit.name || SupportPortalTaskEdit.__name).toBe('SupportPortalTaskEdit')
  })

  it('scopes form rules to the task module', () => {
    const provider = mountComponent().findComponent(FormRulesProvider)

    expect(provider.exists()).toBe(true)
    expect(provider.props('moduleName')).toBe('task')
  })

  it('renders the my-tasks edit view inside the provider', () => {
    const provider = mountComponent().findComponent(FormRulesProvider)

    expect(provider.findComponent(TaskEdit).exists()).toBe(true)
  })

  it('forwards attrs to the wrapped edit view', () => {
    const wrapper = mountComponent({ attrs: { 'data-task-id': '42' } })

    expect(wrapper.findComponent(TaskEdit).attributes('data-task-id')).toBe('42')
  })
})
