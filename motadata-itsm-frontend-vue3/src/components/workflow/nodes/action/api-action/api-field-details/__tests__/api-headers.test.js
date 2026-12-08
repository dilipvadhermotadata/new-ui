import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

// ─── Module mocks (hoisted before imports) ─────────────────────────────────

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))

// Mirror the real useI18n contract ({ t, tc, __t, ___t, __tc }) — api-headers.vue
// destructures __tc, and a mock missing it throws "$setup.__tc is not a function"
// as soon as the SelectorCombo reference slot renders.
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    ___t: (k) => k,
    __tc: (k) => k,
  }),
}))

// Stub MultipleFormItems to render default slot for each item
vi.mock('@components/multiple-form-item.vue', () => ({
  default: {
    name: 'MultipleFormItems',
    props: ['modelValue', 'buttonSize', 'showIcon', 'addBtnText'],
    emits: ['update:modelValue'],
    setup(props, { emit }) {
      return {
        addItem: () =>
          emit('update:modelValue', [
            ...(props.modelValue || []),
            { guid: 'new', key: '', value: '' },
          ]),
      }
    },
    template: `
      <div class="stub-MultipleFormItems">
        <template v-for="(item, i) in (modelValue || [])" :key="item.guid || i">
          <slot :item="item" :remove="() => {}" />
        </template>
        <slot name="add-item" :add="addItem" />
      </div>
    `,
  },
}))

// Stub SelectorCombo — exposes helpers to trigger emits from tests
vi.mock('@components/workflow/nodes/selector-combo.vue', () => ({
  default: {
    name: 'SelectorCombo',
    props: ['modelValue', 'valueOriginType', 'hiddenTypes'],
    emits: ['update:modelValue', 'update:valueOriginType'],
    setup(_, { emit }) {
      return {
        triggerValueChange: (v) => emit('update:modelValue', v),
        triggerTypeChange: (v) => emit('update:valueOriginType', v),
      }
    },
    template: `<div class="stub-SelectorCombo"><slot name="direct" /><slot name="reference" /></div>`,
  },
}))

// Stub ReferenceFieldSelector — exposes helper to trigger change from tests
vi.mock('@components/workflow/nodes/reference-field-selector.vue', () => ({
  default: {
    name: 'ReferenceFieldSelector',
    props: ['modelValue', 'valueType', 'placeholder'],
    emits: ['change'],
    setup(_, { emit }) {
      return {
        triggerChange: (v) => emit('change', v),
      }
    },
    template: `<div class="stub-ReferenceFieldSelector" />`,
  },
}))

// ─── Imports (after mocks) ──────────────────────────────────────────────────

import { mountWithPlugins } from '@/tests/helpers/mount-helper.js'
import ApiHeaders from '../api-headers.vue'

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeHeader(key, value, valueOriginType) {
  return {
    guid: `guid-${key}`,
    key,
    value,
    ...(valueOriginType !== undefined ? { valueOriginType } : {}),
  }
}

function mountComponent(modelValue = []) {
  return mountWithPlugins(ApiHeaders, { props: { modelValue } })
}

// ─── Tests ──────────────────────────────────────────────────────────────────

