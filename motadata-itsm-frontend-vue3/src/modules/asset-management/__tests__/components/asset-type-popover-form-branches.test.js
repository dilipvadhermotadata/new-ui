import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = await vi.hoisted(async () => {
  const { ref } = await import('vue')
  const { vi } = await import('vitest')
  return {
    rtl: ref(false),
    create: vi.fn(),
    update: vi.fn(),
    popoverHide: vi.fn(),
  }
})

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, __t: (k) => `__${k}` }),
}))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ({ isRtl: h.rtl }) }))
vi.mock('@/data/attachment', () => ({
  buildImageUrlFromRefFileName: (r) => `/img/${r}`,
}))
vi.mock('../../api/asset-type-api.js', () => ({
  createAssetTypeApi: h.create,
  updateAssetTypeApi: h.update,
}))

import AssetTypeForm from '../../components/asset-type-form.vue'

const pass = { template: '<div><slot /></div>' }
const stubs = {
  MPopover: {
    name: 'MPopover',
    props: ['placement'],
    emits: ['hide'],
    methods: { hide: () => h.popoverHide() },
    template: '<div><slot name="trigger" /><slot name="content" /></div>',
  },
  MRow: pass,
  MCol: pass,
  MIcon: { name: 'MIcon', emits: ['click'], template: '<i @click="$emit(\'click\')" />' },
  MInput: { name: 'MInput', template: '<i />' },
  MButton: {
    name: 'MButton',
    props: ['loading'],
    emits: ['click'],
    template: '<button @click="$emit(\'click\')"><slot /></button>',
  },
  FlotoForm: {
    name: 'FlotoForm',
    emits: ['submit'],
    template: '<form><slot /><slot name="submit" /></form>',
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['id', 'modelValue', 'rules', 'label', 'validationLabel'],
    template: '<div><slot /></div>',
  },
  FlotoAttachment: {
    name: 'FlotoAttachment',
    props: ['modelValue', 'maxFiles', 'allowedExtensions'],
    emits: ['change'],
    template: '<i />',
  },
}

const mountForm = (props = {}) =>
  shallowMount(AssetTypeForm, {
    props: { moduleName: 'asset', ...props },
    global: { stubs },
    slots: { heading: 'Heading', trigger: '<b id="trg" />' },
  })
const item = (w, id) =>
  w.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('id') === id)
const submit = (w) => w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')

