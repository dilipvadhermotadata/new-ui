/**
 * Test type: Component
 * Covers: modules/asset-management/components/asset-movement-detail/header-v2.vue
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }),
}))
const getRoute = vi.fn((name, opts) => ({ name, params: opts.params }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getRoute }),
}))
vi.mock('@/components/detail-card/detail-header-v2.vue', () => ({
  default: {
    name: 'DetailHeaderV2',
    props: ['resource', 'moduleName', 'routeName', 'routeAction', 'pillText', 'titleText'],
    template: '<div><slot name="before-title" /><slot name="actions" /></div>',
  },
}))

const FlotoLinkStub = {
  name: 'FlotoLink',
  props: ['to', 'disabled'],
  template: '<a class="edit-link"><slot /></a>',
}

vi.mock('@/modules/asset-management/composables/useAssetMovementStatus', async () => {
  const { ref } = await import('vue')
  return {
    useAssetMovementStatus: () => ({
      currentStatus: ref({ color: '#123' }),
      stageKey: ref('initiate_transfer'),
      stageStatusId: ref(3),
      stageLabel: ref('Initiate Transfer'),
      statusLabel: ref('Initiate Transfer: In Progress'),
    }),
  }
})
vi.mock('@/components/split-button/split-button.vue', () => ({
  default: { name: 'SplitButton', template: '<button class="status-trigger"><slot /></button>' },
}))

const StatusPickerStub = {
  name: 'FlotoStatusPicker',
  props: ['modelValue', 'moduleName', 'stage', 'searchable'],
  emits: ['update:model-value'],
  template:
    '<div class="status-picker"><slot name="before-menu" /><slot name="trigger" :toggle="() => {}" :is-open="false" /></div>',
}

import HeaderV2 from '@/modules/asset-management/components/asset-movement-detail/header-v2.vue'

function mountHeader(props = {}, slots = {}) {
  return mount(HeaderV2, {
    slots,
    props: {
      resource: { id: 5, name: 'AM-5', movementType: 'send_to_repair' },
      moduleName: 'asset_movement',
      ...props,
    },
    global: {
      stubs: {
        MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        MButton: {
          props: ['disabled'],
          template: '<button :disabled="disabled"><slot /></button>',
        },
        MIcon: { template: '<i />' },
        FlotoLink: FlotoLinkStub,
        FlotoStatusPicker: StatusPickerStub,
        FlotoDot: { template: '<i />' },
      },
    },
  })
}

describe('AssetMovementDetailHeaderV2', () => {
  it('shows the movement id as the pill and its type as the title', () => {
    const shared = mountHeader().findComponent({ name: 'DetailHeaderV2' })
    expect(shared.props('pillText')).toBe('AM-5')
    expect(shared.props('titleText')).toBe('tc:send_to_repair')
  })

  // Prev/next and the copy link resolve this route, as the legacy view's buttons did.
  it('points navigation at the movement-view route', () => {
    const shared = mountHeader().findComponent({ name: 'DetailHeaderV2' })
    expect(shared.props('routeName')).toBe('asset-management')
    expect(shared.props('routeAction')).toBe('movement-view')
  })

  it.each([
    ['send_to_repair', 'movement-sendtorepairedit'],
    ['return_from_repair', 'movement-returnfromrepairedit'],
    ['asset_transfer', 'movement-assettransferedit'],
  ])('links %s to its own edit route', (movementType, routeName) => {
    const link = mountHeader({ resource: { id: 5, movementType } }).findComponent(FlotoLinkStub)
    expect(link.props('to')).toEqual({ name: routeName, params: { id: 5 } })
  })

  it('hides edit on a completed or cancelled movement', () => {
    expect(mountHeader({ disabled: true }).find('.edit-link').exists()).toBe(false)
  })

  it('keeps edit visible but locked outside a draft, with no link to follow', () => {
    const wrapper = mountHeader({ editDisabled: true })
    expect(wrapper.findComponent(FlotoLinkStub).exists()).toBe(false)
    expect(wrapper.find('button').attributes('disabled')).toBeDefined()
  })

  it('renders the host title-extra and actions slots', () => {
    const wrapper = mountHeader(
      {},
      { 'title-extra': '<span class="open-record" />', actions: '<span class="refresh" />' }
    )
    expect(wrapper.find('.open-record').exists()).toBe(true)
    expect(wrapper.find('.refresh').exists()).toBe(true)
  })

  it('offers the stage-scoped status control only when status is editable', () => {
    expect(mountHeader().find('.status-picker').exists()).toBe(false)
    const picker = mountHeader({ statusEditable: true }).findComponent(StatusPickerStub)
    expect(picker.props()).toMatchObject({
      moduleName: 'asset_movement',
      stage: 'initiate_transfer',
      searchable: false,
    })
  })

  it('labels the control with the stage-prefixed status and heads the menu with the stage', () => {
    const text = mountHeader({ statusEditable: true }).find('.status-picker').text()
    expect(text).toContain('Initiate Transfer: In Progress')
    expect(text).toContain('Initiate Transfer')
  })

  it('emits status-change for a new status only', () => {
    const wrapper = mountHeader({
      statusEditable: true,
      resource: { id: 5, movementType: 'asset_transfer', statusId: 3 },
    })
    const picker = wrapper.findComponent(StatusPickerStub)
    picker.vm.$emit('update:model-value', 3)
    picker.vm.$emit('update:model-value', 4)
    expect(wrapper.emitted('status-change')).toEqual([[4]])
  })
})
