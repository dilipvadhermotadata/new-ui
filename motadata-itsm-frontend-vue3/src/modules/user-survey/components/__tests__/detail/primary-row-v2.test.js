/**
 * Test type: Component
 * Covers: modules/user-survey/components/detail/primary-row-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/components/detail-card/detail-meta-row.vue', () => ({
  default: {
    name: 'DetailMetaRow',
    props: ['entries'],
    template:
      '<div><span v-for="e in entries" :key="e.key" :class="`entry-${e.key}`"><slot name="entry-icon" :entry="e" /></span></div>',
  },
}))

import PrimaryRowV2 from '@/modules/user-survey/components/detail/primary-row-v2.vue'

const UserDrawer = { name: 'FlotoUserDrawer', props: ['userId'], template: '<i class="user" />' }

function mountRow(resource = {}) {
  return mount(PrimaryRowV2, {
    props: {
      resource: {
        createdAt: 1,
        surveyStatus: 'design',
        owner: 4,
        surveyStartDate: -10,
        surveyEndDate: 20,
        ...resource,
      },
      moduleName: 'user_survey',
    },
    global: { stubs: { FlotoUserDrawer: UserDrawer, FlotoDot: { template: '<i class="dot" />' } } },
  })
}
const entries = (w) => w.findComponent({ name: 'DetailMetaRow' }).props('entries')

describe('UserSurveyPrimaryRowV2', () => {
  it('lists created, status, assignee and the survey window', () => {
    const list = entries(mountRow())
    expect(list.map((e) => e.key)).toEqual([
      'createdAt',
      'status',
      'owner',
      'surveyStartDate',
      'surveyEndDate',
    ])
    expect(list.find((e) => e.key === 'status')).toMatchObject({
      value: 'design',
      color: 'var(--neutral-regular)',
    })
    // Absolute values, as the legacy duration printed them.
    expect(list.find((e) => e.key === 'surveyStartDate').value).toBe('dt:10')
  })

  it('shows the assignee through the user drawer', () => {
    const drawer = mountRow().find('.entry-owner').findComponent(UserDrawer)
    expect(drawer.props('userId')).toBe(4)
  })

  it('reads an unassigned survey as ---', () => {
    const list = entries(mountRow({ owner: undefined }))
    expect(list.find((e) => e.key === 'owner-empty').value).toBe('---')
  })

  it('adds the response counts while the survey is live', () => {
    const live = entries(
      mountRow({
        surveyStatus: 'live',
        totalRequests: 10,
        receivedResponses: 4,
        pendingResponses: 6,
        completion: 40,
      })
    )
    expect(live.slice(-4).map((e) => [e.key, e.value])).toEqual([
      ['totalRequests', '10'],
      ['receivedResponses', '4'],
      ['pendingResponses', '6'],
      ['completion', '40'],
    ])
    expect(entries(mountRow()).some((e) => e.key === 'totalRequests')).toBe(false)
  })

  it('keeps the coloured dot on the status entry', () => {
    expect(mountRow().find('.entry-status .dot').exists()).toBe(true)
  })
})
