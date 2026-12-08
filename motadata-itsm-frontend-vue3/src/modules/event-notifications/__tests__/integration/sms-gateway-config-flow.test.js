/**
 * Integration: SMS Gateway Configuration Flow
 * Covers: SmsGatewayConfigTab full config management cycle —
 * initial load (getSmsConfigApi) → form data population → submit (updateSmsConfigApi)
 * → processing state transitions. Tests enabled config and disabled (fast-path) config.
 * Complements the component test by verifying the API call sequence.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

// ── 1. Mock composables ──
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

// ── 2. Mock API layer ──
const mockGetSmsConfigApi = vi.fn()
const mockUpdateSmsConfigApi = vi.fn()

vi.mock('../../event-notifications-api', () => ({
  getSmsConfigApi: (...args) => mockGetSmsConfigApi(...args),
  updateSmsConfigApi: (...args) => mockUpdateSmsConfigApi(...args),
}))

vi.mock('../../components/sms-config-form.vue', () => ({
  default: {
    name: 'SmsConfigForm',
    props: ['modelValue', 'moduleName'],
    emits: ['update:modelValue'],
    template: '<div class="stub-config-form" :data-api-url="modelValue && modelValue.apiUrl" />',
  },
}))

// ── 3. Import after mocks ──
import SmsGatewayConfigTab from '../../components/sms-gatway-config-tab.vue'

const formStub = {
  name: 'FlotoForm',
  emits: ['submit'],
  template:
    '<form class="stub-form" @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
}

const contentLoaderStub = {
  name: 'FlotoContentLoader',
  props: ['loading'],
  template: '<div class="stub-loader" :data-loading="loading"><slot /></div>',
}

const defaultConfig = {
  enable: true,
  apiUrl: 'https://sms.example.com',
  httpMethod: 'post',
  secureApi: false,
  userName: 'user',
  password: 'pass',
  requestBody: 'body',
  contentType: 'application/json',
  unicodeMessageSupported: false,
  httpHeaders: [],
  httpParameters: [],
  contentTypeData: [{ text: 'application/json', key: 'application/json' }],
  supportedData: {},
}

describe('Integration: SMS Gateway Configuration Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSmsConfigApi.mockResolvedValue({ ...defaultConfig })
    mockUpdateSmsConfigApi.mockResolvedValue({ ...defaultConfig })
  })

  const mountTab = async (props = {}) => {
    const wrapper = mount(SmsGatewayConfigTab, {
      props: { moduleName: 'request', ...props },
      global: {
        stubs: { FlotoForm: formStub, FlotoContentLoader: contentLoaderStub },
      },
    })
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    return wrapper
  }

  // ── Step 1: Component mounts and immediately fetches config ──
  describe('Step 1 — initial config load', () => {
    it('calls getSmsConfigApi immediately on mount', async () => {
      await mountTab()
      expect(mockGetSmsConfigApi).toHaveBeenCalledTimes(1)
    })

    it('clears loading state after config loads', async () => {
      const wrapper = await mountTab()
      expect(wrapper.find('.stub-loader').attributes('data-loading')).toBe('false')
    })

    it('populates SmsConfigForm with the fetched config', async () => {
      const wrapper = await mountTab()
      const formComp = wrapper.findComponent({ name: 'SmsConfigForm' })
      expect(formComp.props('modelValue')).toMatchObject({
        enable: true,
        apiUrl: 'https://sms.example.com',
      })
    })

    it('passes moduleName prop to SmsConfigForm', async () => {
      const wrapper = await mountTab()
      expect(wrapper.findComponent({ name: 'SmsConfigForm' }).props('moduleName')).toBe('request')
    })
  })

  // ── Step 2: Form submission — full config path ──
  describe('Step 2 — config update (enabled config)', () => {
    it('calls updateSmsConfigApi with the current formData on submit', async () => {
      const wrapper = await mountTab()
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      expect(mockUpdateSmsConfigApi).toHaveBeenCalledWith(
        expect.objectContaining({ enable: true, apiUrl: 'https://sms.example.com' })
      )
    })

    it('updates formData with the response from updateSmsConfigApi', async () => {
      const updatedConfig = { ...defaultConfig, apiUrl: 'https://updated.example.com' }
      mockUpdateSmsConfigApi.mockResolvedValue(updatedConfig)
      const wrapper = await mountTab()

      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()

      expect(wrapper.findComponent({ name: 'SmsConfigForm' }).props('modelValue')).toMatchObject({
        apiUrl: 'https://updated.example.com',
      })
    })

    it('renders the Update button inside the submit slot', async () => {
      const wrapper = await mountTab()
      const updateBtn = wrapper
        .findAllComponents({ name: 'MButton' })
        .find((b) => b.attributes('id') === 'update-btn')
      expect(updateBtn).toBeDefined()
    })
  })

  // ── Step 3: Disabled gateway config (fast-path) ──
  describe('Step 3 — disabled gateway config', () => {
    it('loads disabled config and preserves enable=false in formData', async () => {
      mockGetSmsConfigApi.mockResolvedValue({ ...defaultConfig, enable: false })
      const wrapper = await mountTab()
      expect(wrapper.findComponent({ name: 'SmsConfigForm' }).props('modelValue')).toMatchObject({
        enable: false,
      })
    })

    it('submitting disabled config passes enable=false to updateSmsConfigApi', async () => {
      mockGetSmsConfigApi.mockResolvedValue({ ...defaultConfig, enable: false })
      const wrapper = await mountTab()
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      expect(mockUpdateSmsConfigApi).toHaveBeenCalledWith(
        expect.objectContaining({ enable: false })
      )
    })
  })

  // ── Full journey ──
  describe('Full journey: load config → inspect → update → verify', () => {
    it('completes the full config management cycle', async () => {
      const wrapper = await mountTab()

      // 1. Config fetched and loaded
      expect(mockGetSmsConfigApi).toHaveBeenCalledTimes(1)
      expect(wrapper.find('.stub-loader').attributes('data-loading')).toBe('false')

      // 2. FormData reflects the loaded config
      expect(wrapper.findComponent({ name: 'SmsConfigForm' }).props('modelValue')).toMatchObject({
        enable: true,
      })

      // 3. Submit triggers update API
      wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await new Promise((r) => setTimeout(r, 0))
      await wrapper.vm.$nextTick()

      expect(mockUpdateSmsConfigApi).toHaveBeenCalledTimes(1)
      expect(mockUpdateSmsConfigApi).toHaveBeenCalledWith(
        expect.objectContaining({ enable: true, apiUrl: 'https://sms.example.com' })
      )

      // 4. FormData updated with response
      expect(wrapper.findComponent({ name: 'SmsConfigForm' }).props('modelValue')).toMatchObject({
        apiUrl: 'https://sms.example.com',
      })
    })
  })
})
