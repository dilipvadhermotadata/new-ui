import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
const routeState = vi.hoisted(() => ({ query: { type: 'assettype', moduleName: 'asset' } }))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: routeState.query, meta: {}, name: '' }),
}))
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({ isRtl: { value: false } })),
}))
vi.mock('@state/asset-type/helpers', () => ({
  useAssetTypeComputed: vi.fn(() => ({ assetTypes: { value: [] } })),
}))
vi.mock('@state/ci-type/helpers', () => ({
  useCiTypeComputed: vi.fn(() => ({ ciTypes: { value: [] } })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({
    getModuleRoute: vi.fn(() => ({ name: 'test-route' })),
  })),
}))

import AssetTypeForm from '../../components/asset-type/asset-type-form.vue'

describe('AssetTypeForm (asset-type directory)', () => {
  const defaultValue = { id: 0, name: '', description: '' }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(AssetTypeForm, {
      props: { defaultValue, processing: false, disabled: false },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts defaultValue prop', () => {
    const wrapper = shallowMount(AssetTypeForm, {
      props: { defaultValue, processing: false, disabled: false },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('defaultValue')).toEqual(defaultValue)
  })

  it('defaults processing to false', () => {
    const wrapper = shallowMount(AssetTypeForm, {
      props: { defaultValue, processing: false },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('processing')).toBe(false)
  })

  it('accepts disabled prop', () => {
    const wrapper = shallowMount(AssetTypeForm, {
      props: { defaultValue, processing: false, disabled: true },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('disabled')).toBe(true)
  })
})

import { mount, flushPromises } from '@vue/test-utils'
import { nextTick, h } from 'vue'

describe('AssetTypeForm behaviour', () => {
  const FormStub = {
    name: 'FlotoForm',
    emits: ['submit'],
    methods: {
      submit() {
        this.$emit('submit')
      },
    },
    render() {
      return h('form', this.$slots.default?.())
    },
  }
  const mountIt = (defaultValue, extra = {}, attrs = {}) =>
    mount(AssetTypeForm, {
      props: { defaultValue, ...extra },
      attrs,
      global: {
        stubs: {
          FlotoForm: FormStub,
          FlotoPageHeader: {
            name: 'FlotoPageHeader',
            props: ['title'],
            render() {
              return h('div', [this.$slots['before-title']?.(), this.$slots['after-title']?.()])
            },
          },
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
          ImageSelector: {
            name: 'ImageSelector',
            props: ['modelValue'],
            emits: ['remove'],
            template: '<i />',
            methods: { getFile: () => Promise.resolve(uploadedImage) },
          },
          CutomIcon: { name: 'CutomIcon', props: ['name'], template: '<i />' },
        },
      },
    })

  let uploadedImage
  const submitForm = (w) => w.findComponent(FormStub).vm.$emit('submit')
  const formItem = (w, id) =>
    w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

  beforeEach(() => {
    routeState.query = { type: 'assettype', moduleName: 'asset' }
    uploadedImage = { refFileName: 'ref.png' }
  })

  it('create mode shows create button and ImageSelector', () => {
    const w = mountIt({ id: 0, name: '' })
    expect(w.find('#update-create-btn').text()).toBe('create')
    expect(w.findComponent({ name: 'ImageSelector' }).exists()).toBe(true)
    expect(w.findComponent({ name: 'FlotoPageHeader' }).props('title')).toBe('create_value')
  })

  it('edit mode shows update button, name title and icon fallback by systemName', () => {
    const w = mountIt({ id: 1, name: 'Laptop', systemName: 'Mobile (Phone)' })
    expect(w.find('#update-create-btn').text()).toBe('update')
    expect(w.findComponent({ name: 'FlotoPageHeader' }).props('title')).toBe('Laptop')
    expect(w.findAllComponents({ name: 'CutomIcon' }).map((c) => c.props('name'))).toEqual([
      'mobilephoneIcon',
      'mobilephoneIcon',
    ])
    expect(w.findComponent({ name: 'ImageSelector' }).exists()).toBe(false)
  })

  it('uses otherIcon when item has no systemName and shows img when iconSrc present', () => {
    const w = mountIt({ id: 1, name: 'X', iconSrc: '/a.png' })
    expect(w.find('img').attributes('src')).toBe('/a.png')
    const w2 = mountIt({ id: 1, name: 'X' })
    expect(w2.findComponent({ name: 'CutomIcon' }).props('name')).toBe('otherIcon')
  })

  it('removing the image clears icon fields', async () => {
    uploadedImage = null
    const w = mountIt({ id: 0, name: 'n', iconSrc: '/a.png', fileRefName: 'f' })
    expect(w.findComponent({ name: 'ImageSelector' }).props('modelValue')).toBe('/a.png')
    w.findComponent({ name: 'ImageSelector' }).vm.$emit('remove')
    await nextTick()
    expect(w.findComponent({ name: 'ImageSelector' }).props('modelValue')).toBe('')
    submitForm(w)
    await flushPromises()
    expect(w.emitted('submit')[0][0]).toMatchObject({ iconSrc: '', fileRefName: '' })
  })

  it('submitting with image selector merges uploaded file ref and parent id', async () => {
    routeState.query = { type: 'assettype', moduleName: 'asset', parentId: '12' }
    const w = mountIt({ id: 0, name: 'n' })
    await w.find('#update-create-btn').trigger('click')
    await flushPromises()
    expect(w.emitted('submit')[0][0]).toMatchObject({
      name: 'n',
      fileRefName: 'ref.png',
      parentId: 12,
    })
    await nextTick()
    expect(w.find('#update-create-btn').attributes('loading')).toBe('false')
  })

  it('submitting without image selector emits form data directly', async () => {
    routeState.query = { type: 'citype', moduleName: 'cmdb', parentId: '3' }
    const w = mountIt({ id: 5, name: 'ci', systemName: 'Server' })
    submitForm(w)
    expect(w.emitted('submit')[0][0]).toMatchObject({ id: 5, name: 'ci', parentId: 3 })
    await nextTick()
    expect(w.find('#update-create-btn').attributes('loading')).toBe('true')
    await nextTick()
    await nextTick()
    expect(w.find('#update-create-btn').attributes('loading')).toBe('false')
  })

  it('submit without parentId omits it', () => {
    const w = mountIt({ id: 5, name: 'ci', systemName: 'Server' })
    submitForm(w)
    expect('parentId' in w.emitted('submit')[0][0]).toBe(false)
  })

  it('citype shows ci prefix field only; assettype shows asset prefix and barcode', () => {
    const asset = mountIt({ id: 0 })
    const ids = (w) => w.findAllComponents({ name: 'FlotoFormItem' }).map((c) => c.attributes('id'))
    expect(ids(asset)).toEqual(expect.arrayContaining(['asset-prefix', 'barcode-prefix-input']))
    expect(ids(asset)).not.toContain('ci-prefix')
    routeState.query = { type: 'citype', moduleName: 'cmdb' }
    const ci = mountIt({ id: 0 })
    expect(ids(ci)).toContain('ci-prefix')
    expect(ids(ci)).not.toContain('asset-prefix')
  })

  it('FlotoFormItem and MInput v-models write into the submitted data', async () => {
    const w = mountIt({ id: 7, name: 'n' })
    formItem(w, 'name').vm.$emit('update:modelValue', 'renamed')
    formItem(w, 'asset-prefix').vm.$emit('update:modelValue', 'AB')
    formItem(w, 'barcode-prefix-input').vm.$emit('update:modelValue', 'BC')
    formItem(w, 'unique-name-identifier').vm.$emit('update:modelValue', 'uid')
    formItem(w, 'description').vm.$emit('update:modelValue', 'desc')
    w.findAllComponents({ name: 'MInput' }).forEach((i) => i.vm.$emit('update:modelValue', 'zz'))
    submitForm(w)
    await flushPromises()
    const submitted = w.emitted('submit')[0][0]
    expect(submitted).toMatchObject({ name: 'renamed', assetTypePrefix: 'AB', description: 'desc' })
    expect(submitted.barCodePrefix).toBe('zz')
    expect(submitted.uniqueNameIdentifier).toBe('zz')
  })

  it('ci prefix v-model writes into the submitted data', async () => {
    routeState.query = { type: 'citype', moduleName: 'cmdb' }
    const w = mountIt({ id: 0 })
    formItem(w, 'ci-prefix').vm.$emit('update:modelValue', 'CI')
    submitForm(w)
    await flushPromises()
    expect(w.emitted('submit')[0][0].ciTypePrefix).toBe('CI')
  })

  it('updates form data when defaultValue prop is replaced', async () => {
    const w = mountIt({ id: 0, name: 'old' })
    await w.setProps({ defaultValue: { id: 0, name: 'new' } })
    submitForm(w)
    await flushPromises()
    expect(w.emitted('submit')[0][0].name).toBe('new')
  })

  it('processing prop drives the global loading state', () => {
    const w = mountIt({ id: 0 }, { processing: true })
    expect(w.find('#update-create-btn').attributes('loading')).toBe('true')
  })
})
