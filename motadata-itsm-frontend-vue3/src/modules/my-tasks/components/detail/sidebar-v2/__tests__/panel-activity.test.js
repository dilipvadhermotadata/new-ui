import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: () => ({ getWorklogAccess: (m) => (m === 'project' ? 'groupId' : '') }),
}))

import PanelActivity from '@/modules/my-tasks/components/detail/sidebar-v2/panel-activity.vue'
import WorkTrackerCard from '@/components/worklog/work-tracker-card.vue'
import AttachmentsCard from '@/components/attachments/attachments-card.vue'

const baseResource = { id: 1, groupId: 5, owner: 3, fileAttachments: [] }

function mountPanel(props = {}) {
  return shallowMount(PanelActivity, {
    props: { resource: baseResource, resourceId: 1, ...props },
  })
}

describe('MyTaskPanelActivity — work tracker', () => {
  it('lets anyone who can see a normal task add worklogs, like the task drawer', () => {
    const card = mountPanel({ resource: { ...baseResource, moduleName: 'request' } }).findComponent(
      WorkTrackerCard
    )
    expect(card.props('customRules')).toEqual({ isAllowedWorklogAccessForTask: true })
  })

  it('scopes the work history list to this task', () => {
    const resource = { ...baseResource, moduleName: 'request' }
    expect(
      mountPanel({ resource }).findComponent(WorkTrackerCard).props('historyResource')
    ).toEqual(resource)
  })

  it('applies the project worklog rule to a project task', () => {
    const card = mountPanel({ resource: { ...baseResource, moduleName: 'project' } }).findComponent(
      WorkTrackerCard
    )
    expect(card.props('customRules')).toEqual({ allowedWorklogAccess: 'groupId' })
  })

  it('renders the shared WorkTrackerCard for the task module', () => {
    const card = mountPanel({ disabled: true }).findComponent(WorkTrackerCard)
    expect(card.exists()).toBe(true)
    expect(card.props()).toMatchObject({
      resource: baseResource,
      resourceId: 1,
      moduleName: 'task',
      disabled: true,
    })
  })
})

describe('MyTaskPanelActivity — attachments', () => {
  it('renders the shared AttachmentsCard with the task record and disabled state', () => {
    const card = mountPanel({ disabled: true }).findComponent(AttachmentsCard)
    expect(card.exists()).toBe(true)
    expect(card.props()).toMatchObject({ resource: baseResource, disabled: true })
  })

  it("turns the card's updateApi write into an update:modelValue field patch", () => {
    const wrapper = mountPanel()
    const next = [{ refFileName: 'b.pdf' }]
    wrapper.findComponent(AttachmentsCard).props('updateApi')({ id: 1, fileAttachments: next })
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([{ fileAttachments: next }])
  })
})
