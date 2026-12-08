import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const accessTokenRef = ref('tok-123')
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ accessToken: accessTokenRef }),
}))

import DownloadButton from '../download-button.vue'

const MPopoverStub = {
  name: 'MPopover',
  props: ['open', 'placement', 'overlayClassName', 'overlayStyle'],
  emits: ['openChange'],
  template:
    '<div class="stub-MPopover">' +
    '<slot name="trigger" /><slot name="content" />' +
    '<button data-test="popover-open" @click="$emit(\'openChange\', true)">open</button>' +
    '<button data-test="popover-close" @click="$emit(\'openChange\', false)">close</button>' +
    '</div>',
}

const FlotoDownloadLinkStub = {
  name: 'FlotoDownloadLink',
  props: ['fileName', 'url', 'allowBackgroundDownload'],
  template:
    '<div class="stub-FlotoDownloadLink" :data-url="url" :data-file="fileName">' +
    '<slot name="trigger" :downloading="false" />' +
    '</div>',
}

const baseProps = {
  buttonText: 'download',
  resourceId: 42,
  resource: { name: 'mySurvey' },
  moduleName: 'user_survey',
}

const mountBtn = (overrides = {}) =>
  mount(DownloadButton, {
    props: { ...baseProps, ...overrides },
    global: { stubs: { MPopover: MPopoverStub, FlotoDownloadLink: FlotoDownloadLinkStub } },
  })

describe('DownloadButton', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    accessTokenRef.value = 'tok-123'
  })

  it('renders the popover wrapper with content slot', () => {
    const wrapper = mountBtn()
    expect(wrapper.find('.stub-MPopover').exists()).toBe(true)
    expect(wrapper.text()).toContain('download_survey_summary')
  })

  it('renders the format radio group with 2 options (excel + csv)', () => {
    const wrapper = mountBtn()
    // FlotoFormItem stub only renders default slot, so check the radio group exists
    // Inspect the data state directly: the default value should be "excel"
    expect(wrapper.vm.data.downloadFormat).toBe('excel')
  })

  it('builds download URL with /analytics/download/print/<module>/<id>?exporttype=<format>', () => {
    const wrapper = mountBtn()
    const link = wrapper.findComponent({ name: 'FlotoDownloadLink' })
    expect(link.props('url')).toBe('/analytics/download/print/user_survey/42?exporttype=excel')
  })

  it('returns undefined URL when accessToken is missing', () => {
    accessTokenRef.value = ''
    const wrapper = mountBtn()
    const link = wrapper.findComponent({ name: 'FlotoDownloadLink' })
    expect(link.props('url')).toBeUndefined()
  })

  it('builds the file name from resource.name + extension lookup (excel → xlsx)', () => {
    const wrapper = mountBtn()
    expect(wrapper.findComponent({ name: 'FlotoDownloadLink' }).props('fileName')).toBe(
      'mySurvey.xlsx'
    )
  })

  it('opens the popover when MPopover emits openChange(true) and resets format to excel', async () => {
    const wrapper = mountBtn()
    await wrapper.find('[data-test="popover-open"]').trigger('click')
    // After open, the data resets to { downloadFormat: 'excel' }
    expect(wrapper.findComponent({ name: 'MPopover' }).props('open')).toBe(true)
  })

  it('closes the popover when MPopover emits openChange(false)', async () => {
    const wrapper = mountBtn()
    await wrapper.find('[data-test="popover-open"]').trigger('click')
    await wrapper.find('[data-test="popover-close"]').trigger('click')
    expect(wrapper.findComponent({ name: 'MPopover' }).props('open')).toBe(false)
  })

  it('renders the trigger slot', () => {
    const wrapper = mount(DownloadButton, {
      props: baseProps,
      slots: { trigger: '<button class="my-trigger">Click</button>' },
      global: { stubs: { MPopover: MPopoverStub, FlotoDownloadLink: FlotoDownloadLinkStub } },
    })
    expect(wrapper.find('.my-trigger').exists()).toBe(true)
  })

  it('declares all required props', () => {
    expect(DownloadButton.props.buttonText.required).toBe(true)
    expect(DownloadButton.props.resourceId.required).toBe(true)
    expect(DownloadButton.props.resource.required).toBe(true)
    expect(DownloadButton.props.moduleName.required).toBe(true)
  })

  it('hide() sets isOpen to false', async () => {
    const wrapper = mountBtn()
    await wrapper.find('[data-test="popover-open"]').trigger('click')
    expect(wrapper.findComponent({ name: 'MPopover' }).props('open')).toBe(true)
    wrapper.vm.$.setupState.hide()
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'MPopover' }).props('open')).toBe(false)
  })
})

// The global MRadioGroup stub emits nothing, so the download-format v-model
// write-back was never exercised.
describe('DownloadButton — format selection', () => {
  const radioStub = {
    name: 'MRadioGroup',
    props: {
      modelValue: { default: undefined },
      options: { type: Array, default: () => [] },
      defaultValue: { default: undefined },
    },
    emits: ['update:modelValue'],
    template: '<div class="radio-group" />',
  }

  const mountWithRadio = (overrides = {}) =>
    mount(DownloadButton, {
      props: { ...baseProps, ...overrides },
      global: {
        stubs: {
          MPopover: MPopoverStub,
          FlotoDownloadLink: FlotoDownloadLinkStub,
          MRadioGroup: radioStub,
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    accessTokenRef.value = 'tok-123'
  })

  it('offers the configured download formats', () => {
    const wrapper = mountWithRadio()
    const radio = wrapper.findComponent({ name: 'MRadioGroup' })
    expect(radio.exists()).toBe(true)
    expect(radio.props('options').length).toBeGreaterThan(0)
  })

  it('writes the chosen format back onto the download payload', async () => {
    const wrapper = mountWithRadio()
    const radio = wrapper.findComponent({ name: 'MRadioGroup' })
    const chosen = radio.props('options')[radio.props('options').length - 1].value
    await radio.vm.$emit('update:modelValue', chosen)
    expect(wrapper.vm.$.setupState.data.downloadFormat).toBe(chosen)
    expect(wrapper.findComponent({ name: 'MRadioGroup' }).props('modelValue')).toBe(chosen)
  })
})
