import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockInitTechnicians = vi.hoisted(() => vi.fn())
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ initTechnicians: mockInitTechnicians }),
}))
import { mount } from '@vue/test-utils'
import { bindingStubComponent } from '@tests/helpers/binding-stub'
import AccessScopeAddHolder from '../access-scope-add-holder.vue'

// Global stubs render only the default slot; these render the named slots the holder uses.
const MPopoverStub = {
  name: 'MPopover',
  props: ['open'],
  emits: ['openChange'],
  template:
    '<div class="stub-MPopover" :data-open="String(open)"><slot name="trigger" /><slot name="content" /></div>',
}
const FlotoFormStub = {
  name: 'FlotoForm',
  emits: ['submit'],
  template: '<form class="stub-FlotoForm"><slot /><slot name="submit" /></form>',
}
const FlotoAnchorLinkStub = {
  name: 'FlotoAnchorLink',
  emits: ['click'],
  template: '<a class="stub-FlotoAnchorLink" @click="$emit(\'click\')"><slot /></a>',
}

const mountComp = (props = {}) =>
  mount(AccessScopeAddHolder, {
    props: { label: 'add_technician', ...props },
    global: {
      stubs: {
        MPopover: MPopoverStub,
        FlotoForm: FlotoFormStub,
        FlotoAnchorLink: FlotoAnchorLinkStub,
        FlotoTechnicianPicker: bindingStubComponent('FlotoTechnicianPicker', [
          'modelValue',
          'excludeIds',
        ]),
        FlotoTechnicianGroupPicker: bindingStubComponent('FlotoTechnicianGroupPicker', [
          'modelValue',
        ]),
      },
    },
  })

const popover = (wrapper) => wrapper.find('.stub-MPopover')
const picker = (wrapper, group = false) =>
  wrapper.findComponent({ name: group ? 'FlotoTechnicianGroupPicker' : 'FlotoTechnicianPicker' })

describe('AccessScopeAddHolder', () => {
  beforeEach(() => vi.clearAllMocks())

  it('shows the label on the trigger link and as the popover title', () => {
    const wrapper = mountComp()

    expect(wrapper.find('.stub-FlotoAnchorLink').text()).toContain('add_technician')
    expect(wrapper.find('h6').text()).toBe('add_technician')
  })

  it('greys out the link on a disabled scope, says why, and never opens the picker', async () => {
    const wrapper = mountComp({ disabledReason: 'access_scope_disabled_assign_hint' })

    expect(wrapper.find('.stub-FlotoAnchorLink').exists()).toBe(false)
    const link = wrapper.find('[aria-disabled="true"]')
    expect(link.text()).toContain('add_technician')
    expect(link.text()).toContain('access_scope_disabled_assign_hint')

    await link.trigger('click')

    expect(popover(wrapper).attributes('data-open')).toBe('false')
  })

  it('offers the technician picker, excluding already added technicians', () => {
    const wrapper = mountComp({ excludeIds: [5, 6] })

    expect(picker(wrapper).exists()).toBe(true)
    expect(picker(wrapper, true).exists()).toBe(false)
    expect(wrapper.find('.stub-FlotoTechnicianPicker').attributes('data-exclude-ids')).toBe('5,6')
    expect(wrapper.find('#technician-holder-picker').exists()).toBe(true)
    expect(wrapper.find('#technician-add-btn').exists()).toBe(true)
    expect(wrapper.find('#technician-cancel-btn').exists()).toBe(true)
  })

  it('offers the group picker when group is set', () => {
    const wrapper = mountComp({ label: 'add_technician_group', group: true })

    expect(picker(wrapper, true).exists()).toBe(true)
    expect(picker(wrapper).exists()).toBe(false)
    expect(wrapper.find('#group-holder-picker').exists()).toBe(true)
    expect(wrapper.find('#group-add-btn').exists()).toBe(true)
    expect(wrapper.find('#group-cancel-btn').exists()).toBe(true)
  })

  it('opens and closes the popover from the trigger link', async () => {
    const wrapper = mountComp()
    expect(popover(wrapper).attributes('data-open')).toBe('false')

    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    expect(popover(wrapper).attributes('data-open')).toBe('true')

    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    expect(popover(wrapper).attributes('data-open')).toBe('false')
  })

  it('follows the popover openChange event', async () => {
    const wrapper = mountComp()

    await wrapper.findComponent({ name: 'MPopover' }).vm.$emit('openChange', true)

    expect(popover(wrapper).attributes('data-open')).toBe('true')
  })

  it.each([false, true])('binds the picker v-model to the selection (group: %s)', async (group) => {
    const wrapper = mountComp({ group })

    await picker(wrapper, group).vm.$emit('update:modelValue', [3, 4])

    expect(picker(wrapper, group).props('modelValue')).toEqual([3, 4])
  })

  it('emits the selection on submit, then clears it and closes', async () => {
    const wrapper = mountComp()
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    await picker(wrapper).vm.$emit('update:modelValue', [3, 4])

    await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')

    expect(wrapper.emitted('submit')).toEqual([[[3, 4]]])
    expect(picker(wrapper).props('modelValue')).toEqual([])
    expect(popover(wrapper).attributes('data-open')).toBe('false')
  })

  it('cancel clears the selection and closes without emitting', async () => {
    const wrapper = mountComp()
    await wrapper.find('.stub-FlotoAnchorLink').trigger('click')
    await picker(wrapper).vm.$emit('update:modelValue', [3])

    await wrapper.find('#technician-cancel-btn').trigger('click')

    expect(wrapper.emitted('submit')).toBeUndefined()
    expect(picker(wrapper).props('modelValue')).toEqual([])
    expect(popover(wrapper).attributes('data-open')).toBe('false')
  })

  describe('technician directory', () => {
    it('loads the technician directory on mount, so the picker is never empty', () => {
      mountComp()

      expect(mockInitTechnicians).toHaveBeenCalledTimes(1)
    })

    it('does not load it for the group variant, which reads a different store', () => {
      mountComp({ group: true })

      expect(mockInitTechnicians).not.toHaveBeenCalled()
    })
  })
})
