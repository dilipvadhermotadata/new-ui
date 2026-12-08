import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive } from 'vue'

const mocks = vi.hoisted(() => ({
  userFields: vi.fn(),
  copy: vi.fn(),
  decrypt: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, p) => (p ? `${k}:${p.value}` : k), tc: (k) => `tc:${k}` }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: { value: { baseUrl: { value: 'https://acme.example' } } },
  }),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({ userFields: (...a) => mocks.userFields(...a) }),
}))
vi.mock('@utils/copy-to-clipboard', () => ({ copyToClipboard: (...a) => mocks.copy(...a) }))
vi.mock('@utils/password', () => ({ getDecryptedPassword: (...a) => mocks.decrypt(...a) }))

import ScimProvisioningForm from '../scim-provisioning-form.vue'

const MappingItems = defineComponent({
  name: 'ScimMappingItems',
  props: ['modelValue', 'mappingOptions', 'canAdd', 'provisioningType', 'scimAttributePrefix'],
  emits: ['update:modelValue'],
  setup: () => () => h('div', { class: 'mapping' }),
})

const stubs = {
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MIcon: true,
  FlotoFormItem: defineComponent({
    name: 'FlotoFormItem',
    props: ['modelValue', 'rules', 'type', 'label'],
    emits: ['update:modelValue'],
    setup: (p) => () => h('div', { class: 'form-item', 'data-label': p.label }),
  }),
  MInput: defineComponent({
    name: 'MInput',
    props: ['modelValue', 'disabled'],
    setup:
      (p, { slots, attrs }) =>
      () =>
        h(
          'div',
          { class: `input ${attrs.class || ''}`, id: attrs.id, 'data-value': p.modelValue },
          slots.addonAfter?.()
        ),
  }),
  MTooltip: { template: '<div><slot name="trigger" /><span class="tip"><slot /></span></div>' },
  MCollapse: defineComponent({
    name: 'MCollapse',
    props: ['activeKey'],
    emits: ['change'],
    setup:
      (p, { slots }) =>
      () =>
        h('section', { class: 'collapse', 'data-active': String(p.activeKey) }, slots.default?.()),
  }),
  MCollapsePanel: {
    template: '<div class="panel"><div class="hdr"><slot name="header" /></div><slot /></div>',
  },
  MSwitch: defineComponent({
    name: 'MSwitch',
    props: ['checked'],
    emits: ['change'],
    setup: () => () => h('i', { class: 'switch' }),
  }),
  MCheckbox: defineComponent({
    name: 'MCheckbox',
    props: ['checked'],
    emits: ['change'],
    setup:
      (p, { slots }) =>
      () =>
        h('label', { class: 'cb', 'data-checked': String(p.checked) }, slots.default?.()),
  }),
  ScimMappingItems: MappingItems,
}

const perm = (o = {}) => ({
  canManage: false,
  canCreate: false,
  canUpdate: false,
  canDelete: false,
  ...o,
})
const makeForm = (o = {}) =>
  reactive({
    name: 'n',
    user: perm(),
    group: perm(),
    userAttributes: [],
    groupAttributes: [],
    ...o,
  })

const mountForm = (props = {}) => {
  const resetForm = props.resetForm || vi.fn()
  const w = mount(ScimProvisioningForm, {
    props: { formData: makeForm(), supportedData: undefined, ...props, resetForm },
    global: { stubs },
  })
  return { w, resetForm }
}

