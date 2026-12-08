import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref, h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, p) => (p ? `${k}:${JSON.stringify(p)}` : k),
    tc: (k) => `tc:${k}`,
    __tc: (k) => `__tc:${k}`,
  }),
}))
vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: (v, cur, mode) => `${cur}|${v}|${mode}` }),
}))
vi.mock('@/utils/date', () => ({ formatDateTime: (v) => `DT(${v})` }))
vi.mock('@/filters/bytes', () => ({ default: (v, unit) => `${v}${unit}` }))
vi.mock('@utils/value', () => ({
  convertValueForDescription: (type, value) => (value ? `conv:${type}:${value}` : ''),
}))

import Item from '../property-component-list-item.vue'
import { FIELD_SEARCH_KEY, FIELD_HIGHLIGHT_KEY } from '../field-search-key'

const MarkedContent = {
  name: 'MarkedContent',
  props: ['text', 'content'],
  render() {
    return h('span', { class: 'marked' }, this.content)
  },
}
const stub = (name, props = []) => ({
  name,
  props: [...props, 'modelValue'],
  render() {
    return h('div', { class: name })
  },
})
const stubs = {
  MarkedContent,
  MTooltip: {
    name: 'MTooltip',
    render() {
      return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
    },
  },
  MButton: {
    name: 'MButton',
    emits: ['click'],
    render() {
      return h('button', { onClick: () => this.$emit('click') })
    },
  },
  MIcon: true,
  FlotoDeleteBtn: {
    name: 'FlotoDeleteBtn',
    emits: ['confirm'],
    props: ['message'],
    render() {
      return h('i', { class: 'del', onClick: () => this.$emit('confirm') })
    },
  },
  ProductPicker: stub('ProductPicker'),
  VendorPicker: stub('VendorPicker'),
  ManufacturerPicker: stub('ManufacturerPicker'),
  SoftwareLicenseTypePicker: stub('SoftwareLicenseTypePicker'),
  AssetPickerDrawer: stub('AssetPickerDrawer', ['moduleName']),
  CustomAsSystemPicker: stub('CustomAsSystemPicker', [
    'moduleName',
    'multiple',
    'asTag',
    'fieldReferenceType',
  ]),
  FlotoAttachment: stub('FlotoAttachment'),
}

const mountItem = (props = {}, { search = '', highlight = '', context } = {}) =>
  shallowMount(Item, {
    props: {
      moduleName: 'asset_hardware',
      type: 'cpu',
      item: { id: 3, type: 'cpu' },
      fieldDetails: { fields: [] },
      ...props,
    },
    global: {
      stubs,
      provide: {
        [FIELD_SEARCH_KEY]: ref(search),
        [FIELD_HIGHLIGHT_KEY]: ref(highlight),
        ...(context ? { propertyComponentContext: context } : {}),
      },
    },
  })

const values = (w) => w.findAll('.property-field-value').map((n) => n.text())