describe('components/asset-type-form (popover)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    h.rtl.value = false
    h.create.mockResolvedValue({ id: 99 })
    h.update.mockResolvedValue({ id: 1, name: 'upd' })
  })

  it.each([
    [false, 'bottomLeft'],
    [true, 'bottomRight'],
  ])('rtl=%s places popover %s', (rtl, placement) => {
    h.rtl.value = rtl
    expect(mountForm().findComponent({ name: 'MPopover' }).props('placement')).toBe(placement)
  })

  it('renders heading and trigger slots, and forwards popover hide', () => {
    const w = mountForm()
    expect(w.find('h6').text()).toBe('Heading')
    expect(w.find('#trg').exists()).toBe(true)
    w.findComponent({ name: 'MPopover' }).vm.$emit('hide')
    expect(w.emitted('hide')).toHaveLength(1)
  })

  describe('which fields are editable', () => {
    it.each([
      ['create', {}, true],
      ['edit own type', { actionType: 'edit_action', item: { id: 1, canEdit: true } }, true],
      ['edit with canEdit unset', { actionType: 'edit_action', item: { id: 1 } }, true],
      [
        'edit locked (oob) type',
        { actionType: 'edit_action', item: { id: 1, canEdit: false } },
        false,
      ],
      ['edit action without item', { actionType: 'edit_action' }, true],
      ['other action locked item', { actionType: 'add', item: { id: 1, canEdit: false } }, true],
    ])('%s -> name/icon editable: %s', (_, props, editable) => {
      const w = mountForm(props)
      expect(!!item(w, 'name-input')).toBe(editable)
      expect(w.findComponent({ name: 'FlotoAttachment' }).exists()).toBe(editable)
      expect(item(w, 'asset-prefix')).toBeDefined()
    })

    it('barcode mode swaps name and icon for the barcode prefix', () => {
      const w = mountForm({ barcodeprefix: true })
      expect(item(w, 'name-input')).toBeUndefined()
      expect(w.findComponent({ name: 'FlotoAttachment' }).exists()).toBe(false)
      expect(item(w, 'barcode-prefix-input').props('rules')).toBe(
        'min:2|max:4|short_text|alphanumeric'
      )
    })

    it('rules for name and prefix', () => {
      const w = mountForm()
      expect(item(w, 'name-input').props('rules')).toBe('required|short_text')
      expect(item(w, 'asset-prefix').props('rules')).toEqual({ min: 2, max: 10 })
      expect(item(w, 'barcode-prefix-input')).toBeUndefined()
    })

    it('icon uploads accept 1 image of png/jpg/jpeg', () => {
      const att = mountForm().findComponent({ name: 'FlotoAttachment' })
      expect(att.props('maxFiles')).toBe(1)
      expect(att.props('allowedExtensions')).toEqual(['png', 'jpg', 'jpeg'])
    })
  })

  describe('icon handling', () => {
    it('uploading sets the file reference and preview url', async () => {
      const w = mountForm({ defaultValue: { name: 'n' } })
      w.findComponent({ name: 'FlotoAttachment' }).vm.$emit('change', [{ refFileName: 'r1' }])
      await flushPromises()
      expect(w.find('img').attributes('src')).toBe('/img/r1')
    })

    it('preview is hidden without an icon and in barcode mode', () => {
      expect(mountForm().find('img').exists()).toBe(false)
      expect(
        mountForm({ barcodeprefix: true, defaultValue: { iconSrc: 'x' } })
          .find('img')
          .exists()
      ).toBe(false)
    })

    it.each([
      [false, 'left'],
      [true, 'right'],
    ])('preview floats according to rtl=%s', (rtl, side) => {
      h.rtl.value = rtl
      const w = mountForm({ defaultValue: { iconSrc: '/a.png' } })
      expect(w.find('.preview-icon').attributes('style')).toContain(`float: ${side}`)
    })

    it('remove icon clears it and the file reference', async () => {
      h.create.mockResolvedValue({})
      const w = mountForm({ defaultValue: { name: 'n', iconSrc: '/a.png', fileRefName: 'r' } })
      w.findComponent({ name: 'MIcon' }).vm.$emit('click')
      await flushPromises()
      expect(w.find('img').exists()).toBe(false)
      submit(w)
      expect(h.create).toHaveBeenCalledWith('asset', 'assettype', {
        name: 'n',
        iconSrc: undefined,
        fileRefName: null,
      })
    })
  })

  describe('submit', () => {
    it.each([
      [{}, 'save'],
      [{ id: 3 }, 'update'],
    ])('button label for %j', (dv, label) => {
      expect(mountForm({ defaultValue: dv }).find('#update-save-btn, button').text()).toBe(label)
    })

    it('creates a new type and emits add, then closes the popover', async () => {
      const w = mountForm({ defaultValue: { name: 'N' }, type: 'citype', moduleName: 'cmdb' })
      submit(w)
      await w.vm.$nextTick()
      expect(w.findComponent({ name: 'MButton' }).props('loading')).toBe(true)
      await flushPromises()
      expect(h.create).toHaveBeenCalledWith('cmdb', 'citype', { name: 'N' })
      expect(h.update).not.toHaveBeenCalled()
      expect(w.emitted('add')[0][0]).toEqual({ id: 99 })
      expect(w.emitted('update')).toBeUndefined()
      expect(h.popoverHide).toHaveBeenCalled()
      expect(w.findComponent({ name: 'MButton' }).props('loading')).toBe(false)
    })

    it('updates an existing type and emits update', async () => {
      const w = mountForm({ defaultValue: { id: 1, name: 'N' } })
      submit(w)
      await flushPromises()
      expect(h.update).toHaveBeenCalledWith('asset', 'assettype', { id: 1, name: 'N' })
      expect(h.create).not.toHaveBeenCalled()
      expect(w.emitted('update')[0][0]).toEqual({ id: 1, name: 'upd' })
      expect(w.emitted('add')).toBeUndefined()
    })

    it.each([
      ['with parent', { id: 7 }, 7],
      ['without parent', undefined, undefined],
    ])('parentId %s', async (_, parent, parentId) => {
      const w = mountForm({ defaultValue: { name: 'N' }, parent })
      submit(w)
      await flushPromises()
      const sent = h.create.mock.calls[0][2]
      expect(sent.parentId).toBe(parentId)
      expect('parentId' in sent).toBe(parent !== undefined)
    })
  })

  describe('cancel and reset', () => {
    it('cancel hides the popover and discards edits', async () => {
      const w = mountForm({ defaultValue: { name: 'orig' } })
      item(w, 'name-input').vm.$emit('update:modelValue', 'edited')
      await flushPromises()
      expect(item(w, 'name-input').props('modelValue')).toBe('edited')
      await w.find('#cancel-btn, button:last-of-type').trigger('click')
      expect(h.popoverHide).toHaveBeenCalled()
      expect(item(w, 'name-input').props('modelValue')).toBe('orig')
    })

    it('a new defaultValue replaces the working copy', async () => {
      const w = mountForm({ defaultValue: { name: 'a' } })
      await w.setProps({ defaultValue: { name: 'b' } })
      expect(item(w, 'name-input').props('modelValue')).toBe('b')
    })
  })
})
