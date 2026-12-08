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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CreateTicketActionInput from '../create-ticket-action-input.vue'

function mount(modelValue = {}, extraProps = {}) {
  return shallowMountWithPlugins(CreateTicketActionInput, {
    props: { modelValue, ...extraProps },
  })
}

describe('create-ticket-action-input.vue — deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  // ── mounting ──────────────────────────────────────────────────────────────
  it('mounts with empty modelValue', () => {
    const w = mount()
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = mount({
      ticketType: 'incident',
      title: 'My Title',
      description: 'Desc',
      priority: 'high',
      categoryId: 5,
      assigneeId: 10,
      dueDate: '2025-01-01',
      tags: ['a'],
      watcherIds: [1, 2],
      customFields: { cf1: 'value' },
    })
    expect(w.exists()).toBe(true)
  })

  // ── formData reactive initialisation ────────────────────────────────────
  it('initialises formData with modelValue fields', () => {
    const w = mount({ ticketType: 'problem', priority: 'urgent' })
    const { formData } = w.vm.$.setupState
    expect(formData.ticketType).toBe('problem')
    expect(formData.priority).toBe('urgent')
  })

  it('initialises formData with default priority=medium when not provided', () => {
    const w = mount({})
    expect(w.vm.$.setupState.formData.priority).toBe('medium')
  })

  // ── computed ticketTypeOptions ────────────────────────────────────────────
  it('ticketTypeOptions returns 4 options', () => {
    const w = mount()
    const opts = w.vm.$.setupState.ticketTypeOptions
    expect(opts).toHaveLength(4)
    expect(opts.map((o) => o.value)).toEqual(['incident', 'problem', 'change', 'service'])
  })

  // ── computed priorityOptions ──────────────────────────────────────────────
  it('priorityOptions returns 4 options', () => {
    const w = mount()
    const opts = w.vm.$.setupState.priorityOptions
    expect(opts).toHaveLength(4)
    expect(opts.map((o) => o.value)).toEqual(['low', 'medium', 'high', 'urgent'])
  })

  // ── watch formData → emit update:modelValue ──────────────────────────────
  it('emits update:modelValue when formData changes', async () => {
    const w = mount({ ticketType: 'incident' })
    w.vm.$.setupState.formData.title = 'New Title'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toMatchObject({ title: 'New Title' })
  })

  it('emits a plain copy of formData (not reactive proxy)', async () => {
    const w = mount({})
    w.vm.$.setupState.formData.priority = 'low'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0].priority).toBe('low')
  })

  // ── watch props.modelValue → formData ────────────────────────────────────
  it('updates formData when modelValue prop changes', async () => {
    const w = mount({ ticketType: 'incident' })
    await w.setProps({ modelValue: { ticketType: 'change', priority: 'high' } })
    await nextTick()
    expect(w.vm.$.setupState.formData.ticketType).toBe('change')
    expect(w.vm.$.setupState.formData.priority).toBe('high')
  })

  // ── handleTicketTypeChange ────────────────────────────────────────────────
  it('handleTicketTypeChange resets categoryId and customFields', () => {
    const w = mount({ ticketType: 'incident', categoryId: 5 })
    w.vm.$.setupState.formData.categoryId = 5
    w.vm.$.setupState.formData.customFields = { cf1: 'val' }
    w.vm.$.setupState.handleTicketTypeChange()
    expect(w.vm.$.setupState.formData.categoryId).toBeNull()
    expect(w.vm.$.setupState.formData.customFields).toEqual({})
  })

  // ── showLabels prop ───────────────────────────────────────────────────────
  it('renders with showLabels=true', () => {
    const w = mount({}, { showLabels: true })
    expect(w.exists()).toBe(true)
  })

  // ── all optional props ────────────────────────────────────────────────────
  it('renders with all optional props', () => {
    const w = mount({}, {
      showLabels: true,
      availableKeywords: [{ keyword: 'kw' }],
      moduleName: 'incident',
      subModuleName: 'sub',
      keywordPlacement: 'topRight',
      fieldActionTypeMap: { f1: 'text' },
      fieldDetailsMap: { f1: { label: 'F1' } },
    })
    expect(w.exists()).toBe(true)
  })
})
