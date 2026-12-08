import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = await vi.hoisted(async () => {
  const { reactive } = await import('vue')
  const { vi } = await import('vitest')
  return {
    route: reactive({ query: {} }),
    getModuleRoute: vi.fn((m, name, opts) => ({ name, opts })),
    getFile: vi.fn(),
    formSubmit: vi.fn(),
  }
})

vi.mock('vue-router', () => ({ useRoute: () => h.route }))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}(${p.value})` : k),
    tc: (k) => `tc:${k}`,
    __t: (k) => `__${k}`,
  }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute: h.getModuleRoute }),
}))
vi.mock('@/components/custom-icon/custom-icon.vue', () => ({
  default: { name: 'CutomIcon', props: ['name'], template: '<i />' },
}))
vi.mock('@/components/image-selector.vue', () => ({
  default: {
    name: 'ImageSelector',
    props: ['modelValue'],
    emits: ['remove'],
    methods: { getFile: (...a) => h.getFile(...a) },
    template: '<i />',
  },
}))

import AssetTypeForm from '../../../components/asset-type/asset-type-form.vue'

const pass = (name, props = []) => ({ name, props, template: '<div><slot /></div>' })
const stubs = {
  ImageSelector: {
    name: 'ImageSelector',
    props: ['modelValue'],
    emits: ['remove'],
    methods: { getFile: (...a) => h.getFile(...a) },
    template: '<i />',
  },
  FlotoFixedView: pass('FlotoFixedView'),
  FlotoPageHeader: {
    name: 'FlotoPageHeader',
    props: ['title', 'backLink'],
    template: '<div><slot name="before-title" /><slot name="after-title" /></div>',
  },
  FlotoScrollView: pass('FlotoScrollView'),
  MRow: pass('MRow'),
  MCol: pass('MCol'),
  MButton: {
    name: 'MButton',
    props: ['loading'],
    emits: ['click'],
    template: '<button @click="$emit(\'click\')"><slot /></button>',
  },
  FlotoLink: pass('FlotoLink', ['to']),
  FlotoForm: {
    name: 'FlotoForm',
    emits: ['submit'],
    methods: {
      submit() {
        h.formSubmit()
      },
    },
    template: '<form><slot /></form>',
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['id', 'modelValue', 'rules', 'disabled', 'label'],
    template: '<div><slot /></div>',
  },
  MInput: { name: 'MInput', props: ['disabled'], template: '<i />' },
}

const mountForm = (
  defaultValue = {},
  props = {},
  query = { type: 'assettype', moduleName: 'asset' }
) => {
  h.route.query = query
  return shallowMount(AssetTypeForm, {
    props: { defaultValue, ...props },
    global: { stubs },
    slots: { default: '<p id="extra">extra</p>' },
  })
}
const item = (w, id) =>
  w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('id') === id)

describe('components/asset-type/asset-type-form', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    h.getFile.mockResolvedValue(null)
  })

  describe('header', () => {
    it.each([
      ['new', {}, 'create_value(tc:assettype)'],
      ['existing', { id: 1, name: 'Laptop' }, 'Laptop'],
    ])('title for %s', (_, dv, title) => {
      expect(mountForm(dv).findComponent({ name: 'FlotoPageHeader' }).props('title')).toBe(title)
    })

    it.each([
      [{}, 'create'],
      [{ id: 1, name: 'x' }, 'update'],
    ])('primary button label for %j', (dv, label) => {
      expect(mountForm(dv).find('button').text()).toBe(label)
    })

    it('back link and cancel link go to the type listing with the query', () => {
      const w = mountForm({}, {}, { type: 'citype', moduleName: 'cmdb' })
      const expected = { name: 'citype', opts: { query: { moduleName: 'cmdb', type: 'citype' } } }
      expect(w.findComponent({ name: 'FlotoPageHeader' }).props('backLink')).toEqual(expected)
      expect(w.findComponent({ name: 'FlotoLink' }).props('to')).toEqual(expected)
    })

    it('renders the default slot under the form', () => {
      expect(mountForm().find('#extra').exists()).toBe(true)
    })
  })

  describe('icon', () => {
    it('new item shows the uploader and no header icon', () => {
      const w = mountForm()
      expect(w.findComponent({ name: 'ImageSelector' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'CutomIcon' }).exists()).toBe(false)
    })

    it('uploader receives the stored icon and removing it clears file info', async () => {
      const w = mountForm({ iconSrc: 'a.png', fileRefName: 'ref' })
      expect(w.findComponent({ name: 'ImageSelector' }).props('modelValue')).toBe('a.png')
      w.findComponent({ name: 'ImageSelector' }).vm.$emit('remove')
      await flushPromises()
      expect(w.findComponent({ name: 'ImageSelector' }).props('modelValue')).toBe('')
    })

    it('existing item with icon image shows it in the header', () => {
      const w = mountForm({ id: 1, name: 'n', iconSrc: 'x.png' })
      expect(w.find('img').attributes('src')).toBe('x.png')
    })

    it.each([
      ['no system name', { id: 1, name: 'n' }, 'otherIcon', 'ImageSelector'],
      ['plain system name', { id: 1, systemName: 'Laptop', name: 'n' }, 'laptopIcon', null],
      [
        'spaces and punctuation',
        { id: 1, systemName: 'Mobile Phone (Smart)-X', name: 'n' },
        'mobilephonesmartxIcon',
        null,
      ],
    ])('icon name for %s', (_, dv, icon, selector) => {
      const w = mountForm(dv)
      const icons = w.findAllComponents({ name: 'CutomIcon' })
      expect(icons.length).toBeGreaterThan(0)
      icons.forEach((i) => expect(i.props('name')).toBe(icon))
      expect(w.findComponent({ name: 'ImageSelector' }).exists()).toBe(selector === 'ImageSelector')
    })

    it('system types cannot swap their icon (no uploader)', () => {
      expect(
        mountForm({ id: 1, systemName: 'Laptop' }).findComponent({ name: 'ImageSelector' }).exists()
      ).toBe(false)
    })
  })

  describe('fields by type', () => {
    it.each([
      ['assettype', ['asset-prefix', 'barcode-prefix-input'], ['ci-prefix']],
      ['citype', ['ci-prefix'], ['asset-prefix', 'barcode-prefix-input']],
      ['other', [], ['asset-prefix', 'ci-prefix', 'barcode-prefix-input']],
    ])('%s', (type, shown, hidden) => {
      const w = mountForm({}, {}, { type })
      shown.forEach((id) => expect(item(w, id)).toBeDefined())
      hidden.forEach((id) => expect(item(w, id)).toBeUndefined())
      ;['name', 'unique-name-identifier', 'description'].forEach((id) =>
        expect(item(w, id)).toBeDefined()
      )
    })

    it.each([
      ['name', 'required|short_text'],
      ['unique-name-identifier', 'required|subject'],
      ['barcode-prefix-input', 'min:2|max:4|short_text|alphanumeric'],
      ['description', 'description'],
    ])('%s rules', (id, rules) => {
      expect(item(mountForm(), id).props('rules')).toBe(rules)
    })

    it.each(['asset-prefix'])('%s length rules', (id) => {
      expect(item(mountForm(), id).props('rules')).toEqual({ min: 2, max: 10 })
    })

    it('ci prefix has the same length rules', () => {
      expect(item(mountForm({}, {}, { type: 'citype' }), 'ci-prefix').props('rules')).toEqual({
        min: 2,
        max: 10,
      })
    })

    it.each([
      [{}, false],
      [{ id: 3 }, true],
    ])('unique identifier locked once saved %j -> %s', (dv, locked) => {
      const w = mountForm(dv)
      const input = item(w, 'unique-name-identifier').findComponent({ name: 'MInput' })
      expect(input.props('disabled')).toBe(locked)
    })

    it('name is disabled when the form is', () => {
      expect(item(mountForm({}, { disabled: true }), 'name').props('disabled')).toBe(true)
    })
  })

  describe('prop changes', () => {
    it('a new defaultValue object replaces the form data', async () => {
      const w = mountForm({ name: 'A' })
      await w.setProps({ defaultValue: { name: 'B' } })
      expect(item(w, 'name').props('modelValue')).toBe('B')
    })
  })

  describe('submit', () => {
    it('primary button triggers the form submit', async () => {
      const w = mountForm()
      await w.find('button').trigger('click')
      expect(h.formSubmit).toHaveBeenCalled()
    })

    it('button shows loading from processing prop or an in-flight upload', async () => {
      expect(
        mountForm({}, { processing: true }).findComponent({ name: 'MButton' }).props('loading')
      ).toBe(true)
      let resolve
      h.getFile.mockReturnValue(new Promise((r) => (resolve = r)))
      const w = mountForm()
      w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(w.findComponent({ name: 'MButton' }).props('loading')).toBe(true)
      resolve(null)
      await flushPromises()
      expect(w.findComponent({ name: 'MButton' }).props('loading')).toBe(false)
    })

    it('without an image selected emits the form data as is', async () => {
      const w = mountForm({ name: 'N', uniqueNameIdentifier: 'n' })
      w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(w.emitted('submit')[0][0]).toEqual({ name: 'N', uniqueNameIdentifier: 'n' })
    })

    it('with an uploaded image adds its reference name', async () => {
      h.getFile.mockResolvedValue({ refFileName: 'ref-1' })
      const w = mountForm({ name: 'N' })
      w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(w.emitted('submit')[0][0]).toEqual({ name: 'N', fileRefName: 'ref-1' })
    })

    it('system types (no uploader) submit synchronously', async () => {
      const w = mountForm({ id: 1, systemName: 'Laptop', name: 'L' })
      w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(w.emitted('submit')[0][0]).toMatchObject({ id: 1, name: 'L' })
      expect(h.getFile).not.toHaveBeenCalled()
    })

    it.each([
      ['with uploader', {}],
      ['without uploader', { id: 1, systemName: 'Laptop' }],
    ])('parentId from the query is numeric (%s)', async (_, dv) => {
      const w = mountForm(dv, {}, { type: 'assettype', parentId: '42' })
      w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(w.emitted('submit')[0][0].parentId).toBe(42)
    })

    it('no parentId key when the query lacks it', async () => {
      const w = mountForm()
      w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      await flushPromises()
      expect(w.emitted('submit')[0][0]).not.toHaveProperty('parentId')
    })
  })
})
