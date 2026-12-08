import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), resolve: () => ({ href: '/ticket/view/10' }) }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: (moduleName, routeName, args) => ({
      name: `${moduleName}.${routeName}`,
      params: args?.params,
    }),
  }),
}))
vi.mock('@/composables/useOpenPanels', () => ({
  useOpenPanels: () => ({
    openPanels: { value: [] },
    navigatePanel: vi.fn(),
    panelKey: (id, moduleName) => `${moduleName}:${id}`,
  }),
}))
vi.mock('@/state/page/helpers', () => ({
  usePageComputed: () => ({}),
}))
vi.mock('@/utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

const mockRequestStatus = vi.hoisted(() => ({
  value: [
    { id: 1, name: 'Open', color: '#00ff00' },
    { id: 2, name: 'Closed', color: '#ff0000' },
  ],
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({ requestStatus: mockRequestStatus }),
}))

vi.mock('@/components/split-button/split-button.vue', () => ({
  default: { name: 'SplitButton', template: '<div class="split-button-stub"><slot /></div>' },
}))
vi.mock('@/components/relation/add-relation-action.vue', () => ({
  default: { name: 'AddRelationAction', template: '<div class="add-relation-action-stub" />' },
}))

import HeaderV2 from '@/modules/ticket/components/detail/header-v2.vue'
import DetailHeaderV2 from '@/components/detail-card/detail-header-v2.vue'

const baseResource = { id: 10, name: 'REQ-10', subject: 'Something broke', statusId: 1 }

function mountHeader(props = {}) {
  return mount(HeaderV2, {
    props: {
      resource: baseResource,
      updateApi: vi.fn(),
      ...props,
    },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: {
          template: '<button :aria-label="ariaLabel" @click="$emit(\'click\')"><slot /></button>',
          props: ['ariaLabel'],
        },
        MIcon: { template: '<i />' },
        FlotoStatusPicker: {
          name: 'FlotoStatusPicker',
          props: ['modelValue', 'moduleName'],
          template:
            '<div class="flow-status-picker-stub"><slot name="trigger" :toggle="() => {}" :currentItem="null" :isOpen="false" /></div>',
        },
        FlotoDot: { template: '<span class="dot" />' },
      },
    },
  })
}

describe('TicketDetailHeaderV2', () => {
  it('delegates to the shared DetailHeaderV2 with pill/title mapped from resource.name/subject', () => {
    const wrapper = mountHeader()
    const shared = wrapper.findComponent(DetailHeaderV2)
    expect(shared.exists()).toBe(true)
    expect(shared.props('pillText')).toBe('REQ-10')
    expect(shared.props('titleText')).toBe('Something broke')
    expect(shared.props('routeName')).toBe('ticket')
    expect(shared.props('routeAction')).toBe('view')
    expect(shared.props('routeParams')).toEqual({ ticketType: 'request' })
    expect(shared.props('copyablePill')).toBe(true)
    expect(shared.props('copyableLink')).toBe(true)
  })

  it('points the copy link at the support portal route in portal mode', () => {
    const request = mountHeader({ isPortal: true }).findComponent(DetailHeaderV2)
    expect(request.props('routeName')).toBe('support-portal')
    expect(request.props('routeAction')).toBe('view-request')
    expect(request.props('routeParams')).toEqual({})
    const change = mountHeader({ isPortal: true, moduleName: 'change' }).findComponent(
      DetailHeaderV2
    )
    expect(change.props('routeAction')).toBe('view-change')
  })

  it('shows the Add Relation action when not disabled and not portal', () => {
    const wrapper = mountHeader()
    expect(wrapper.findComponent({ name: 'AddRelationAction' }).exists()).toBe(true)
  })

  it('hides the Add Relation action and status picker in portal mode', () => {
    const wrapper = mountHeader({ isPortal: true })
    expect(wrapper.findComponent({ name: 'AddRelationAction' }).exists()).toBe(false)
    expect(wrapper.findComponent({ name: 'FlotoStatusPicker' }).exists()).toBe(false)
  })

  it('hides the status picker when disabled', () => {
    const wrapper = mountHeader({ disabled: true })
    expect(wrapper.findComponent({ name: 'FlotoStatusPicker' }).exists()).toBe(false)
  })

  // The Relations tab is hidden at 0 relations, so the header action is the
  // only way in — a relation_tab Disable rule must reach it.
  it('disables Add Relation when a form rule disables the relation tab', () => {
    const wrapper = mountHeader({
      singleFieldRulesStateFn: (key) => (key === 'relation' ? { disable: true } : {}),
    })
    expect(wrapper.findComponent({ name: 'AddRelationAction' }).vm.$attrs.disabled).toBe(true)
  })

  it('leaves Add Relation enabled without a relation rule', () => {
    const wrapper = mountHeader()
    expect(wrapper.findComponent({ name: 'AddRelationAction' }).vm.$attrs.disabled).toBe(false)
  })

  it('emits relation-added when AddRelationAction emits added', () => {
    const wrapper = mountHeader()
    wrapper.findComponent({ name: 'AddRelationAction' }).vm.$emit('added', { id: 99 })
    expect(wrapper.emitted('relation-added')).toBeTruthy()
    expect(wrapper.emitted('relation-added')[0]).toEqual([{ id: 99 }])
  })

  it('calls updateApi with the new statusId on status change', () => {
    const updateApi = vi.fn()
    const wrapper = mountHeader({ updateApi })
    wrapper.findComponent({ name: 'FlotoStatusPicker' }).vm.$emit('update:model-value', 2)
    expect(updateApi).toHaveBeenCalledWith({ statusId: 2 })
  })

  it('does not call updateApi when the status is unchanged', () => {
    const updateApi = vi.fn()
    const wrapper = mountHeader({ updateApi })
    wrapper.findComponent({ name: 'FlotoStatusPicker' }).vm.$emit('update:model-value', 1)
    expect(updateApi).not.toHaveBeenCalled()
  })

  it('resolves the current status from resource.statusId, falling back to an empty object', () => {
    const wrapper = mountHeader({ resource: { ...baseResource, statusId: 999 } })
    expect(wrapper.vm.currentStatus).toEqual({})
  })
})