describe('ScimProvisioningForm branches', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.userFields.mockReturnValue([])
    mocks.decrypt.mockImplementation((v) => `dec(${v})`)
  })

  describe('initialisation', () => {
    it.each([
      ['a new form', undefined, true],
      ['an existing form', 5, false],
    ])('%s resets=%s', (_n, id, resets) => {
      const { resetForm } = mountForm({ formData: makeForm({ id }) })
      expect(resetForm.mock.calls.length > 0).toBe(resets)
    })

    it('seeds a new form with the supported attributes', () => {
      const supportedData = { userAttributes: [{ key: 'u' }], groupAttributes: [{ key: 'g' }] }
      const { resetForm } = mountForm({ supportedData })
      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({
          userAttributes: supportedData.userAttributes,
          groupAttributes: supportedData.groupAttributes,
        })
      )
    })

    it('seeds the destructuring default ({}), not [], when attributes are not supplied', () => {
      const { resetForm } = mountForm({ supportedData: { userMappingOptions: [] } })
      const arg = resetForm.mock.calls[0][0]
      expect(arg.userAttributes).toEqual({})
    })
  })

  describe('endpoint and bearer token', () => {
    it('shows the tenant scim endpoint', () => {
      const { w } = mountForm()
      expect(w.find('#scim-endpoint').attributes('data-value')).toBe(
        'https://acme.example/api/scim/v2/'
      )
    })

    it.each([
      [undefined, false],
      [3, true],
    ])('formData.id=%s shows token field=%s', (id, shown) => {
      const { w } = mountForm({ formData: makeForm({ id, bearerToken: 'enc' }) })
      expect(w.find('#bearer-token-input').exists()).toBe(shown)
      if (shown) expect(w.find('#bearer-token-input').attributes('data-value')).toBe('dec(enc)')
    })

    it('copies the endpoint, flips the tooltip to "copied" and resets on mouseleave', async () => {
      const { w } = mountForm()
      const copyBtn = w.find('#scim-endpoint [role="button"]')
      expect(w.find('#scim-endpoint .tip').text()).toBe('tc:click_to_copy')
      await copyBtn.trigger('click')
      expect(mocks.copy).toHaveBeenCalledWith('https://acme.example/api/scim/v2/')
      expect(w.find('#scim-endpoint .tip').text()).toBe('tc:copied')
      await copyBtn.trigger('mouseleave')
      expect(w.find('#scim-endpoint .tip').text()).toBe('tc:click_to_copy')
    })

    it('copies via the keyboard (enter)', async () => {
      const { w } = mountForm()
      await w.find('#scim-endpoint [role="button"]').trigger('keydown.enter')
      expect(mocks.copy).toHaveBeenCalledTimes(1)
    })

    it('copies the decrypted bearer token', async () => {
      const { w } = mountForm({ formData: makeForm({ id: 3, bearerToken: 'enc' }) })
      await w.find('#bearer-token-input [role="button"]').trigger('click')
      expect(mocks.copy).toHaveBeenCalledWith('dec(enc)')
      await w.find('#bearer-token-input [role="button"]').trigger('keydown.enter')
      expect(mocks.copy).toHaveBeenCalledTimes(2)
    })
  })

  describe('provisioning sections', () => {
    it('renders user and group sections with their own mapping config', () => {
      const { w } = mountForm()
      const maps = w.findAllComponents(MappingItems)
      expect(maps.map((m) => m.props('provisioningType'))).toEqual(['user', 'group'])
      expect(maps.map((m) => m.props('canAdd'))).toEqual([true, false])
      expect(maps[0].props('scimAttributePrefix')).toBe(
        'urn:ietf:params:scim:schemas:extension:motadata:2.0:User:'
      )
    })

    it.each([
      [true, 'userProvisioning'],
      [false, 'null'],
    ])('canManage=%s gives collapse activeKey %s', (canManage, key) => {
      const { w } = mountForm({ formData: makeForm({ user: perm({ canManage }) }) })
      expect(w.findAll('.collapse')[0].attributes('data-active')).toBe(key)
    })

    it('opening/closing the panel toggles canManage', () => {
      const form = makeForm()
      const { w } = mountForm({ formData: form })
      w.findAllComponents(stubs.MCollapse)[0].vm.$emit('change', 'userProvisioning')
      expect(form.user.canManage).toBe(true)
      w.findAllComponents(stubs.MCollapse)[0].vm.$emit('change', undefined)
      expect(form.user.canManage).toBe(false)
    })

    it('the header switch sets canManage', () => {
      const form = makeForm()
      const { w } = mountForm({ formData: form })
      w.findAllComponents(stubs.MSwitch)[1].vm.$emit('change', true)
      expect(form.group.canManage).toBe(true)
    })

    it.each([
      ['canCreate', 0],
      ['canUpdate', 1],
      ['canDelete', 2],
    ])('checkbox %s writes through to the form', async (key, idx) => {
      const form = makeForm()
      const { w } = mountForm({ formData: form })
      const boxes = w.findAllComponents(stubs.MCheckbox)
      boxes[idx].vm.$emit('change', true)
      expect(form.user[key]).toBe(true)
      await nextTick()
      expect(boxes[idx].props('checked')).toBe(true)
    })

    it('labels the delete permission "archive" for users and "delete" for groups', () => {
      const { w } = mountForm()
      const labels = w.findAll('.cb').map((c) => c.text())
      expect(labels[2]).toBe('tc:archive')
      expect(labels[5]).toBe('tc:delete')
    })
  })

  describe('mapping options', () => {
    const optionsFor = (w, i) => w.findAllComponents(MappingItems)[i].props('mappingOptions')

    it('only offers text user fields as custom mapping options, requesting non-system fields', () => {
      mocks.userFields.mockReturnValue([
        { id: 1, paramName: 'p1', title: 'One', inputType: 'text' },
        { id: 2, title: 'Two', inputType: 'dropdown' },
        { id: 3, title: 'Three', inputType: 'text' },
      ])
      const { w } = mountForm()
      expect(mocks.userFields).toHaveBeenCalledWith({ exclude: ['system'] })
      const keys = optionsFor(w, 0).map((o) => o.key)
      expect(keys).toEqual(['p1', 3])
      expect(optionsFor(w, 0)[0].text).toBe('One')
    })

    it('tolerates no user fields', () => {
      mocks.userFields.mockReturnValue(undefined)
      const { w } = mountForm()
      expect(optionsFor(w, 0)).toEqual([])
    })

    it('appends the supported user options and disables the ones already mapped', () => {
      mocks.userFields.mockReturnValue([
        { id: 1, paramName: 'p1', title: 'One', inputType: 'text' },
      ])
      const { w } = mountForm({
        formData: makeForm({ id: 1, userAttributes: [{ key: 'p1' }, { key: 'email' }] }),
        supportedData: {
          userMappingOptions: [
            { key: 'email', text: 'Email' },
            { key: 'phone', text: 'Phone' },
          ],
          groupMappingOptions: [],
        },
      })
      const byKey = Object.fromEntries(optionsFor(w, 0).map((o) => [o.key, o.disabled]))
      expect(byKey).toEqual({ p1: true, email: true, phone: false })
    })

    it.each([
      ['by id', { id: 7, key: 'x' }, { key: '7' }],
      ['by numeric key', { id: 'a', key: 8 }, { key: '8' }],
    ])('matches existing mappings %s', (_n, field, mapped) => {
      const { w } = mountForm({
        formData: makeForm({ id: 1, userAttributes: [mapped] }),
        supportedData: { userMappingOptions: [field] },
      })
      expect(optionsFor(w, 0)[0].disabled).toBe(true)
    })

    it('disables every group option', () => {
      const { w } = mountForm({
        formData: makeForm({ id: 1 }),
        supportedData: { groupMappingOptions: [{ key: 'g1' }, { key: 'g2' }] },
      })
      expect(optionsFor(w, 1).map((o) => o.disabled)).toEqual([true, true])
    })

    it('passes current attributes as the model and falls back to empty lists', () => {
      const { w } = mountForm({
        formData: makeForm({ id: 1, userAttributes: undefined, groupAttributes: [{ key: 'g' }] }),
      })
      const maps = w.findAllComponents(MappingItems)
      expect(maps[0].props('modelValue')).toEqual([])
      expect(maps[1].props('modelValue')).toEqual([{ key: 'g' }])
    })

    it('writes mapping changes back through resetForm under the right key', () => {
      const form = makeForm({ id: 1 })
      const { w, resetForm } = mountForm({ formData: form })
      const maps = w.findAllComponents(MappingItems)
      maps[0].vm.$emit('update:modelValue', [{ key: 'a' }])
      expect(resetForm).toHaveBeenLastCalledWith(
        expect.objectContaining({ userAttributes: [{ key: 'a' }] })
      )
      maps[1].vm.$emit('update:modelValue', [{ key: 'b' }])
      expect(resetForm).toHaveBeenLastCalledWith(
        expect.objectContaining({ groupAttributes: [{ key: 'b' }] })
      )
    })
  })
})
