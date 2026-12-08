import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

const mockErrorNotification = vi.hoisted(() => vi.fn())
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: mockErrorNotification }),
}))

import DetailEditPopover from '../detail-edit-popover.vue'

const systemValidate = vi.fn()
const stubs = {
  FieldsFormModal: {
    name: 'FieldsFormModal',
    props: ['open', 'title', 'search', 'updating', 'visibleCount', 'totalCount'],
    emits: ['update:open', 'update:search', 'submit'],
    template: '<div><slot /></div>',
  },
  FlotoForm: {
    name: 'FlotoForm',
    methods: { validate: systemValidate },
    template: '<form><slot /></form>',
  },
}

// Stands in for AdditionalInfo / CustomFieldsSection: submit() hands its patch
// to the update fn the popover gave it through the #custom slot.
function customForm({ valid = true, patch = { 11: 'x' }, hasFields = true, dirty = true } = {}) {
  const form = {
    hasFields,
    dirty,
    visibleFieldCount: 2,
    totalFieldCount: 3,
    validate: vi.fn().mockResolvedValue(valid),
    submit: vi.fn(() => form.updateFn(patch)),
  }
  return form
}

function mountPopover(props = {}, form = customForm()) {
  const wrapper = shallowMount(DetailEditPopover, {
    props: {
      open: true,
      title: 'Edit',
      systemLabels: ['Name', 'Description'],
      customForm: form,
      save: vi.fn().mockResolvedValue({}),
      ...props,
    },
    slots: {
      system:
        '<template #system="{ matches }"><i class="sys" :data-name="matches(\'Name\')" /></template>',
      custom:
        '<template #custom="{ updateFn }"><b class="custom" :data-fn="!!updateFn" /></template>',
    },
    global: { stubs },
  })
  // The slot's updateFn is the popover's capture; wire the fake form to it.
  form && (form.updateFn = wrapper.vm.$.setupState.captureCustomPatch)
  return wrapper
}

const modal = (wrapper) => wrapper.findComponent({ name: 'FieldsFormModal' })

describe('DetailEditPopover', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    systemValidate.mockResolvedValue(true)
  })

  it('counts system and custom fields for the search strip', async () => {
    const wrapper = mountPopover()
    expect(modal(wrapper).props('totalCount')).toBe(5)
    modal(wrapper).vm.$emit('update:search', 'desc')
    await nextTick()
    expect(modal(wrapper).props('visibleCount')).toBe(3)
    expect(wrapper.find('.sys').attributes('data-name')).toBe('false')
  })

  it('clears the search each time the popover reopens', async () => {
    const wrapper = mountPopover({ open: false })
    modal(wrapper).vm.$emit('update:search', 'desc')
    await nextTick()
    expect(modal(wrapper).props('search')).toBe('desc')
    await wrapper.setProps({ open: true })
    expect(modal(wrapper).props('search')).toBe('')
    expect(modal(wrapper).props('visibleCount')).toBe(4)
  })

  it('saves the custom patch once and closes when both forms are valid', async () => {
    const save = vi.fn().mockResolvedValue({})
    const wrapper = mountPopover({ save })
    modal(wrapper).vm.$emit('submit')
    await flushPromises()
    expect(save).toHaveBeenCalledTimes(1)
    expect(save).toHaveBeenCalledWith({ 11: 'x' })
    expect(wrapper.emitted('update:open').at(-1)).toEqual([false])
  })

  it('keeps the search through Update, and still validates what it hides', async () => {
    systemValidate.mockRejectedValue(new Error('invalid'))
    const wrapper = mountPopover()
    modal(wrapper).vm.$emit('update:search', 'desc')
    await nextTick()
    modal(wrapper).vm.$emit('submit')
    await flushPromises()
    expect(modal(wrapper).props('search')).toBe('desc')
    expect(systemValidate).toHaveBeenCalledTimes(1)
  })

  it('saves nothing and stays open when the system form is invalid', async () => {
    systemValidate.mockRejectedValue(new Error('invalid'))
    const save = vi.fn()
    const form = customForm()
    const wrapper = mountPopover({ save }, form)
    modal(wrapper).vm.$emit('submit')
    await flushPromises()
    expect(save).not.toHaveBeenCalled()
    expect(form.submit).not.toHaveBeenCalled()
    expect(mockErrorNotification).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('update:open')).toBeUndefined()
  })

  it('saves nothing when the custom form is invalid', async () => {
    const save = vi.fn()
    const wrapper = mountPopover({ save }, customForm({ valid: false }))
    modal(wrapper).vm.$emit('submit')
    await flushPromises()
    expect(save).not.toHaveBeenCalled()
    expect(mockErrorNotification).toHaveBeenCalledTimes(1)
  })

  it('saves the system fields alone when there are no custom fields', async () => {
    const save = vi.fn().mockResolvedValue({})
    const form = customForm({ hasFields: false })
    const wrapper = mountPopover({ save }, form)
    modal(wrapper).vm.$emit('submit')
    await flushPromises()
    expect(form.submit).not.toHaveBeenCalled()
    expect(save).toHaveBeenCalledWith(null)
  })

  // A rename must never be blocked by an unrelated custom field, as with the
  // old edit drawer, which had no custom fields at all.
  it('leaves untouched custom fields out of validation and the save', async () => {
    const save = vi.fn().mockResolvedValue({})
    const form = customForm({ dirty: false, valid: false })
    const wrapper = mountPopover({ save }, form)
    modal(wrapper).vm.$emit('submit')
    await flushPromises()
    expect(form.validate).not.toHaveBeenCalled()
    expect(form.submit).not.toHaveBeenCalled()
    expect(save).toHaveBeenCalledWith(null)
    expect(wrapper.emitted('update:open').at(-1)).toEqual([false])
  })

  it('stays open when the save fails', async () => {
    const save = vi.fn().mockRejectedValue(new Error('nope'))
    const wrapper = mountPopover({ save })
    modal(wrapper).vm.$emit('submit')
    await flushPromises()
    expect(wrapper.emitted('update:open')).toBeUndefined()
    expect(modal(wrapper).props('updating')).toBe(false)
  })

  it('waits for host work such as an upload before saving', async () => {
    const save = vi.fn()
    const wrapper = mountPopover({ save, busy: true })
    expect(modal(wrapper).props('updating')).toBe(true)
    modal(wrapper).vm.$emit('submit')
    await flushPromises()
    expect(save).not.toHaveBeenCalled()
  })

  it('forwards a close from the shell', () => {
    const wrapper = mountPopover()
    modal(wrapper).vm.$emit('update:open', false)
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('says so, and saves nothing, when the custom form never hands over its patch', async () => {
    vi.useFakeTimers()
    const save = vi.fn()
    const form = customForm()
    form.submit = vi.fn()
    const wrapper = mountPopover({ save }, form)
    modal(wrapper).vm.$emit('submit')
    await vi.advanceTimersByTimeAsync(5000)
    expect(save).not.toHaveBeenCalled()
    expect(mockErrorNotification).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('update:open')).toBeUndefined()
    vi.useRealTimers()
  })
})
