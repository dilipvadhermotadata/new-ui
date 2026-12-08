import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { defineComponent, h, ref, computed, nextTick } from 'vue'
import { slotStub } from '@tests/helpers/slot-stub'
import { emitModel } from '@tests/helpers/emit-model'

const ctl = vi.hoisted(() => ({ query: {}, modules: null, msp: null, file: null }))
const mocks = vi.hoisted(() => ({
  keywords: vi.fn(),
  getModuleRoute: vi.fn(),
  getFile: vi.fn(),
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ query: ctl.query }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: mocks.getModuleRoute }),
}))
vi.mock('@/state/license', async () => {
  const { ref: r } = await import('vue')
  ctl.modules = r([])
  return { useLicenseComputed: () => ({ availableModules: ctl.modules }) }
})
vi.mock('@/state/msp-config', async () => {
  const { ref: r } = await import('vue')
  ctl.msp = r(false)
  return { useMspConfigComputed: () => ({ enableMsp: ctl.msp }) }
})
vi.mock('@/state/keyword/api', () => ({ getServiceCatalogKeywordsApi: mocks.keywords }))
vi.mock('@/data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn((ref) => `/images/${ref}`),
}))
vi.mock('@/components/image-selector.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'ImageSelector',
      setup(_, { expose }) {
        expose({ getFile: () => mocks.getFile() })
        return () => hh('div')
      },
    }),
  }
})
vi.mock('@/components/email-keywords/keyword-selector.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return {
    __esModule: true,
    default: d({
      name: 'KeywordSelector',
      setup:
        (_, { slots }) =>
        () =>
          hh('div', slots.default?.()),
    }),
  }
})

vi.mock('@/components/data-picker/company-picker.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return { __esModule: true, default: d({ name: 'CompanyPicker', setup: () => () => hh('div') }) }
})
vi.mock('@/components/data-picker/currency-picker.vue', async () => {
  const { defineComponent: d, h: hh } = await import('vue')
  return { __esModule: true, default: d({ name: 'CurrencyPicker', setup: () => () => hh('div') }) }
})

import ServiceCatalogForm from '../service-catalog-form.vue'

const FormStub = defineComponent({
  name: 'FlotoForm',
  emits: ['submit'],
  setup(_, { slots, emit, expose }) {
    expose({ submit: () => emit('submit') })
    return () => h('form', slots.default?.())
  },
})

const HeaderStub = defineComponent({
  name: 'FlotoPageHeader',
  props: ['title'],
  setup:
    (p, { slots }) =>
    () =>
      h('div', [h('h1', p.title), h('div', slots['after-title']?.())]),
})

const base = {
  id: 7,
  name: 'VPN',
  status: 'draft',
  accessLevel: 'public',
  amount: 5,
  subject: 'Hello',
  categoryId: 3,
  image: '/old.png',
}