describe('property-component-list-item', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('field value rendering by inputType', () => {
    it.each([
      ['number with unit', { inputType: 'number', unit: 'gb' }, { v: 4 }, '4 tc:gb'],
      ['number without unit', { inputType: 'number' }, { v: 4 }, '4'],
      ['number empty', { inputType: 'number' }, {}, '---'],
      [
        'dropdown unresolved',
        { inputType: 'dropdown', contextOptionKey: 'booleanOptions' },
        { v: 'x' },
        '',
      ],
      [
        'dropdown without value',
        { inputType: 'dropdown', contextOptionKey: 'booleanOptions' },
        {},
        '---',
      ],
      ['dropdown without context key', { inputType: 'dropdown' }, { v: 'x' }, '---'],
      ['text converted', { inputType: 'text' }, { v: 'abc' }, 'conv:text:abc'],
      ['text empty', { inputType: 'text' }, {}, '---'],
      ['dateTime set', { inputType: 'dateTime' }, { v: 99 }, 'DT(99)'],
      ['dateTime empty', { inputType: 'dateTime' }, {}, '---'],
    ])('%s', (_n, field, { v }, expected) => {
      const w = mountItem({
        item: { id: 1, type: 'cpu', f: v },
        fieldDetails: { fields: [{ key: 'k', name: 'N', paramName: 'f', ...field }] },
      })
      expect(values(w)[0].replace(/\s+/g, ' ').trim()).toBe(expected)
    })

    it('resolves dropdown text from the injected context options', () => {
      const w = mountItem(
        {
          item: { id: 1, type: 'cpu', f: 'a' },
          fieldDetails: {
            fields: [
              {
                key: 'k',
                name: 'N',
                paramName: 'f',
                inputType: 'dropdown',
                contextOptionKey: 'opts',
              },
            ],
          },
        },
        { context: { opts: [{ key: 'a', text: 'Alpha' }] } }
      )
      expect(values(w)[0]).toBe('Alpha')
    })

    it('shows free size only when total > 0 and free is reported', () => {
      const field = {
        key: 'k',
        name: 'Disk',
        paramName: 'total',
        freeParamName: 'free',
        inputType: 'text',
      }
      const mk = (item) =>
        mountItem({ item: { id: 1, type: 'd', ...item }, fieldDetails: { fields: [field] } })
      expect(mk({ total: 100, free: 40 }).find('.property-field-free').text()).toContain(
        '"size":"40gb"'
      )
      expect(mk({ total: 100, free: null }).find('.property-field-free').exists()).toBe(false)
      expect(mk({ total: 0, free: 40 }).find('.property-field-free').exists()).toBe(false)
      expect(mk({ total: 100 }).find('.property-field-free').exists()).toBe(false)
    })

    it('formats currency when the item carries a currency for the field', () => {
      const w = mountItem({
        item: { id: 1, type: 'x', price: 5, cur: 'USD' },
        fieldDetails: {
          fields: [{ key: 'k', name: 'P', paramName: 'price', currency: 'cur', inputType: 'text' }],
        },
      })
      expect(values(w)[0]).toBe('USD|conv:text:5|code')
    })
  })

  describe('picker selection by inputType', () => {
    it.each([
      ['product', 'ProductPicker'],
      ['vendor', 'VendorPicker'],
      ['manufacturer', 'ManufacturerPicker'],
      ['softwareLicenseType', 'SoftwareLicenseTypePicker'],
      ['hardwareAssetPicker', 'AssetPickerDrawer'],
      ['ciPicker', 'AssetPickerDrawer'],
    ])('%s renders %s bound to the item value', (inputType, comp) => {
      const w = mountItem({
        item: { id: 1, type: 'x', f: 77 },
        fieldDetails: { fields: [{ key: 'k', name: 'N', paramName: 'f', inputType }] },
      })
      const c = w.findComponent({ name: comp })
      expect(c.exists()).toBe(true)
      expect(c.props('modelValue')).toBe(77)
      if (comp === 'AssetPickerDrawer') expect(c.props('moduleName')).toBe('asset_hardware')
    })
  })

  describe('custom fields', () => {
    const mkCustom = (f, fieldValueDetails = {}) =>
      mountItem({
        item: { id: 1, type: 'x', fieldValueDetails },
        customFields: [{ key: 'c', id: 9, title: 'Cf', ...f }],
      })

    it('renders attachment when files exist, else a placeholder', () => {
      expect(
        mkCustom({ inputType: 'upload' }, { 9: [{ a: 1 }] })
          .findComponent({ name: 'FlotoAttachment' })
          .exists()
      ).toBe(true)
      const empty = mkCustom({ inputType: 'upload' })
      expect(empty.findComponent({ name: 'FlotoAttachment' }).exists()).toBe(false)
      expect(values(empty)[0]).toBe('---')
    })

    it.each([
      ['dropdown', false],
      ['dependent', false],
      ['multiSelectDropdown', true],
    ])('system_field %s uses CustomAsSystemPicker (multiple=%s)', (inputType, multi) => {
      const w = mkCustom(
        {
          inputType,
          fieldResolutionType: 'system_field',
          moduleName: 'm',
          fieldReferenceType: 'r',
        },
        { 9: 5 }
      )
      const p = w.findComponent({ name: 'CustomAsSystemPicker' })
      expect(p.props('multiple')).toBe(multi)
      expect(p.props('modelValue')).toBe(5)
      expect(p.props('moduleName')).toBe('m')
    })

    it('non-system dropdown falls back to text', () => {
      const w = mkCustom({ inputType: 'dropdown' }, { 9: 'v' })
      expect(w.findComponent({ name: 'CustomAsSystemPicker' }).exists()).toBe(false)
      expect(values(w)[0]).toBe('conv:dropdown:v')
    })

    it('dependent field resolves the name from the tree', () => {
      const tree = [{ id: 1, name: 'Root', children: [{ id: 2, name: 'Leaf', children: [] }] }]
      expect(values(mkCustom({ inputType: 'dependent', tree }, { 9: 2 }))[0]).toBe('Leaf')
      expect(values(mkCustom({ inputType: 'dependent', tree }, { 9: 99 }))[0]).toBe('---')
    })

    it('label field uses its default value, empty value shows placeholder', () => {
      expect(values(mkCustom({ inputType: 'label', defaultValue: 'Hi' }))[0]).toBe('conv:label:Hi')
      expect(values(mkCustom({ inputType: 'text' }))[0]).toBe('---')
    })
  })

  describe('search narrowing', () => {
    const props = {
      item: { id: 1, type: 'x' },
      fieldDetails: {
        fields: [
          { key: 'a', name: 'Alpha', paramName: 'a', inputType: 'text' },
          { key: 'b', name: 'Beta', paramName: 'b', inputType: 'text' },
        ],
      },
      customFields: [{ key: 'c', id: 1, title: 'Gamma', inputType: 'text' }],
    }
    it.each([
      ['', 3, true],
      ['alp', 1, true],
      ['GAM', 1, true],
      ['zzz', 0, false],
    ])('search "%s" shows %i fields; card visible=%s', (search, count, visible) => {
      const w = mountItem(props, { search })
      expect(w.findAll('.property-field')).toHaveLength(count)
      expect(w.find('.single-property-component-item').exists()).toBe(visible)
    })
  })

  describe('actions and layout', () => {
    it('emits edit and remove with the item', async () => {
      const item = { id: 5, type: 'cpu' }
      const w = mountItem({ item, canEdit: true, canDelete: true })
      await w.findComponent({ name: 'MButton' }).trigger('click')
      await w.find('.del').trigger('click')
      expect(w.emitted('edit')[0]).toEqual([item])
      expect(w.emitted('remove')[0]).toEqual([item])
    })

    it('hides delete without permission, and action bar when flat or disabled', () => {
      expect(mountItem({ canDelete: false }).find('.del').exists()).toBe(false)
      expect(
        mountItem({ flat: true, canDelete: true }).find('.property-action-btns').exists()
      ).toBe(false)
      expect(mountItem({ flat: true }).classes()).not.toContain('relative')
      const d = mountItem({ disabled: true, canDelete: true }).find('.property-action-btns')
      expect(d.attributes('style')).toContain('display: none')
    })

    it.each([
      [3, '4'],
      [4, '3'],
      [12, '1'],
      [24, '1'],
    ])('colSize %i -> %s columns', (colSize, cols) => {
      const w = mountItem({ colSize })
      expect(w.find('.property-field-grid').attributes('style')).toContain(`--pc-cols: ${cols}`)
    })
  })
})
