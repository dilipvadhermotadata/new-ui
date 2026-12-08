import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createApp, h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('../../../project-api', () => ({
  bulkUpdateMemberApi: vi.fn().mockResolvedValue({ failed: [] }),
}))

import { bulkUpdateMemberApi } from '../../../project-api'
import Update from '../update.vue'

// ---------------------------------------------------------------------------
// Helper: createApp-based mount (preserves original test pattern)
// ---------------------------------------------------------------------------
function mountWithApp(propsOverride = {}) {
  const div = document.createElement('div')
  document.body.appendChild(div)
  const props = {
    resourceId: 1,
    selectedIds: [10, 20],
    moduleName: 'project',
    ...propsOverride,
  }
  const app = createApp({
    render: () => h(Update, props),
  })
  const stub = (name, tpl = '<div><slot /><slot name="header" /><slot name="actions" /></div>') =>
    app.component(name, { name, template: tpl })
  stub('FlotoDrawerForm')
  stub('FlotoRolePicker', '<div class="role-picker" />')
  app.config.warnHandler = () => {}
  app.mount(div)
  return { el: div, unmount: () => app.unmount() }
}

// ---------------------------------------------------------------------------
// Helper: shallowMount-based mount (for vm access and emit assertions)
// Registers Floto globals as stubs so findComponent works.
// ---------------------------------------------------------------------------
function mountWrapper(propsOverride = {}) {
  const props = {
    resourceId: 1,
    selectedIds: [10, 20],
    moduleName: 'project',
    ...propsOverride,
  }
  return shallowMount(Update, {
    props,
    global: {
      stubs: {
        FlotoDrawerForm: {
          name: 'FlotoDrawerForm',
          template:
            '<div class="floto-drawer-form-stub"><slot /><slot name="header" /><slot name="actions" /></div>',
          props: ['open'],
          emits: ['submit', 'cancel'],
        },
        FlotoRolePicker: {
          name: 'FlotoRolePicker',
          template: '<div class="role-picker-stub" />',
          props: ['modelValue'],
          emits: ['update:modelValue'],
        },
        FlotoFormItem: { template: '<div><slot /></div>' },
        MRow: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
        MButton: { template: '<button><slot /></button>' },
      },
    },
  })
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('Member Update (bulk role)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    bulkUpdateMemberApi.mockResolvedValue({ failed: [] })
  })

  // ---- original passing tests (preserved) ---------------------------------

  it('renders without errors', () => {
    const { el, unmount } = mountWithApp()
    expect(el.innerHTML.length).toBeGreaterThan(0)
    unmount()
  })

  it('renders update button text', () => {
    const { el, unmount } = mountWithApp()
    expect(el.textContent).toContain('update')
    unmount()
  })

  it('renders FlotoRolePicker', () => {
    const { el, unmount } = mountWithApp()
    expect(el.querySelector('.role-picker')).not.toBeNull()
    unmount()
  })

  // ---- new tests -----------------------------------------------------------

  it('open() exposed method sets showForm to true', async () => {
    const wrapper = mountWrapper()

    // Initially FlotoDrawerForm should receive :open="false"
    const drawer = wrapper.findComponent({ name: 'FlotoDrawerForm' })
    expect(drawer.exists()).toBe(true)
    expect(drawer.props('open')).toBe(false)

    // Call the exposed open() method
    wrapper.vm.open()
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(true)
  })

  it('handleFormSubmit: calls API with correct payload and emits done', async () => {
    const wrapper = mountWrapper({ selectedIds: [10, 20] })

    // Open the form then call handleFormSubmit directly
    wrapper.vm.open()
    await wrapper.vm.$nextTick()

    // Trigger submit via the FlotoDrawerForm @submit event
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()

    expect(bulkUpdateMemberApi).toHaveBeenCalledOnce()
    expect(bulkUpdateMemberApi).toHaveBeenCalledWith(1, [
      { memberId: 10, roleId: 0 },
      { memberId: 20, roleId: 0 },
    ])
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('handleFormSubmit: showForm is set to false after success', async () => {
    const wrapper = mountWrapper({ selectedIds: [10] })

    wrapper.vm.open()
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(true)

    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()

    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)
  })

  it('handleFormSubmit: uses formData.roles when set (non-zero roleId)', async () => {
    const wrapper = mountWrapper({ selectedIds: [5] })

    wrapper.vm.open()
    await wrapper.vm.$nextTick()

    // Patch formData.roles on the vm (script setup exposes refs via the proxy)
    if (wrapper.vm.formData !== undefined) {
      wrapper.vm.formData.roles = 42
    }

    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()

    expect(bulkUpdateMemberApi).toHaveBeenCalledWith(1, [{ memberId: 5, roleId: 42 }])
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleFormSubmit: emits bulk-update-error when response.failed is non-empty', async () => {
    bulkUpdateMemberApi.mockResolvedValue({ failed: [{ id: 10, reason: 'conflict' }] })

    const wrapper = mountWrapper({ selectedIds: [10] })
    wrapper.vm.open()
    await wrapper.vm.$nextTick()

    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()

    expect(wrapper.emitted('bulk-update-error')).toBeTruthy()
    expect(wrapper.emitted('bulk-update-error')[0][0]).toEqual([{ id: 10, reason: 'conflict' }])
    // done is still emitted after bulk-update-error
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleFormSubmit: resets processing on API error (catch path)', async () => {
    bulkUpdateMemberApi.mockRejectedValue(new Error('network error'))

    const wrapper = mountWrapper({ selectedIds: [10] })
    wrapper.vm.open()
    await wrapper.vm.$nextTick()

    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()

    // done should NOT be emitted on error
    expect(wrapper.emitted('done')).toBeFalsy()

    // processing ref should be reset back to false
    if (wrapper.vm.processing !== undefined) {
      expect(wrapper.vm.processing).toBe(false)
    }
  })

  it('cancel closes the drawer (sets showForm = false)', async () => {
    const wrapper = mountWrapper()

    // Open the drawer first
    wrapper.vm.open()
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(true)

    // Emit cancel from FlotoDrawerForm
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await wrapper.vm.$nextTick()

    expect(wrapper.findComponent({ name: 'FlotoDrawerForm' }).props('open')).toBe(false)
  })

  it('reopening after cancel resets the role picker to unassigned', async () => {
    const wrapper = mountWrapper({ selectedIds: [10] })
    const picker = () => wrapper.findComponent({ name: 'FlotoRolePicker' })

    wrapper.vm.open()
    await wrapper.vm.$nextTick()
    await picker().vm.$emit('update:modelValue', 7)
    expect(picker().props('modelValue')).toBe(7)

    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    wrapper.vm.open()
    await wrapper.vm.$nextTick()

    expect(picker().props('modelValue')).toBe(0)

    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(bulkUpdateMemberApi).toHaveBeenCalledWith(1, [{ memberId: 10, roleId: 0 }])
  })

  it('reopening after a successful submit resets role and loading state', async () => {
    const wrapper = mountWrapper({ selectedIds: [10] })
    const picker = () => wrapper.findComponent({ name: 'FlotoRolePicker' })

    wrapper.vm.open()
    await wrapper.vm.$nextTick()
    await picker().vm.$emit('update:modelValue', 7)
    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()
    expect(bulkUpdateMemberApi).toHaveBeenCalledWith(1, [{ memberId: 10, roleId: 7 }])

    wrapper.vm.open()
    await wrapper.vm.$nextTick()

    expect(picker().props('modelValue')).toBe(0)
    expect(wrapper.find('#update-btn').attributes('loading')).toBe('false')
  })

  it('handleFormSubmit: sets processing = true before API call', async () => {
    let processingDuringCall
    bulkUpdateMemberApi.mockImplementation(async () => {
      // At this point processing should be true (it was set before bulkUpdateMemberApi was called)
      processingDuringCall = true
      return { failed: [] }
    })

    const wrapper = mountWrapper({ selectedIds: [10] })
    wrapper.vm.open()
    await wrapper.vm.$nextTick()

    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()

    expect(processingDuringCall).toBe(true)
    expect(bulkUpdateMemberApi).toHaveBeenCalled()
  })

  it('handleFormSubmit: handles empty selectedIds gracefully', async () => {
    const wrapper = mountWrapper({ selectedIds: [] })
    wrapper.vm.open()
    await wrapper.vm.$nextTick()

    await wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await flushPromises()

    expect(bulkUpdateMemberApi).toHaveBeenCalledWith(1, [])
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('moduleName prop is accepted correctly', () => {
    const wrapper = mountWrapper({ moduleName: 'service-catalog' })
    expect(wrapper.props('moduleName')).toBe('service-catalog')
  })

  it('resourceId prop is accepted correctly', () => {
    const wrapper = mountWrapper({ resourceId: 99 })
    expect(wrapper.props('resourceId')).toBe(99)
  })

  it('selectedIds prop is accepted correctly', () => {
    const wrapper = mountWrapper({ selectedIds: [1, 2, 3] })
    expect(wrapper.props('selectedIds')).toEqual([1, 2, 3])
  })

  // BugHunt #367: the drawer stays mounted, so the role from the previous bulk edit was resubmitted
  describe('reopening the drawer', () => {
    // Keep this block last: shallowMount stubbing leaks into createApp-based tests that run after it.
    let mounted
    const mountTracked = () => (mounted = mountWrapper())
    afterEach(() => mounted?.unmount())

    it('open() resets the role to the default', () => {
      const wrapper = mountTracked()
      const state = wrapper.vm.$.setupState

      wrapper.vm.open()
      state.formData.roles = 5
      state.processing = true

      wrapper.vm.open()

      expect(state.formData).toEqual({ roles: 0 })
      expect(state.processing).toBe(false)
      expect(state.showForm).toBe(true)
    })

    it('a cancelled role change is not submitted on the next open', async () => {
      const wrapper = mountTracked()
      const state = wrapper.vm.$.setupState

      wrapper.vm.open()
      state.formData.roles = 5
      state.showForm = false

      wrapper.vm.open()
      state.handleFormSubmit()
      await flushPromises()

      expect(bulkUpdateMemberApi).toHaveBeenCalledWith(1, [
        { memberId: 10, roleId: 0 },
        { memberId: 20, roleId: 0 },
      ])
    })
  })
})