describe('ServiceCatalogForm behaviour', () => {
  const wrappers = []
  const mountForm = (props = {}) => {
    const w = mount(ServiceCatalogForm, {
      attachTo: document.body,
      props: { defaultValue: base, ...props },
      global: {
        stubs: {
          FlotoForm: FormStub,
          FlotoFormItem: slotStub('FlotoFormItem'),
          FlotoPageHeader: HeaderStub,
        },
      },
    })
    wrappers.push(w)
    return w
  }

  beforeEach(() => {
    ctl.query = {}
    ctl.modules.value = []
    ctl.msp.value = false
    mocks.keywords.mockReset().mockResolvedValue({ keywords: { a: 1 } })
    mocks.getModuleRoute.mockReset().mockReturnValue({ name: 'sc' })
    mocks.getFile.mockReset().mockResolvedValue(null)
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    document.body.innerHTML = ''
  })

  it('loads keywords for the service being edited', async () => {
    mountForm()
    await flushPromises()
    expect(mocks.keywords).toHaveBeenCalledWith(7, {
      definedPropertyType: 'service_catalog_create',
    })
  })

  it('loads keywords with id 0 for a new service', async () => {
    mountForm({ defaultValue: { ...base, id: undefined } })
    await flushPromises()
    expect(mocks.keywords).toHaveBeenCalledWith(0, expect.any(Object))
  })

  it('shows create title and button for a new service, name when editing', () => {
    const created = mountForm({ defaultValue: { ...base, id: 0 } })
    expect(created.find('h1').text()).toContain('create_service')
    expect(created.find('.stub-MButton').text()).toBe('create')
    const edit = mountForm()
    expect(edit.find('h1').text()).toBe('VPN')
    expect(edit.find('.stub-MButton').text()).toBe('update')
  })

  describe('back link', () => {
    it('carries category, searchTerm and filterType from the route', () => {
      ctl.query = { searchTerm: 'vpn', filterType: 'draft' }
      mountForm({ category: [{ id: 3 }] })
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('service-catalog', '', {
        query: { category: 3, searchTerm: 'vpn', filterType: 'draft' },
      })
    })

    it('omits search params when absent', () => {
      mountForm({ category: [{ id: 3 }] })
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('service-catalog', '', {
        query: { category: 3 },
      })
    })

    it.each([
      ['no category match', { category: [{ id: 99 }] }, base],
      ['no categoryId', { category: [{ id: 3 }] }, { ...base, categoryId: 0 }],
      ['category undefined', {}, base],
    ])('falls back to the plain list route (%s)', (_, props, dv) => {
      mountForm({ ...props, defaultValue: dv })
      expect(mocks.getModuleRoute).toHaveBeenCalledWith('service-catalog', '', {})
    })
  })

  describe('license and msp gated fields', () => {
    it('hides asset, cmdb and company controls by default', () => {
      const w = mountForm()
      expect(w.findAllComponents({ name: 'MSwitch' })).toHaveLength(1)
      expect(w.findAllComponents({ name: 'CompanyPicker' })).toHaveLength(0)
      expect(w.findAllComponents({ name: 'FlotoRequesterPicker' })).toHaveLength(0)
    })

    it('shows the company picker under MSP', async () => {
      ctl.msp.value = true
      const w = mountForm()
      expect(w.findAllComponents({ name: 'CompanyPicker' })).toHaveLength(1)
    })

    it('asset: toggling "link my asset" resets the dependent flags', async () => {
      ctl.modules.value = ['asset']
      const w = mountForm({
        defaultValue: { ...base, allowToLinkOthersAsset: true, autoLinkRequesterAsset: true },
      })
      expect(w.findAllComponents({ name: 'MSwitch' })).toHaveLength(2)
      await emitModel(w, 'MSwitch', true, { event: 'change' })
      const switches = w.findAllComponents({ name: 'MSwitch' })
      expect(switches).toHaveLength(4)
      await switches[1].vm.$emit('change', true)
      await switches[2].vm.$emit('change', true)
      expect(w.vm.$.setupState.formData).toMatchObject({
        allowRequesterToLinkMyAsset: true,
        allowToLinkOthersAsset: true,
        autoLinkRequesterAsset: true,
      })
      await emitModel(w, 'MSwitch', false, { event: 'change' })
      expect(w.vm.$.setupState.formData).toMatchObject({
        allowRequesterToLinkMyAsset: false,
        allowToLinkOthersAsset: false,
        autoLinkRequesterAsset: false,
      })
    })

    it('cmdb: toggling "link my CI" reveals and resets the dependent flags', async () => {
      ctl.modules.value = ['cmdb']
      const w = mountForm()
      expect(w.findAllComponents({ name: 'MSwitch' })).toHaveLength(2)
      await emitModel(w, 'MSwitch', true, { event: 'change' })
      const switches = w.findAllComponents({ name: 'MSwitch' })
      expect(switches).toHaveLength(4)
      await switches[1].vm.$emit('change', true)
      await switches[2].vm.$emit('change', true)
      expect(w.vm.$.setupState.formData).toMatchObject({
        allowRequesterToLinkMyCi: true,
        allowToLinkOthersCi: true,
        autoLinkRequesterCi: true,
      })
      await emitModel(w, 'MSwitch', false, { event: 'change' })
      expect(w.vm.$.setupState.formData).toMatchObject({
        allowToLinkOthersCi: false,
        autoLinkRequesterCi: false,
      })
    })

    it('records the requester-form visibility switch', async () => {
      const w = mountForm()
      await emitModel(w, 'MSwitch', true, { event: 'change' })
      expect(w.vm.$.setupState.formData.showInCustomerPortalAmount).toBe(true)
    })

    it('restricted access renders the group and requester pickers', () => {
      const w = mountForm({ defaultValue: { ...base, accessLevel: 'restricted' } })
      expect(w.findAllComponents({ name: 'FlotoRequesterGroupPicker' })).toHaveLength(1)
      expect(w.findAllComponents({ name: 'FlotoRequesterPicker' })).toHaveLength(1)
    })
  })

  describe('keyword insertion', () => {
    const addSubjectInput = (value, caret) => {
      const holder = document.createElement('div')
      holder.id = 'subject'
      const input = document.createElement('input')
      input.value = value
      holder.appendChild(input)
      document.body.appendChild(holder)
      input.setSelectionRange(caret, caret)
      return input
    }

    it('inserts the keyword at the caret and restores focus after it', async () => {
      const w = mountForm()
      const input = addSubjectInput('Hello', 2)
      w.vm.$.setupState.insertKeywordForRequestBody({ keyword: '{{x}}' })
      expect(w.vm.$.setupState.formData.subject).toBe('He{{x}}llo')
      await nextTick()
      expect(document.activeElement).toBe(input)
    })

    it('treats an empty input value as an empty string', () => {
      const w = mountForm()
      addSubjectInput('', 0)
      w.vm.$.setupState.insertKeywordForRequestBody({ keyword: 'K' })
      expect(w.vm.$.setupState.formData.subject).toBe('K')
    })

    it('does nothing when the subject input is absent', () => {
      const w = mountForm()
      w.vm.$.setupState.insertKeywordForRequestBody({ keyword: 'K' })
      expect(w.vm.$.setupState.formData.subject).toBe('Hello')
    })

    it('focuses the subject input when the keyword popup hides', () => {
      const w = mountForm()
      const input = addSubjectInput('x', 0)
      w.vm.$.setupState.requestBodyKeywordSelectorHide()
      expect(document.activeElement).toBe(input)
    })

    it('does not throw on hide when the input is absent', () => {
      const w = mountForm()
      expect(() => w.vm.$.setupState.requestBodyKeywordSelectorHide()).not.toThrow()
    })
  })

  describe('SPACE key on the keyword trigger', () => {
    it('prevents default and clicks the anchor', async () => {
      const w = mountForm()
      const anchor = w.find('a.keyword-trigger')
      const click = vi.spyOn(anchor.element, 'click')
      const ev = new KeyboardEvent('keydown', { key: ' ', cancelable: true, bubbles: true })
      anchor.element.dispatchEvent(ev)
      expect(ev.defaultPrevented).toBe(true)
      expect(click).toHaveBeenCalled()
    })

    it('ignores other keys', () => {
      const w = mountForm()
      const anchor = w.find('a.keyword-trigger')
      const click = vi.spyOn(anchor.element, 'click')
      const ev = new KeyboardEvent('keydown', { key: 'a', cancelable: true, bubbles: true })
      anchor.element.dispatchEvent(ev)
      expect(ev.defaultPrevented).toBe(false)
      expect(click).not.toHaveBeenCalled()
    })

    it('ignores non-keyboard events', () => {
      const w = mountForm()
      const click = vi.spyOn(w.find('a.keyword-trigger').element, 'click')
      w.vm.$.setupState.handleKeyDown({ key: ' ' })
      expect(click).not.toHaveBeenCalled()
    })

    it('tolerates a missing anchor ref', () => {
      const w = mountForm()
      w.vm.$.setupState.anchorLinkRef = null
      const ev = new KeyboardEvent('keydown', { key: ' ', cancelable: true })
      expect(() => w.vm.$.setupState.handleKeyDown(ev)).not.toThrow()
      expect(ev.defaultPrevented).toBe(true)
    })
  })

  describe('submit', () => {
    it('defaults to the placeholder image when none was chosen', async () => {
      let resolve
      mocks.getFile.mockReturnValue(new Promise((r) => (resolve = r)))
      const w = mountForm()
      await w.find('.stub-MButton').trigger('click')
      expect(w.vm.$.setupState.internalProcessing).toBe(true)
      resolve(null)
      await flushPromises()
      const [payload] = w.emitted('submit')[0]
      expect(payload.image).toBe('/service-placeholder-1.png')
      expect(payload).not.toHaveProperty('imageRef')
      expect(w.vm.$.setupState.internalProcessing).toBe(false)
    })

    it('uses the uploaded file for imageRef and image url', async () => {
      const file = { refFileName: 'abc.png' }
      mocks.getFile.mockResolvedValue(file)
      const w = mountForm()
      await w.find('.stub-MButton').trigger('click')
      await flushPromises()
      expect(w.emitted('submit')[0][0]).toMatchObject({
        imageRef: file,
        image: '/images/abc.png',
        name: 'VPN',
      })
    })

    it('shows the button loading from the processing prop', () => {
      expect(mountForm({ processing: true }).vm.$.setupState.globalProcessing).toBe(true)
    })
  })

  it('removing the image resets it to the placeholder', async () => {
    const w = mountForm({ defaultValue: { ...base, imageRef: { x: 1 } } })
    await w.findComponent({ name: 'ImageSelector' }).vm.$emit('remove')
    expect(w.vm.$.setupState.formData).toMatchObject({
      image: '/service-placeholder-1.png',
      imageRef: undefined,
    })
  })

  it('the subject v-model writes through the computed setter', async () => {
    const w = mountForm()
    w.vm.$.setupState.subject = 'New'
    await nextTick()
    expect(w.vm.$.setupState.formData.subject).toBe('New')
  })
})
