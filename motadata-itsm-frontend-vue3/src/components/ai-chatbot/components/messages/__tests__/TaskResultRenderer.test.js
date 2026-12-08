import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => ({ name: 'task-view' })) }),
}))

vi.mock('@/utils/auth', () => ({
  isPortalLogin: () => false,
}))

vi.mock('moment', () => ({
  default: () => ({ valueOf: () => Date.now() }),
}))

vi.mock('../../../utils/badge', () => ({
  getPriorityBadgeStyle: () => ({}),
  getStatusBadgeStyle: () => ({}),
}))

vi.mock('../../../utils/result-parser', () => ({
  parseToolResult: (r) => (typeof r === 'string' ? JSON.parse(r) : r) || {},
  getRecordId: () => '14',
}))

import TaskResultRenderer from '../tool-results/TaskResultRenderer.vue'

describe('TaskResultRenderer', () => {
  function mountCmp(
    result = { ID: 'TA-14', Subject: 'Fix bug', Priority: 'High', Status: 'In Progress' }
  ) {
    return mount(TaskResultRenderer, {
      props: { result },
    })
  }

  it('renders without errors', () => {
    const wrapper = mountCmp()
    expect(wrapper.exists()).toBe(true)
  })

  it('displays task ID and subject', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('TA-14')
    expect(wrapper.text()).toContain('Fix bug')
  })

  it('shows priority', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('High')
  })

  it('shows status', () => {
    const wrapper = mountCmp()
    expect(wrapper.text()).toContain('In Progress')
  })
})
