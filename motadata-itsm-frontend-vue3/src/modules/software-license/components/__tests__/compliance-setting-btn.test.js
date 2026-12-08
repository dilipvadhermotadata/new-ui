/**
 * Test type: Component
 * Covers: components/compliance-setting-btn.vue — local form state + submit flow
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

import ComplianceSettingBtn from '../compliance-setting-btn.vue'

describe('ComplianceSettingBtn', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  const baseResource = {
    compliance: true,
    underUtilizationLimit: 30,
    overUtilizationLimit: 90,
  }

  function createWrapper(props = {}) {
    return mount(ComplianceSettingBtn, {
      props: {
        resource: baseResource,
        updateApi: vi.fn().mockResolvedValue({}),
        ...props,
      },
    })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('initializes formData from resource props', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.formData.compliance).toBe(true)
    expect(wrapper.vm.formData.underUtilizationLimit).toBe(30)
    expect(wrapper.vm.formData.overUtilizationLimit).toBe(90)
  })

  it('initial processing state is false', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleFormSubmit calls updateApi with current form data', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ updateApi })
    wrapper.vm.handleFormSubmit()
    expect(updateApi).toHaveBeenCalledWith(wrapper.vm.formData)
  })

  it('handleFormSubmit increments renderCount on success', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ updateApi })
    const before = wrapper.vm.renderCount
    await wrapper.vm.handleFormSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.renderCount).toBe(before + 1)
  })

  it('handleFormSubmit resets processing to false on completion', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ updateApi })
    await wrapper.vm.handleFormSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleFormSubmit resets processing to false on error', async () => {
    // Resolve with a rejected promise that we silently catch — the SUT chains .finally
    // which fires regardless. Using mockRejectedValue without a handler triggers an
    // unhandled rejection in the worker, so we capture it inline instead.
    const err = new Error('network')
    const updateApi = vi.fn(() =>
      Promise.reject(err)
        .catch(() => {
          throw err
        })
        .catch(() => {})
    )
    const wrapper = createWrapper({ updateApi })
    await wrapper.vm.handleFormSubmit()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.processing).toBe(false)
  })
})

/**
 * The popover's trigger and content slots. The global MPopover stub renders only
 * the default slot, so the bell indicator and the entire settings form inside
 * the popover were unreachable.
 */
