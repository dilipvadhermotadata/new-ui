import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (key) => key, tc: (key) => key }),
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ theme: ref('light') }),
}))

vi.mock('@/utils/color', () => ({
  colors: {
    success: '#0a0',
    error: '#a00',
    warning: '#aa0',
    primary: '#00a',
    'neutral-light': '#999',
  },
  getTagStyleFromColor: () => ({}),
}))

vi.mock('@/filters/datetime', () => ({
  default: vi.fn((ts) => `formatted:${ts}`),
}))

vi.mock('@/modules/digital-signature/digital-signature-api', () => ({
  downloadSignerApi: vi.fn().mockResolvedValue({}),
}))

import SignatureHeader from '../signature-header.vue'
import { downloadSignerApi } from '@/modules/digital-signature/digital-signature-api'

const baseRequest = {
  id: 42,
  subject: 'Quarterly NDA',
  createdById: 7,
  createdTime: 1700000000000,
  digitalSignatureStatus: 'pending',
}

// MTooltip's global stub only renders the default slot. Our buttons live in
// the `#trigger` slot, so override locally to render that.
const MTooltipWithTrigger = {
  name: 'MTooltip',
  template: '<div class="stub-MTooltip"><slot name="trigger" /><slot /></div>',
}

// MButton global stub doesn't declare `disabled`, so props('disabled') is undefined.
// Override locally to expose the prop.
const MButtonStub = {
  name: 'MButton',
  props: ['disabled', 'shape', 'variant', 'shadow'],
  emits: ['click'],
  template: '<button class="stub-MButton" :disabled="disabled" @click="$emit(\'click\', $event)"><slot /></button>',
}

const mountHeader = (overrides = {}) =>
  mount(SignatureHeader, {
    props: { signatureRequest: { ...baseRequest, ...overrides } },
    global: { stubs: { MTooltip: MTooltipWithTrigger, MButton: MButtonStub } },
  })

describe('SignatureHeader', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = mountHeader()
      expect(wrapper.exists()).toBe(true)
    })

    it('shows the request subject', () => {
      const wrapper = mountHeader({ subject: 'Visible Subject' })
      expect(wrapper.text()).toContain('Visible Subject')
    })

    it('renders the formatted createdTime via datetime filter', () => {
      const wrapper = mountHeader({ createdTime: 1700000000000 })
      expect(wrapper.text()).toContain('formatted:1700000000000')
    })

    it('passes createdById to FlotoUserDrawer', () => {
      const wrapper = mountHeader({ createdById: 99 })
      const userDrawer = wrapper.findComponent({ name: 'FlotoUserDrawer' })
      expect(userDrawer.exists()).toBe(true)
      expect(userDrawer.attributes('user-id')).toBe('99')
    })

    it('renders SignatureStatusIcon with the request status', () => {
      const wrapper = mountHeader({ digitalSignatureStatus: 'signed' })
      const icon = wrapper.findComponent({ name: 'SignatureStatusIcon' })
      expect(icon.exists()).toBe(true)
      expect(icon.props('status')).toBe('signed')
    })
  })

  describe('download button', () => {
    const findDownloadBtn = (wrapper) =>
      wrapper.findAllComponents({ name: 'MButton' }).find((b) => b.props('shape') === 'circle') ||
      wrapper.findComponent({ name: 'MButton' })

    it('is enabled when signatureRequest has an id and not downloading', () => {
      const wrapper = mountHeader()
      const btn = findDownloadBtn(wrapper)
      expect(btn.props('disabled')).toBe(false)
    })

    it('is disabled when signatureRequest has no id', () => {
      const wrapper = mountHeader({ id: null })
      const btn = findDownloadBtn(wrapper)
      expect(btn.props('disabled')).toBe(true)
    })

    it('clicking calls downloadSignerApi with the request id', async () => {
      const wrapper = mountHeader({ id: 42 })
      const btn = findDownloadBtn(wrapper)
      await btn.trigger('click')
      await flushPromises()
      expect(downloadSignerApi).toHaveBeenCalledWith(42)
      expect(downloadSignerApi).toHaveBeenCalledTimes(1)
    })

    it('does not call API when id is missing', async () => {
      const wrapper = mountHeader({ id: null })
      const btn = findDownloadBtn(wrapper)
      await btn.trigger('click')
      await flushPromises()
      expect(downloadSignerApi).not.toHaveBeenCalled()
    })

    it('clears downloading flag after API resolves (button re-enabled)', async () => {
      const wrapper = mountHeader({ id: 42 })
      const btn = findDownloadBtn(wrapper)
      await btn.trigger('click')
      await flushPromises()
      expect(btn.props('disabled')).toBe(false)
    })
  })

  describe('props', () => {
    it('declares signatureRequest as required Object', () => {
      const def = SignatureHeader.props.signatureRequest
      expect(def.required).toBe(true)
      expect(def.type).toBe(Object)
    })
  })
})
