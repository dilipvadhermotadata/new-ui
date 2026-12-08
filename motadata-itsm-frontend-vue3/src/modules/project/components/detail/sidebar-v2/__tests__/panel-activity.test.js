import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/components/worklog/work-tracker-card.vue', () => ({
  default: {
    name: 'WorkTrackerCard',
    template: '<div class="work-tracker" />',
    props: {
      disabled: Boolean,
      customRules: Object,
      historyResource: Object,
      moduleName: String,
    },
  },
}))

import PanelActivity from '@/modules/project/components/detail/sidebar-v2/panel-activity.vue'

function mountPanel(props = {}) {
  return mount(PanelActivity, {
    props: { resource: { id: 4 }, resourceId: 4, moduleName: 'project', ...props },
    global: {
      stubs: {
        FlotoScrollView: { template: '<div><slot /></div>' },
      },
    },
  })
}

describe('ProjectPanelActivity', () => {
  it('shows a read-only work tracker scoped to project task worklogs', () => {
    const card = mountPanel().findComponent({ name: 'WorkTrackerCard' })
    expect(card.props('disabled')).toBe(true)
    expect(card.props('moduleName')).toBe('project')
    expect(card.props('customRules')).toEqual({ isAllowedWorklogAccessForTask: true })
  })
})