describe('ApiHeaders', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts without errors with empty headers', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders a SelectorCombo for each header row', () => {
    const wrapper = mountComponent([
      makeHeader('Content-Type', 'application/json'),
      makeHeader('Authorization', 'Bearer token'),
    ])
    expect(wrapper.findAllComponents({ name: 'SelectorCombo' })).toHaveLength(2)
  })

  it('renders a ReferenceFieldSelector inside each header row', () => {
    const wrapper = mountComponent([makeHeader('X-Header', '')])
    expect(wrapper.findComponent({ name: 'ReferenceFieldSelector' }).exists()).toBe(true)
  })

  // ── inferOriginType: backward-compat for items without valueOriginType ──

  describe('inferOriginType — direct mode (backward compat)', () => {
    it('defaults to value-origin-type="direct" for a plain string value', () => {
      const wrapper = mountComponent([makeHeader('Content-Type', 'application/json')])
      const combo = wrapper.findComponent({ name: 'SelectorCombo' })
      expect(combo.props('valueOriginType')).toBe('direct')
    })

    it('defaults to value-origin-type="direct" for an empty value', () => {
      const wrapper = mountComponent([makeHeader('X-Key', '')])
      const combo = wrapper.findComponent({ name: 'SelectorCombo' })
      expect(combo.props('valueOriginType')).toBe('direct')
    })
  })

  describe('inferOriginType — reference mode (backward compat)', () => {
    it('infers value-origin-type="reference" for $.ReferenceValueRest value', () => {
      const wrapper = mountComponent([makeHeader('X-ID', '$.ReferenceValueRest.{{node1.id}}')])
      const combo = wrapper.findComponent({ name: 'SelectorCombo' })
      expect(combo.props('valueOriginType')).toBe('reference')
    })

    it('infers value-origin-type="reference" for any value containing "$."', () => {
      const wrapper = mountComponent([makeHeader('X-Ref', '$.other.path')])
      const combo = wrapper.findComponent({ name: 'SelectorCombo' })
      expect(combo.props('valueOriginType')).toBe('reference')
    })
  })

  // ── Stored valueOriginType takes precedence over inference ──

  describe('stored valueOriginType', () => {
    it('uses stored "direct" type', () => {
      const wrapper = mountComponent([makeHeader('X-Key', 'text', 'direct')])
      const combo = wrapper.findComponent({ name: 'SelectorCombo' })
      expect(combo.props('valueOriginType')).toBe('direct')
    })

    it('uses stored "reference" type', () => {
      const wrapper = mountComponent([
        makeHeader('X-ID', '$.ReferenceValueRest.{{node.id}}', 'reference'),
      ])
      const combo = wrapper.findComponent({ name: 'SelectorCombo' })
      expect(combo.props('valueOriginType')).toBe('reference')
    })
  })

  // ── SelectorCombo configuration ──

  describe('SelectorCombo props', () => {
    it('passes current item value as model-value', () => {
      const wrapper = mountComponent([makeHeader('X-Key', 'my-value')])
      const combo = wrapper.findComponent({ name: 'SelectorCombo' })
      expect(combo.props('modelValue')).toBe('my-value')
    })

    it('passes hidden-types=["expression"] to suppress the expression option', () => {
      const wrapper = mountComponent([makeHeader('X-Key', '')])
      const combo = wrapper.findComponent({ name: 'SelectorCombo' })
      expect(combo.props('hiddenTypes')).toEqual(['expression'])
    })
  })

  // ── ReferenceFieldSelector configuration ──

  describe('ReferenceFieldSelector props', () => {
    it('passes value-type="string" for reference field resolution', () => {
      const wrapper = mountComponent([makeHeader('X-Key', '')])
      const refSel = wrapper.findComponent({ name: 'ReferenceFieldSelector' })
      expect(refSel.attributes('value-type')).toBe('string')
    })
  })

  // ── Event handling ──

  describe('event handling', () => {
    it('updates item.value when ReferenceFieldSelector emits change', async () => {
      const header = makeHeader('X-Key', '')
      const wrapper = mountComponent([header])
      const refSel = wrapper.findComponent({ name: 'ReferenceFieldSelector' })
      refSel.vm.$emit('change', '$.ReferenceValueRest.{{node1.fieldA}}')
      await nextTick()
      expect(header.value).toBe('$.ReferenceValueRest.{{node1.fieldA}}')
    })

    it('updates item.valueOriginType when SelectorCombo emits update:valueOriginType', async () => {
      const header = makeHeader('X-Key', 'plain')
      const wrapper = mountComponent([header])
      const combo = wrapper.findComponent({ name: 'SelectorCombo' })
      combo.vm.triggerTypeChange('reference')
      await nextTick()
      expect(header.valueOriginType).toBe('reference')
    })

    it('updates item.value when SelectorCombo emits update:modelValue (type switch resets value)', async () => {
      const header = makeHeader('X-Key', 'old-value')
      const wrapper = mountComponent([header])
      const combo = wrapper.findComponent({ name: 'SelectorCombo' })
      combo.vm.triggerValueChange('')
      await nextTick()
      expect(header.value).toBe('')
    })
  })
})