describe('ComplianceSettingBtn popover contents', () => {
  const stubs = {
    MPopover: {
      name: 'MPopover',
      template:
        '<div class="pop"><div class="pt"><slot name="trigger" /></div><div class="pc"><slot name="content" /></div></div>',
    },
    FlotoForm: {
      name: 'FlotoForm',
      emits: ['submit'],
      template: '<form><slot /><slot name="submit" /></form>',
    },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: {
        modelValue: { type: null, default: undefined },
        label: { type: String, default: '' },
        rules: { type: null, default: undefined },
      },
      emits: ['update:modelValue'],
      template: '<div class="fi"><slot /></div>',
    },
    MSwitch: {
      name: 'MSwitch',
      props: { modelValue: { type: Boolean, default: false } },
      emits: ['update:model-value'],
      template: '<div class="sw" />',
    },
    MButton: {
      name: 'MButton',
      props: { loading: { type: Boolean, default: false } },
      template: '<button v-bind="$attrs"><slot /></button>',
    },
    MIcon: { name: 'MIcon', props: ['name'], template: '<i v-bind="$attrs" />' },
    MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
  }

  const resource = (over = {}) => ({
    compliance: true,
    underUtilizationLimit: 30,
    overUtilizationLimit: 90,
    ...over,
  })

  const mountPopover = (props = {}) => {
    setActivePinia(createPinia())
    return mount(ComplianceSettingBtn, {
      props: { resource: resource(), updateApi: vi.fn().mockResolvedValue({}), ...props },
      global: { stubs },
    })
  }

  const itemByLabel = (w, label) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('label') === label)

  const iconNamed = (w, name) =>
    w.findAllComponents({ name: 'MIcon' }).find((i) => i.props('name') === name)

  beforeEach(() => vi.clearAllMocks())

  it('shows a ringing bell while the licence is compliant', () => {
    const w = mountPopover({ resource: resource({ compliance: true }) })
    expect(iconNamed(w, 'bell')).toBeDefined()
    expect(iconNamed(w, 'bell-slash')).toBeUndefined()
    expect(w.find('.pt a').classes()).toContain('text-light')
  })

  it('shows a struck-through red bell once it is not', () => {
    const w = mountPopover({ resource: resource({ compliance: false }) })
    expect(iconNamed(w, 'bell-slash')).toBeDefined()
    expect(iconNamed(w, 'bell')).toBeUndefined()
    expect(w.find('.pt a').classes()).toContain('text-secondary-red')
  })

  it('titles the popover as the compliance setting', () => {
    expect(mountPopover().find('.pc h6').text()).toBe('compliance_setting')
  })

  it('toggles the enabled switch into the form data', async () => {
    const w = mountPopover()
    expect(w.findComponent({ name: 'MSwitch' }).props('modelValue')).toBe(true)

    await w.findComponent({ name: 'MSwitch' }).vm.$emit('update:model-value', false)

    expect(w.vm.formData.compliance).toBe(false)
  })

  it('edits the under and over utilisation limits', async () => {
    const w = mountPopover()

    await itemByLabel(w, 'under_utilization_limit').vm.$emit('update:modelValue', 40)
    await itemByLabel(w, 'over_utilization_limit').vm.$emit('update:modelValue', 95)

    expect(w.vm.formData.underUtilizationLimit).toBe(40)
    expect(w.vm.formData.overUtilizationLimit).toBe(95)
  })

  it('caps the under-utilisation limit at the over-utilisation limit', () => {
    const w = mountPopover()
    expect(itemByLabel(w, 'under_utilization_limit').props('rules')).toEqual({
      numeric: true,
      max_value: 90,
      min_value: 0,
    })
  })

  it('falls back to 100 as the cap when no over-utilisation limit is set', async () => {
    const w = mountPopover({ resource: resource({ overUtilizationLimit: 0 }) })
    expect(itemByLabel(w, 'under_utilization_limit').props('rules').max_value).toBe(100)
  })

  it('bounds the over-utilisation limit to 1..100', () => {
    const w = mountPopover()
    expect(itemByLabel(w, 'over_utilization_limit').props('rules')).toBe(
      'numeric|max_value:100|min_value:1'
    )
  })

  it('saves when the form submits, and shows the button busy meanwhile', async () => {
    let resolveUpdate
    const updateApi = vi.fn(() => new Promise((r) => (resolveUpdate = r)))
    const w = mountPopover({ updateApi })

    await w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await w.vm.$nextTick()
    expect(updateApi).toHaveBeenCalledWith(w.vm.formData)
    // the first MButton is the popover trigger; the submit button is the last
    expect(w.findAllComponents({ name: 'MButton' }).at(-1).props('loading')).toBe(true)

    resolveUpdate({})
    await flushPromises()
    expect(w.vm.processing).toBe(false)
  })

  it('remounts the popover after a successful save so it reopens clean', async () => {
    const w = mountPopover()
    const before = w.vm.renderCount

    await w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await flushPromises()

    expect(w.vm.renderCount).toBe(before + 1)
  })

  it('discards unsaved edits when the popover is closed and reopened', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const w = mountPopover({ updateApi })
    const popover = w.findComponent({ name: 'MPopover' })

    await popover.vm.$emit('update:open', true)
    await w.findComponent({ name: 'MSwitch' }).vm.$emit('update:model-value', false)
    await itemByLabel(w, 'under_utilization_limit').vm.$emit('update:modelValue', 55)
    await itemByLabel(w, 'over_utilization_limit').vm.$emit('update:modelValue', 70)
    await popover.vm.$emit('update:open', false)
    await popover.vm.$emit('update:open', true)

    expect(w.vm.formData).toEqual({
      compliance: true,
      underUtilizationLimit: 30,
      overUtilizationLimit: 90,
    })
    expect(w.findComponent({ name: 'MSwitch' }).props('modelValue')).toBe(true)
    expect(itemByLabel(w, 'under_utilization_limit').props('modelValue')).toBe(30)
    expect(updateApi).not.toHaveBeenCalled()
  })

  it('reopens with the latest stored values when the resource changes', async () => {
    const w = mountPopover()
    await w.setProps({
      resource: resource({
        compliance: false,
        underUtilizationLimit: 10,
        overUtilizationLimit: 60,
      }),
    })

    await w.findComponent({ name: 'MPopover' }).vm.$emit('update:open', true)

    expect(w.vm.formData).toEqual({
      compliance: false,
      underUtilizationLimit: 10,
      overUtilizationLimit: 60,
    })
  })

  it('keeps in-progress edits while the popover stays open', async () => {
    const w = mountPopover()
    await w.findComponent({ name: 'MPopover' }).vm.$emit('update:open', true)
    await itemByLabel(w, 'under_utilization_limit').vm.$emit('update:modelValue', 45)

    expect(w.vm.formData.underUtilizationLimit).toBe(45)
  })
})
