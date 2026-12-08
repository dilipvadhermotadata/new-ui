/**
 * Test type: Component
 * Covers: modules/user-survey/components/detail/header-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/components/detail-card/detail-header-v2.vue', () => ({
  default: {
    name: 'DetailHeaderV2',
    props: ['resource', 'moduleName', 'routeName', 'routeAction', 'pillText', 'titleText'],
    template: '<div><slot name="before-title" /><slot name="actions" /></div>',
  },
}))

import HeaderV2 from '@/modules/user-survey/components/detail/header-v2.vue'

function mountHeader(props = {}, slots = {}) {
  return mount(HeaderV2, {
    slots,
    props: {
      resource: { id: 5, name: 'SUR-5', displayName: 'Quarterly pulse' },
      moduleName: 'user_survey',
      ...props,
    },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: { template: '<button class="edit-btn"><slot /></button>' },
        MIcon: { template: '<i />' },
      },
    },
  })
}

describe('UserSurveyDetailHeaderV2', () => {
  it('shows the survey id as the pill and its display name as the title', () => {
    const shared = mountHeader().findComponent({ name: 'DetailHeaderV2' })
    expect(shared.props('pillText')).toBe('SUR-5')
    expect(shared.props('titleText')).toBe('Quarterly pulse')
  })

  // Prev/next and the copy link resolve user-survey.view, the legacy view's route.
  it('points navigation at the user-survey view route', () => {
    const shared = mountHeader().findComponent({ name: 'DetailHeaderV2' })
    expect(shared.props('routeName')).toBe('user-survey')
    expect(shared.props('routeAction')).toBeUndefined()
    expect(shared.props('moduleName')).toBe('user_survey')
  })

  it('emits edit from the pencil on an open survey', async () => {
    const wrapper = mountHeader()
    await wrapper.find('.edit-btn').trigger('click')
    expect(wrapper.emitted('edit')).toHaveLength(1)
  })

  it('hides edit on a closed or cancelled survey', () => {
    expect(mountHeader({ disabled: true }).find('.edit-btn').exists()).toBe(false)
  })

  it('renders the host before-title and actions slots', () => {
    const wrapper = mountHeader(
      {},
      { 'before-title': '<a class="back" />', actions: '<span class="menu" />' }
    )
    expect(wrapper.find('.back').exists()).toBe(true)
    expect(wrapper.find('.menu').exists()).toBe(true)
  })

  it('offers no status picker: status moves only through the actions', () => {
    expect(mountHeader().findComponent({ name: 'FlotoStatusPicker' }).exists()).toBe(false)
  })
})
