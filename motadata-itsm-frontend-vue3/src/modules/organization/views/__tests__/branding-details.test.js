import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount as fullMount } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: vi.fn(() => '/admin') }),
}))
vi.mock('lodash/cloneDeep', () => ({ default: (v) => JSON.parse(JSON.stringify(v)) }))
vi.mock('@data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn((name) => `/api/image/${name}`),
}))
const brandingMocks = vi.hoisted(() => ({ updateBranding: vi.fn() }))

vi.mock('@/state/branding/helpers', () => ({
  useBrandingComputed: () => ({
    branding: {
      value: {
        name: 'Test Corp',
        helpViewEnable: false,
      },
    },
  }),
  useBrandingMethods: () => ({
    updateBranding: brandingMocks.updateBranding,
    fetchBranding: vi.fn(),
  }),
}))

import BrandingDetails from '../branding-details.vue'

function mount(props = {}) {
  return shallowMount(BrandingDetails, { props })
}

describe('BrandingDetails component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('defaults withSubmit to true', () => {
    expect(mount().vm.withSubmit).toBe(true)
  })

  it('helpViewTypeOptions has url and attachment', () => {
    const wrapper = mount()
    const values = wrapper.vm.helpViewTypeOptions.map((o) => o.value)
    expect(values).toContain('url')
    expect(values).toContain('attachment')
  })

  it('handleChangeImage sets Src prop when imageData has length', () => {
    const wrapper = mount()
    Object.assign(wrapper.vm.formData, { logo: [], logoSrc: '' })
    wrapper.vm.handleChangeImage([{ refFileName: 'test.png' }], 'logo')
    expect(wrapper.vm.formData.logoSrc).toBe('/api/image/test.png')
  })

  it('handleChangeImage clears Src when imageData is empty', () => {
    const wrapper = mount()
    Object.assign(wrapper.vm.formData, { logo: [], logoSrc: '/api/image/old.png' })
    wrapper.vm.handleChangeImage([], 'logo')
    expect(wrapper.vm.formData.logoSrc).toBeUndefined()
  })

  it('brandingDownloadUrl builds the branding download path', () => {
    const wrapper = mount()
    expect(wrapper.vm.brandingDownloadUrl({ refFileName: 'logo.png' })).toBe(
      'download/branding/file/logo.png'
    )
  })

  it('handleHelpViewEnableChange sets helpViewEnable and resets fields', () => {
    const wrapper = mount()
    Object.assign(wrapper.vm.formData, { helpViewEnable: false })
    wrapper.vm.handleHelpViewEnableChange(true)
    expect(wrapper.vm.formData.helpViewEnable).toBe(true)
    expect(wrapper.vm.formData.helpViewType).toBe('url')
    expect(wrapper.vm.formData.helpViewIconForRequester).toEqual([])
  })

  it('handleHelpViewTypeChange clears helpViewAttachment and helpViewUrlLink', () => {
    const wrapper = mount()
    Object.assign(wrapper.vm.formData, {
      helpViewAttachment: [{}],
      helpViewUrlLink: 'https://x.com',
    })
    wrapper.vm.handleHelpViewTypeChange()
    expect(wrapper.vm.formData.helpViewAttachment).toEqual([])
    expect(wrapper.vm.formData.helpViewUrlLink).toBe('')
  })

  it('handleHelpViewEnableForTechnicianChange sets helpViewEnableForTechnician', () => {
    const wrapper = mount()
    wrapper.vm.handleHelpViewEnableForTechnicianChange(true)
    expect(wrapper.vm.formData.helpViewEnableForTechnician).toBe(true)
    expect(wrapper.vm.formData.helpViewTypeForTechnician).toBe('url')
  })

  it('handleHelpViewTypeForTechnicianChange clears technician attachment', () => {
    const wrapper = mount()
    Object.assign(wrapper.vm.formData, {
      helpViewAttachmentForTechnician: [{}],
      helpViewUrlLinkForTechnician: 'https://x.com',
    })
    wrapper.vm.handleHelpViewTypeForTechnicianChange()
    expect(wrapper.vm.formData.helpViewAttachmentForTechnician).toEqual([])
    expect(wrapper.vm.formData.helpViewUrlLinkForTechnician).toBe('')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// Bug 43066 — [MSP] Company logo not updating + Support Portal banner not
// previewing. Both stem from handleChangeImage writing ONLY the *Src and never
// the file array: on the MSP drawer path (withSubmit=false) the computed setter
// emits a fresh object that snapshots the OLD file, so the upload is lost.
// These assert the OUTCOME (what gets emitted/submitted), not the internals —
// they fail on the pre-fix handler.
// ─────────────────────────────────────────────────────────────────────────────
describe('BrandingDetails — image upload regressions (Bug 43066)', () => {
  const OLD_FILE = { refFileName: 'logo.png', realName: 'logo.png' }
  const NEW_FILE = { refFileName: '007dd02b-guid', realName: 'new-logo.png' }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  // MSP drawer path: withSubmit=false -> component emits its model to the parent.
  const mountMsp = (modelValue) =>
    shallowMount(BrandingDetails, {
      props: { withSubmit: false, isSupportPortalConfigDrawer: true, modelValue },
    })

  const lastEmitted = (wrapper) => {
    const emits = wrapper.emitted('update:modelValue')
    expect(emits).toBeTruthy()
    return emits[emits.length - 1][0]
  }

  describe('Scenario 1 — newly uploaded logo must be the one that gets saved', () => {
    it('emits the new logo file (not the old one) on the MSP drawer path', () => {
      const wrapper = mountMsp({ id: 5, logo: [OLD_FILE], logoSrc: '/api/image/logo.png' })

      wrapper.vm.handleChangeImage([NEW_FILE], 'logo')

      const payload = lastEmitted(wrapper)
      // This is what transformBrandingForServer sends as logo -> must be the NEW file.
      expect(payload.logo).toEqual([NEW_FILE])
      expect(payload.logo[0].refFileName).toBe('007dd02b-guid')
      expect(payload.logoSrc).toBe('/api/image/007dd02b-guid')
    })

    it('records the new logo file on the global branding path too', () => {
      const wrapper = mount()
      Object.assign(wrapper.vm.formData, { logo: [OLD_FILE], logoSrc: '/api/image/logo.png' })

      wrapper.vm.handleChangeImage([NEW_FILE], 'logo')

      expect(wrapper.vm.formData.logo).toEqual([NEW_FILE])
      expect(wrapper.vm.formData.logoSrc).toBe('/api/image/007dd02b-guid')
    })

    it('updates the dark theme logo without touching the brand logo', () => {
      const wrapper = mountMsp({ id: 5, logo: [OLD_FILE], darkThemeLogo: [OLD_FILE] })

      wrapper.vm.handleChangeImage([NEW_FILE], 'darkThemeLogo')

      const payload = lastEmitted(wrapper)
      expect(payload.darkThemeLogo).toEqual([NEW_FILE])
      expect(payload.logo).toEqual([OLD_FILE])
    })

    it('clears the logo file and its preview when the image is removed', () => {
      const wrapper = mountMsp({ id: 5, logo: [OLD_FILE], logoSrc: '/api/image/logo.png' })

      wrapper.vm.handleChangeImage([], 'logo')

      const payload = lastEmitted(wrapper)
      expect(payload.logo).toEqual([])
      expect(payload.logoSrc).toBeUndefined()
    })
  })

  describe('Scenario 2 — Support Portal banner image must preview after upload', () => {
    // The banner preview column is rendered behind v-if="data.supportPortalBackground"
    // (the FILE array, not the Src). If the file never lands in the model, the whole
    // preview column stays unrendered -> "banner is not previewing".
    it('sets the banner file so the preview column can render, plus its preview src', () => {
      const wrapper = mountMsp({ id: 5 }) // no banner yet -> preview hidden

      wrapper.vm.handleChangeImage([NEW_FILE], 'supportPortalBackground')

      const payload = lastEmitted(wrapper)
      // v-if gate: must be truthy AND non-empty for the preview column to appear.
      expect(payload.supportPortalBackground).toEqual([NEW_FILE])
      expect(payload.supportPortalBackground.length).toBeGreaterThan(0)
      // the <img :src> bound value
      expect(payload.supportPortalBackgroundSrc).toBe('/api/image/007dd02b-guid')
    })

    it('previews a newly uploaded banner that replaces an existing one', () => {
      const wrapper = mountMsp({
        id: 5,
        supportPortalBackground: [OLD_FILE],
        supportPortalBackgroundSrc: '/api/image/logo.png',
      })

      wrapper.vm.handleChangeImage([NEW_FILE], 'supportPortalBackground')

      const payload = lastEmitted(wrapper)
      expect(payload.supportPortalBackground).toEqual([NEW_FILE])
      expect(payload.supportPortalBackgroundSrc).toBe('/api/image/007dd02b-guid')
    })

    it('hides the banner preview again when the banner is removed', () => {
      const wrapper = mountMsp({
        id: 5,
        supportPortalBackground: [OLD_FILE],
        supportPortalBackgroundSrc: '/api/image/logo.png',
      })

      wrapper.vm.handleChangeImage([], 'supportPortalBackground')

      const payload = lastEmitted(wrapper)
      expect(payload.supportPortalBackground).toEqual([])
      expect(payload.supportPortalBackgroundSrc).toBeUndefined()
    })

    it('sets the favicon file and preview src on upload', () => {
      const wrapper = mountMsp({ id: 5, favicon: [OLD_FILE] })

      wrapper.vm.handleChangeImage([NEW_FILE], 'favicon')

      const payload = lastEmitted(wrapper)
      expect(payload.favicon).toEqual([NEW_FILE])
      expect(payload.faviconSrc).toBe('/api/image/007dd02b-guid')
    })
  })
})

// Full-render tests: local stubs render every slot so the template bindings run.
describe('BrandingDetails — rendered template', () => {
  const FlotoForm = {
    name: 'FlotoForm',
    props: ['loading'],
    emits: ['submit'],
    render() {
      return h('form', [this.$slots.default?.(), this.$slots.submit?.()])
    },
  }
  const FlotoFormItem = {
    name: 'FlotoFormItem',
    props: ['id', 'modelValue'],
    emits: ['update:modelValue'],
    render() {
      return h('div', { 'data-id': this.id }, [this.$slots.label?.(), this.$slots.default?.()])
    },
  }
  const MTooltip = {
    name: 'MTooltip',
    render() {
      return h('span', [this.$slots.trigger?.(), this.$slots.default?.()])
    },
  }
  const passthrough = (name, emits) => ({
    name,
    emits,
    render() {
      return h('div', { 'data-stub': name }, this.$slots.default?.())
    },
  })
  const stubs = {
    FlotoForm,
    FlotoFormItem,
    MTooltip,
    MRadioGroup: passthrough('MRadioGroup', ['update:value', 'update:modelValue', 'change']),
    MSwitch: passthrough('MSwitch', ['change']),
    FlotoAttachment: passthrough('FlotoAttachment', ['change', 'update:modelValue']),
    FlotoDropdownPicker: passthrough('FlotoDropdownPicker', ['update:modelValue']),
    FlotoRichEditor: passthrough('FlotoRichEditor', ['update:modelValue']),
    FlotoLink: passthrough('FlotoLink'),
    MRow: passthrough('MRow'),
    MCol: passthrough('MCol'),
    MDivider: passthrough('MDivider'),
    MButton: passthrough('MButton'),
    MIcon: passthrough('MIcon'),
  }
  const render = (props = {}) =>
    fullMount(BrandingDetails, { props, global: { stubs, renderStubDefaultSlot: true } })
  const items = (w, id) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).filter((c) => c.props('id') === id)
  const attach = (w, id) => items(w, id)[0].findComponent({ name: 'FlotoAttachment' })

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    brandingMocks.updateBranding.mockResolvedValue({})
  })

  it('renders technician-only fields and the submit footer when withSubmit', () => {
    const w = render()
    expect(items(w, 'technician-portal-title-input')).toHaveLength(1)
    expect(items(w, 'login-screen-preference-picker')).toHaveLength(1)
    expect(items(w, 'product-setup-guide-background')).toHaveLength(1)
    expect(w.text()).toContain('submit')
    expect(w.text()).toContain('cancel')
  })

  it('hides technician-only fields and submit footer when withSubmit is false', () => {
    const w = render({ withSubmit: false, modelValue: { name: 'x' } })
    expect(items(w, 'technician-portal-title-input')).toHaveLength(0)
    expect(items(w, 'login-screen-preference-picker')).toHaveLength(0)
    expect(items(w, 'product-setup-guide-background')).toHaveLength(0)
    expect(w.text()).not.toContain('cancel')
  })

  it('writes v-model updates from form items into the data', async () => {
    const w = render()
    await items(w, 'helpdesk-name-input')[0].vm.$emit('update:modelValue', 'Acme')
    await items(w, 'technician-portal-title-input')[0].vm.$emit('update:modelValue', 'Tech')
    await items(w, 'support-portal-title-input')[0].vm.$emit('update:modelValue', 'Support')
    await items(w, 'support-email-input')[0].vm.$emit('update:modelValue', 'a@b.com')
    await items(w, 'contact-number-input')[0].vm.$emit('update:modelValue', '123')
    await items(w, 'linkback-url-input')[0].vm.$emit('update:modelValue', 'https://l.com')
    await w.findComponent({ name: 'FlotoRichEditor' }).vm.$emit('update:modelValue', 'hello')
    await w.vm.$nextTick()
    expect(w.vm.formData).toMatchObject({
      name: 'Acme',
      technicianPortalTitle: 'Tech',
      customerPortalTitle: 'Support',
      email: 'a@b.com',
      contactNumber: '123',
      linkbackUrl: 'https://l.com',
      greetingMessage: 'hello',
    })
  })

  it('updates login preference, radio groups and attachments through their events', async () => {
    const w = render()
    items(w, 'login-screen-preference-picker')[0]
      .findComponent({ name: 'FlotoDropdownPicker' })
      .vm.$emit('update:modelValue', 'separate_login_screen')
    const radio = (id) => items(w, id)[0].findComponent({ name: 'MRadioGroup' })
    radio('guest-user-landing-page').vm.$emit('update:modelValue', 'login_page')
    radio('technician-portal-logo-alignment').vm.$emit('update:modelValue', 'left')
    radio('support-portal-logo-alignment').vm.$emit('update:modelValue', 'right')
    const file = [{ refFileName: 'a.png' }]
    for (const [id, key] of [
      ['brand-logo', 'logo'],
      ['dark-theme-logo', 'darkThemeLogo'],
      ['favicon', 'favicon'],
      ['support-portal-background', 'supportPortalBackground'],
      ['product-setup-guide-background', 'productSetupGuideBackground'],
    ]) {
      attach(w, id).vm.$emit('update:modelValue', file)
      attach(w, id).vm.$emit('change', file)
      await w.vm.$nextTick()
      expect(w.vm.formData[key]).toEqual(file)
      expect(w.vm.formData[`${key}Src`]).toBe('/api/image/a.png')
    }
    expect(w.vm.formData.loginScreenPreference).toBe('separate_login_screen')
    expect(w.vm.formData.guestUserLandingPage).toBe('login_page')
    expect(w.vm.formData.technicianPortalLogoAlignment).toBe('left')
    expect(w.vm.formData.supportPortalLogoAlignment).toBe('right')
  })

  it('shows banner previews only once the file is present', async () => {
    const w = render()
    expect(w.findAll('img[src="/api/image/a.png"]')).toHaveLength(0)
    attach(w, 'support-portal-background').vm.$emit('change', [{ refFileName: 'a.png' }])
    attach(w, 'product-setup-guide-background').vm.$emit('change', [{ refFileName: 'a.png' }])
    await w.vm.$nextTick()
    expect(w.findAll('img[src="/api/image/a.png"]')).toHaveLength(2)
  })

  it('toggling help view via the requester switch reveals url input then attachment input', async () => {
    const w = render()
    expect(items(w, 'helpViewIconForRequester')).toHaveLength(0)
    items(w, 'helpViewEnable')[0].findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    await w.vm.$nextTick()
    expect(items(w, 'helpViewIconForRequester')).toHaveLength(1)
    expect(items(w, 'helpViewUrlLink-input')).toHaveLength(1)

    items(w, 'helpViewUrlLink-input')[0].vm.$emit('update:modelValue', 'https://h.com')
    attach(w, 'helpViewIconForRequester').vm.$emit('change', [{ refFileName: 'i.png' }])
    attach(w, 'helpViewIconForRequester').vm.$emit('update:modelValue', [{ refFileName: 'i.png' }])
    await w.vm.$nextTick()
    expect(w.vm.formData.helpViewUrlLink).toBe('https://h.com')
    expect(w.vm.formData.helpViewIconForRequesterSrc).toBe('/api/image/i.png')

    const typeRadio = items(w, 'helpViewType')[0].findComponent({ name: 'MRadioGroup' })
    typeRadio.vm.$emit('update:modelValue', 'attachment')
    typeRadio.vm.$emit('change')
    await w.vm.$nextTick()
    expect(items(w, 'helpViewUrlLink-input')).toHaveLength(0)
    expect(items(w, 'helpViewAttachment-input')).toHaveLength(1)
    expect(w.vm.formData.helpViewUrlLink).toBe('')

    items(w, 'helpViewAttachment-input')[0].vm.$emit('update:modelValue', [
      { refFileName: 'd.pdf' },
    ])
    items(w, 'helpViewAttachment-input')[0]
      .findComponent({ name: 'FlotoAttachment' })
      .vm.$emit('update:modelValue', [{ refFileName: 'd.pdf' }])
    await w.vm.$nextTick()
    expect(w.vm.formData.helpViewAttachment).toEqual([{ refFileName: 'd.pdf' }])
  })

  it('technician help view section mirrors the requester flow', async () => {
    const w = render()
    expect(items(w, 'helpViewIconForTechnician')).toHaveLength(0)
    items(w, 'helpViewEnableForTechnician')[0]
      .findComponent({ name: 'MSwitch' })
      .vm.$emit('change', true)
    await w.vm.$nextTick()
    expect(items(w, 'helpViewUrlLinkForTechnician-input')).toHaveLength(1)

    items(w, 'helpViewUrlLinkForTechnician-input')[0].vm.$emit('update:modelValue', 'https://t.com')
    attach(w, 'helpViewIconForTechnician').vm.$emit('change', [{ refFileName: 't.png' }])
    attach(w, 'helpViewIconForTechnician').vm.$emit('update:modelValue', [{ refFileName: 't.png' }])
    await w.vm.$nextTick()
    expect(w.vm.formData.helpViewUrlLinkForTechnician).toBe('https://t.com')
    expect(w.vm.formData.helpViewIconForTechnicianSrc).toBe('/api/image/t.png')

    const radio = items(w, 'helpViewTypeForTechnician')[0].findComponent({ name: 'MRadioGroup' })
    radio.vm.$emit('update:modelValue', 'attachment')
    radio.vm.$emit('change')
    await w.vm.$nextTick()
    expect(items(w, 'helpViewAttachmentForTechnician-input')).toHaveLength(1)
    expect(items(w, 'helpViewUrlLinkForTechnician-input')).toHaveLength(0)

    items(w, 'helpViewAttachmentForTechnician-input')[0].vm.$emit('update:modelValue', [{ a: 1 }])
    items(w, 'helpViewAttachmentForTechnician-input')[0]
      .findComponent({ name: 'FlotoAttachment' })
      .vm.$emit('update:modelValue', [{ a: 1 }])
    await w.vm.$nextTick()
    expect(w.vm.formData.helpViewAttachmentForTechnician).toEqual([{ a: 1 }])
  })

  it('omits technician help section on the support portal config drawer', () => {
    const w = render({
      withSubmit: false,
      isSupportPortalConfigDrawer: true,
      modelValue: { helpViewEnableForTechnician: true },
    })
    expect(items(w, 'helpViewEnableForTechnician')).toHaveLength(0)
  })

  it('emits model updates from the drawer path when a field changes', async () => {
    const w = render({ withSubmit: false, modelValue: { id: 1, name: 'x' } })
    items(w, 'helpViewEnable')[0].findComponent({ name: 'MSwitch' }).vm.$emit('change', true)
    await w.vm.$nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted[emitted.length - 1][0]).toMatchObject({ id: 1, helpViewEnable: true })
  })

  it('submit calls updateBranding with the form data and clears processing on success', async () => {
    let resolve
    brandingMocks.updateBranding.mockReturnValue(new Promise((r) => (resolve = r)))
    const w = render()
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await w.vm.$nextTick()
    expect(brandingMocks.updateBranding).toHaveBeenCalledWith({
      payload: w.vm.formData,
      msg: 'branding_details',
    })
    expect(w.findComponent({ name: 'FlotoForm' }).props('loading')).toBe(true)
    resolve({})
    await new Promise((r) => setTimeout(r))
    expect(w.findComponent({ name: 'FlotoForm' }).props('loading')).toBe(false)
  })

  it('submit clears processing even when updateBranding rejects', async () => {
    const rejection = Promise.reject(new Error('fail'))
    rejection.catch(() => {})
    brandingMocks.updateBranding.mockReturnValue(rejection)
    const w = render()
    // the component only uses .finally, so the rejection propagates; swallow it here
    const unhandled = vi.fn()
    process.on('unhandledRejection', unhandled)
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await new Promise((r) => setTimeout(r))
    process.off('unhandledRejection', unhandled)
    expect(w.findComponent({ name: 'FlotoForm' }).props('loading')).toBe(false)
  })
})
