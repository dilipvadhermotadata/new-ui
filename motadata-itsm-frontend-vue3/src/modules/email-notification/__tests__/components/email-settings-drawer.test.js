/**
 * Test type: Component
 * Covers: email-settings-drawer.vue — trigger opens drawer (delayed),
 * fetches settings, save flow calls API + closes, cancel closes.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

const getEmailSettingsApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ id: 1, header: 'H', footer: 'F' })
)
const updateEmailSettingsApiMock = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ id: 1, header: 'updated', footer: 'updated' })
)

vi.mock('../../email-notification-api', () => ({
  getEmailSettingsApi: getEmailSettingsApiMock,
  updategetEmailSettingsApiApi: updateEmailSettingsApiMock,
}))

import EmailSettingsDrawer from '../../components/email-settings-drawer.vue'

const drawerFormStub = {
  name: 'FlotoDrawerForm',
  props: ['open'],
  emits: ['submit', 'cancel'],
  template: `
    <div class="stub-drawer-form" :data-open="open">
      <slot name="header" />
      <slot />
      <slot name="actions" :submit="() => $emit('submit')" :hide="() => $emit('cancel')" :processing="false" />
    </div>
  `,
}

const mountDrawer = () =>
  mount(EmailSettingsDrawer, {
    global: { stubs: { FlotoDrawerForm: drawerFormStub } },
  })

describe('EmailSettingsDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    getEmailSettingsApiMock.mockReset().mockResolvedValue({ id: 1, header: 'H', footer: 'F' })
    updateEmailSettingsApiMock.mockReset().mockResolvedValue({ id: 1, header: 'u', footer: 'u' })
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders the trigger anchor + closed drawer initially', () => {
    const wrapper = mountDrawer()
    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('false')
  })

  it('opens the drawer 400ms after the trigger is clicked', async () => {
    const wrapper = mountDrawer()
    const trigger = wrapper.find('a')
    await trigger.trigger('click')

    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('false')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('true')
  })

  it('fetches existing email settings on trigger', async () => {
    const wrapper = mountDrawer()
    await wrapper.find('a').trigger('click')
    expect(getEmailSettingsApiMock).toHaveBeenCalledTimes(1)
  })

  it('submits with sanitized header/footer (empty strings when missing)', async () => {
    getEmailSettingsApiMock.mockResolvedValueOnce({ id: 1 })
    const wrapper = mountDrawer()
    await wrapper.find('a').trigger('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()
    await new Promise((r) => process.nextTick(r))

    const drawerForm = wrapper.findComponent({ name: 'FlotoDrawerForm' })
    drawerForm.vm.$emit('submit')
    await wrapper.vm.$nextTick()

    expect(updateEmailSettingsApiMock).toHaveBeenCalledWith(
      expect.objectContaining({ header: '', footer: '' })
    )
  })

  it('closes the drawer immediately on submit (does not wait for API)', async () => {
    const wrapper = mountDrawer()
    await wrapper.find('a').trigger('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()

    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('true')
    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('false')
  })

  it('closes the drawer on cancel', async () => {
    const wrapper = mountDrawer()
    await wrapper.find('a').trigger('click')
    await vi.advanceTimersByTimeAsync(400)
    await wrapper.vm.$nextTick()

    wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.stub-drawer-form').attributes('data-open')).toBe('false')
  })

  it('renders an MTooltip wrapping the trigger', () => {
    const wrapper = mountDrawer()
    expect(wrapper.findComponent({ name: 'MTooltip' }).exists()).toBe(true)
  })
  describe('v-model bindings', () => {
    const openDrawer = async () => {
      const wrapper = mountDrawer()
      await wrapper.find('a').trigger('click')
      await vi.advanceTimersByTimeAsync(400)
      await wrapper.vm.$nextTick()
      await new Promise((r) => process.nextTick(r))
      return wrapper
    }

    const findEditorById = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoRichEditor' }).find((c) => c.attributes('id') === id)

    it('header FlotoRichEditor: update:modelValue writes formData.header and reaches the save payload', async () => {
      const wrapper = await openDrawer()
      await findEditorById(wrapper, 'header-description-input').vm.$emit(
        'update:modelValue',
        '<p>New header</p>'
      )
      expect(wrapper.vm.formData.header).toBe('<p>New header</p>')
      wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
      await wrapper.vm.$nextTick()
      expect(updateEmailSettingsApiMock).toHaveBeenCalledWith(
        expect.objectContaining({ header: '<p>New header</p>' })
      )
    })

    it('footer FlotoRichEditor: update:modelValue writes formData.footer and reaches the save payload', async () => {
      const wrapper = await openDrawer()
      await findEditorById(wrapper, 'footer-description-input').vm.$emit(
        'update:modelValue',
        '<p>New footer</p>'
      )
      expect(wrapper.vm.formData.footer).toBe('<p>New footer</p>')
      wrapper.findComponent({ name: 'FlotoDrawerForm' }).vm.$emit('submit')
      await wrapper.vm.$nextTick()
      expect(updateEmailSettingsApiMock).toHaveBeenCalledWith(
        expect.objectContaining({ footer: '<p>New footer</p>' })
      )
    })
  })
})
