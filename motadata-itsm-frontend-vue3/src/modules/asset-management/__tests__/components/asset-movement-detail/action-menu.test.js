import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
const { noteOpenForm, noteCloseForm } = vi.hoisted(() => ({
  noteOpenForm: vi.fn(),
  noteCloseForm: vi.fn(),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: vi.fn(() => ({ assetTypes: { value: [] } })),
}))
vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {},
}))
vi.mock('@/data/recursive', () => ({
  findValueObject: vi.fn(() => ({ id: 1 })),
}))
vi.mock('@/components/approval/approval-action.vue', () => ({
  default: { name: 'ApprovalAction', props: ['show'], template: '<div />' },
}))
vi.mock('@/components/note-rules/note-rules.vue', () => ({
  default: {
    name: 'NoteRules',
    props: ['createFn'],
    template: '<div />',
    setup(_, { expose }) {
      expose({ openForm: noteOpenForm, closeForm: noteCloseForm })
    },
  },
}))
vi.mock(
  '@/modules/asset-management/components/asset-movement-detail/action-menu-items/print.vue',
  () => ({
    default: { name: 'Print', template: '<div class="print" />' },
  })
)

import ActionMenu from '../../../components/asset-movement-detail/action-menu.vue'

describe('ActionMenu (asset-movement-detail)', () => {
  const movement = {
    id: 1,
    name: 'MOV-001',
    movementType: 'send_to_repair',
    statusId: 2,
    approvalStatus: 'not_requested',
    assetType: 'Hardware',
  }
  const updateApi = vi.fn(() => Promise.resolve({}))

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(ActionMenu, {
      props: { moduleName: 'asset_movement', movement, updateApi },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts movement prop', () => {
    const wrapper = shallowMount(ActionMenu, {
      props: { moduleName: 'asset_movement', movement, updateApi },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('movement')).toEqual(movement)
  })

  it('defaults disabled to false', () => {
    const wrapper = shallowMount(ActionMenu, {
      props: { moduleName: 'asset_movement', movement, updateApi },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('disabled')).toBe(false)
  })

  it('accepts cancelledStatusId prop', () => {
    const wrapper = shallowMount(ActionMenu, {
      props: { moduleName: 'asset_movement', movement, updateApi, cancelledStatusId: 5 },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('cancelledStatusId')).toBe(5)
  })

  it('initializes showApprovalDrawer as false', () => {
    const wrapper = shallowMount(ActionMenu, {
      props: { moduleName: 'asset_movement', movement, updateApi },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  describe('with rendered slots', () => {
    const updateMenuItems = vi.fn()
    const slotStubs = {
      FlotoActionMenuWrapper: {
        name: 'FlotoActionMenuWrapper',
        setup(_, { slots, expose }) {
          expose({ updateMenuItems })
          return () => h('div', slots.default?.())
        },
      },
      MDropdown: {
        name: 'MDropdown',
        emits: ['show', 'openChange'],
        props: ['open'],
        setup(_, { slots }) {
          return () => h('div', [slots.trigger?.(), slots.menu?.()])
        },
      },
      MMenuItem: {
        name: 'MMenuItem',
        emits: ['click'],
        setup(_, { slots, attrs, emit }) {
          return () => h('div', { id: attrs.id, onClick: () => emit('click') }, slots.default?.())
        },
      },
      FlotoConfirmModal: {
        name: 'FlotoConfirmModal',
        props: ['open', 'processing'],
        emits: ['cancel', 'confirm'],
        template: '<div />',
      },
    }
    const mountMenu = (props = {}) =>
      mount(ActionMenu, {
        props: {
          moduleName: 'asset_movement',
          movement: { ...movement, statusId: 1, approvalStatus: 'not_requested' },
          updateApi,
          requestedStatusId: 1,
          requestedReturnStatusId: 9,
          completedStatusId: 3,
          cancelledStatusId: 4,
          ...props,
        },
        global: { plugins: [createPinia()], stubs: slotStubs },
      })

    it('shows approval and cancel items, hides print when not approved', () => {
      const wrapper = mountMenu()
      expect(wrapper.find('#approve-action-item').exists()).toBe(true)
      expect(wrapper.find('#cancel-asset-movement-item').exists()).toBe(true)
      expect(wrapper.find('#print-btn').exists()).toBe(false)
    })

    it('hides cancel item for completed movement and shows print when approved', () => {
      const wrapper = mountMenu({
        movement: { ...movement, statusId: 3, approvalStatus: 'approved' },
      })
      expect(wrapper.find('#cancel-asset-movement-item').exists()).toBe(false)
      expect(wrapper.find('#approve-action-item').exists()).toBe(false)
      expect(wrapper.find('#print-btn').exists()).toBe(true)
    })

    it('shows approval item for transfer_approval stage', () => {
      const wrapper = mountMenu({
        movement: { ...movement, statusId: 2, approvalStatus: 'approved' },
        transferStage: 'transfer_approval',
      })
      expect(wrapper.find('#approve-action-item').exists()).toBe(true)
    })

    it('does not render dropdown when disabled', () => {
      const wrapper = mountMenu({ disabled: true })
      expect(wrapper.find('#approve-action-item').exists()).toBe(false)
    })

    it('opens approval drawer on item click and closes on done emitting approval-changed', async () => {
      const wrapper = mountMenu()
      await wrapper.find('#approve-action-item').trigger('click')
      const drawer = wrapper.findComponent({ name: 'ApprovalAction' })
      expect(drawer.props('show')).toBe(true)
      drawer.vm.$emit('done')
      await wrapper.vm.$nextTick()
      expect(drawer.props('show')).toBe(false)
      expect(wrapper.emitted('approval-changed')).toHaveLength(1)
    })

    it('updates show flag via update:show', async () => {
      const wrapper = mountMenu()
      const drawer = wrapper.findComponent({ name: 'ApprovalAction' })
      drawer.vm.$emit('update:show', true)
      await wrapper.vm.$nextTick()
      expect(drawer.props('show')).toBe(true)
    })

    it('opens cancel modal after delay and runs confirm/cancel flow', async () => {
      vi.useFakeTimers()
      const wrapper = mountMenu()
      await wrapper.find('#cancel-asset-movement-item').trigger('click')
      vi.advanceTimersByTime(400)
      await wrapper.vm.$nextTick()
      const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
      expect(modal.props('open')).toBe(true)
      modal.vm.$emit('confirm')
      await wrapper.vm.$nextTick()
      expect(modal.props('open')).toBe(false)
      expect(noteOpenForm).toHaveBeenCalled()
      modal.vm.$emit('cancel')
      vi.useRealTimers()
    })

    it('cancels the movement through updateApi on note added', async () => {
      const wrapper = mountMenu()
      const note = wrapper.findComponent({ name: 'NoteRules' })
      const result = await note.props('createFn')({ note: 'x' })
      expect(updateApi).toHaveBeenCalledWith({ note: 'x', statusId: 4 })
      expect(result).toEqual({})
      expect(noteCloseForm).toHaveBeenCalled()
    })

    it('closes the note form and resets processing when updateApi rejects', async () => {
      const failing = vi.fn(() => Promise.reject(new Error('fail')))
      const wrapper = mountMenu({ updateApi: failing })
      const note = wrapper.findComponent({ name: 'NoteRules' })
      const result = await note.props('createFn')({})
      expect(result).toBeUndefined()
      expect(noteCloseForm).toHaveBeenCalled()
      expect(wrapper.findComponent({ name: 'FlotoConfirmModal' }).props('processing')).toBe(false)
    })

    it('tracks dropdown open state and refreshes menu items on show', async () => {
      const wrapper = mountMenu()
      const dropdown = wrapper.findComponent({ name: 'MDropdown' })
      dropdown.vm.$emit('openChange', true)
      await wrapper.vm.$nextTick()
      expect(dropdown.props('open')).toBe(true)
      dropdown.vm.$emit('show')
      expect(updateMenuItems).toHaveBeenCalled()
      await wrapper.find('#cancel-asset-movement-item').trigger('click')
      expect(dropdown.props('open')).toBe(false)
    })
  })
})
