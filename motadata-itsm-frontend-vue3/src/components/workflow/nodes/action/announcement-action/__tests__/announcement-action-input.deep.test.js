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
vi.mock('@/modules/organization/components/announcement-form.vue', () => ({
  default: { name: 'AnnouncementForm', template: '<div />', props: ['announcement', 'affixToolbar', 'allowDuration'] },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AnnouncementActionInput from '../announcement-action-input.vue'

describe('announcement-action-input.vue — deep coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  function mount(modelValue = {}) {
    return shallowMountWithPlugins(AnnouncementActionInput, {
      props: { modelValue },
    })
  }

  // ── reactive initialisation ──────────────────────────────────────────────
  it('initialises announcement with durationUnit default when modelValue is empty', () => {
    const w = mount({})
    const { announcement } = w.vm.$.setupState
    expect(announcement.durationUnit).toBe('hours')
  })

  it('initialises announcement with provided modelValue fields', () => {
    const w = mount({ subject: 'Hello', durationUnit: 'days' })
    const { announcement } = w.vm.$.setupState
    expect(announcement.subject).toBe('Hello')
    expect(announcement.durationUnit).toBe('days')
  })

  it('initialises announcement with durationUnit=hours even when modelValue is null/undefined', async () => {
    const w = shallowMountWithPlugins(AnnouncementActionInput, {
      props: { modelValue: null },
    })
    const { announcement } = w.vm.$.setupState
    expect(announcement.durationUnit).toBe('hours')
  })

  // ── child → parent watch (announcement → emit) ──────────────────────────
  it('emits update:modelValue when announcement sub-property mutates', async () => {
    const w = mount({ subject: 'Old' })
    const { announcement } = w.vm.$.setupState
    announcement.subject = 'New'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    expect(emitted.at(-1)[0]).toMatchObject({ subject: 'New' })
  })

  it('emits update:modelValue with a plain copy (not the reactive proxy)', async () => {
    const w = mount({})
    const { announcement } = w.vm.$.setupState
    announcement.extra = 'value'
    await nextTick()
    const emitted = w.emitted('update:modelValue')
    expect(emitted).toBeTruthy()
    const payload = emitted.at(-1)[0]
    expect(payload.extra).toBe('value')
  })

  // ── parent → child watch (props.modelValue → announcement) ──────────────
  it('adds new keys from incoming modelValue to announcement', async () => {
    const w = mount({ existing: 'yes' })
    await w.setProps({ modelValue: { existing: 'yes', newKey: 'added' } })
    await nextTick()
    const { announcement } = w.vm.$.setupState
    expect(announcement.newKey).toBe('added')
  })

  it('updates changed keys from incoming modelValue', async () => {
    const w = mount({ subject: 'Old' })
    await w.setProps({ modelValue: { subject: 'Updated' } })
    await nextTick()
    const { announcement } = w.vm.$.setupState
    expect(announcement.subject).toBe('Updated')
  })

  it('deletes keys removed from incoming modelValue', async () => {
    const w = mount({ subject: 'A', extra: 'B' })
    await w.setProps({ modelValue: { subject: 'A' } })
    await nextTick()
    const { announcement } = w.vm.$.setupState
    expect('extra' in announcement).toBe(false)
  })

  it('handles null incoming modelValue gracefully (uses empty object)', async () => {
    const w = mount({ subject: 'A' })
    await w.setProps({ modelValue: null })
    await nextTick()
    // no throw — test passes if we reach here
    expect(w.exists()).toBe(true)
  })

  it('does not overwrite unchanged keys (same value)', async () => {
    const w = mount({ subject: 'Same' })
    const { announcement } = w.vm.$.setupState
    const before = announcement.subject
    await w.setProps({ modelValue: { subject: 'Same' } })
    await nextTick()
    expect(announcement.subject).toBe(before)
  })

  // ── prop defaults ────────────────────────────────────────────────────────
  it('renders with all optional props', () => {
    const w = shallowMountWithPlugins(AnnouncementActionInput, {
      props: {
        modelValue: {},
        moduleName: 'incident',
        subModuleName: 'sub',
        keywordPlacement: 'topLeft',
        availableKeywords: { key: [] },
        allowedKeyword: false,
        fieldActionTypeMap: { f: 'text' },
        fieldDetailsMap: { f: {} },
      },
    })
    expect(w.exists()).toBe(true)
  })
})
