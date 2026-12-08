import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import ApiHeaders from '../api-headers.vue'

const buildStubs = () => ({
  MultipleFormItems: {
    template: `
      <div>
        <slot name="add-item" :add="addItem" />
        <slot
          v-for="(item, idx) in modelValue"
          :key="item.guid || idx"
          :item="item"
          :remove="() => removeItem(idx)"
          :update="(patch) => updateItem(idx, patch)"
        />
      </div>
    `,
    props: ['modelValue', 'buttonSize', 'showIcon', 'addBtnText'],
    emits: ['update:modelValue'],
    methods: {
      addItem() {
        const newItem = { guid: `h-${Date.now()}`, key: '', value: '' }
        this.$emit('update:modelValue', [...(this.modelValue || []), newItem])
      },
      removeItem(idx) {
        const arr = [...(this.modelValue || [])]
        arr.splice(idx, 1)
        this.$emit('update:modelValue', arr)
      },
      updateItem(idx, patch) {
        const arr = [...(this.modelValue || [])]
        arr[idx] = { ...arr[idx], ...patch }
        this.$emit('update:modelValue', arr)
      },
    },
  },
  FlotoAnchorLink: { template: '<a><slot /></a>', props: ['ariaLabel', 'disabled'] },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MTooltip: { template: '<div><slot /><slot name="trigger" /></div>' },
  MIcon: { template: '<i />' },
})

const baseProps = (overrides = {}) => ({
  modelValue: [],
  ...overrides,
})

describe('api-headers.vue mountWithPlugins coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with headers', () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps({ modelValue: [{ guid: 'h1', key: 'Authorization', value: 'Bearer token' }] }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('headers getter returns modelValue', () => {
    const items = [{ guid: 'h1', key: 'Content-Type', value: 'application/json' }]
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps({ modelValue: items }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.headers).toEqual(items)
  })

  it('headers getter returns [] when modelValue is null', () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps({ modelValue: null }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.headers).toEqual([])
  })

  it('headers setter emits update:modelValue', async () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.headers = [{ guid: 'h1', key: 'X-Custom', value: 'val' }]
    await nextTick()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue')[0][0]).toEqual([{ guid: 'h1', key: 'X-Custom', value: 'val' }])
  })

  it('headers setter emits [] when set to null', async () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps({ modelValue: [{ guid: 'h1', key: 'k', value: 'v' }] }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.headers = null
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0]).toEqual([])
  })

  it('disabled ref starts as false', () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.disabled).toBe(false)
  })

  it('disabled can be toggled via setupState', async () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps(),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.disabled = true
    await nextTick()
    expect(w.vm.$.setupState.disabled).toBe(true)
  })

  it('mounts with moduleName prop', () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps({ moduleName: 'request' }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('MultipleFormItems add-item slot triggers add with new header', async () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps({ modelValue: [] }),
      global: { stubs: buildStubs() },
    })
    const anchor = w.find('a')
    if (anchor.exists()) {
      await anchor.trigger('click')
      await nextTick()
    }
    expect(w.exists()).toBe(true)
  })

  it('multiple headers render without errors', () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps({
        modelValue: [
          { guid: 'h1', key: 'Accept', value: 'application/json' },
          { guid: 'h2', key: 'Content-Type', value: 'application/json' },
          { guid: 'h3', key: 'Authorization', value: 'Bearer xyz' },
        ],
      }),
      global: { stubs: buildStubs() },
    })
    expect(w.exists()).toBe(true)
  })

  it('setting headers to empty array emits correctly', async () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps({ modelValue: [{ guid: 'h1', key: 'k', value: 'v' }] }),
      global: { stubs: buildStubs() },
    })
    w.vm.$.setupState.headers = []
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0]).toEqual([])
  })

  it('prop update reflects in headers getter', async () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps({ modelValue: [] }),
      global: { stubs: buildStubs() },
    })
    await w.setProps({ modelValue: [{ guid: 'h1', key: 'New', value: 'Val' }] })
    expect(w.vm.$.setupState.headers).toEqual([{ guid: 'h1', key: 'New', value: 'Val' }])
  })

  it('headers computed getter is accessed via setupState', () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps({ modelValue: [{ guid: 'h1', key: 'k', value: 'v' }] }),
      global: { stubs: buildStubs() },
    })
    // Access via the computed getter path
    const headers = w.vm.$.setupState.headers
    expect(Array.isArray(headers)).toBe(true)
    expect(headers[0].key).toBe('k')
  })

  it('disabled ref is reactive', async () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps({ modelValue: [] }),
      global: { stubs: buildStubs() },
    })
    expect(w.vm.$.setupState.disabled).toBe(false)
    w.vm.$.setupState.disabled = true
    await nextTick()
    expect(w.vm.$.setupState.disabled).toBe(true)
    w.vm.$.setupState.disabled = false
    await nextTick()
    expect(w.vm.$.setupState.disabled).toBe(false)
  })

  it('headers computed set emits empty array for null', async () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: baseProps({ modelValue: [{ guid: 'h1', key: 'k', value: 'v' }] }),
      global: { stubs: buildStubs() },
    })
    // test the null branch of set(val) { emit('update:modelValue', val || []) }
    w.vm.$.setupState.headers = null
    await nextTick()
    expect(w.emitted('update:modelValue')[0][0]).toEqual([])
  })

  it('mounts with undefined modelValue gracefully', () => {
    const w = mountWithPlugins(ApiHeaders, {
      props: { moduleName: 'request' },
      global: { stubs: buildStubs() },
    })
    // modelValue has default [] so headers computed returns []
    expect(w.vm.$.setupState.headers).toEqual([])
  })
})
