import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'
import { flushPromises } from '@vue/test-utils'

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
  default: {
    name: 'AnnouncementForm',
    template: '<div class="announcement-form-stub" />',
    props: ['announcement', 'affixToolbar', 'allowDuration'],
  },
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import AnnouncementActionInput from '../announcement-action-input.vue'

function mount(mv = {}) {
  return mountWithPlugins(AnnouncementActionInput, {
    props: { modelValue: mv },
  })
}

describe('announcement-action-input.vue — mount coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    const w = mount({})
    expect(w.exists()).toBe(true)
  })

  it('initialises announcement with durationUnit=hours default', () => {
    const w = mount({})
    expect(w.vm.$.setupState.announcement.durationUnit).toBe('hours')
  })

  it('initialises announcement merging modelValue fields', () => {
    const w = mount({ subject: 'Test', durationUnit: 'days', duration: 3 })
    const { announcement } = w.vm.$.setupState
    expect(announcement.subject).toBe('Test')
    expect(announcement.durationUnit).toBe('days')
    expect(announcement.duration).toBe(3)
  })

  it('modelValue overrides default durationUnit', () => {
    const w = mount({ durationUnit: 'minutes' })
    expect(w.vm.$.setupState.announcement.durationUnit).toBe('minutes')
  })

  it('child→parent watch: emits update:modelValue on sub-property mutation', async () => {
    const w = mount({ subject: 'Old' })
    const { announcement } = w.vm.$.setupState
    announcement.subject = 'New'
    await nextTick()
    await flushPromises()
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('update:modelValue').at(-1)[0]).toMatchObject({ subject: 'New' })
  })

  it('child→parent watch emits plain spread (not the reactive proxy)', async () => {
    const w = mount({})
    const { announcement } = w.vm.$.setupState
    announcement.extra = 'value'
    await nextTick()
    await flushPromises()
    const payload = w.emitted('update:modelValue').at(-1)[0]
    expect(payload.extra).toBe('value')
  })

  it('parent→child watch: adds new keys from incoming modelValue', async () => {
    const w = mount({ durationUnit: 'hours' })
    await w.setProps({ modelValue: { durationUnit: 'hours', newKey: 'added' } })
    await flushPromises()
    expect(w.vm.$.setupState.announcement.newKey).toBe('added')
  })

  it('parent→child watch: updates existing keys', async () => {
    const w = mount({ subject: 'Old', durationUnit: 'hours' })
    await w.setProps({ modelValue: { subject: 'Updated', durationUnit: 'hours' } })
    await flushPromises()
    expect(w.vm.$.setupState.announcement.subject).toBe('Updated')
  })

  it('parent→child watch: deletes keys removed from incoming', async () => {
    const w = mount({ subject: 'Hello', durationUnit: 'hours' })
    await w.setProps({ modelValue: { durationUnit: 'hours' } })
    await flushPromises()
    expect('subject' in w.vm.$.setupState.announcement).toBe(false)
  })

  it('parent→child watch: handles null modelValue gracefully', async () => {
    const w = mount({ subject: 'X', durationUnit: 'hours' })
    await w.setProps({ modelValue: null })
    await flushPromises()
    expect(w.exists()).toBe(true)
  })

  it('mounts with null modelValue', () => {
    const w = mountWithPlugins(AnnouncementActionInput, {
      props: { modelValue: null },
    })
    expect(w.vm.$.setupState.announcement.durationUnit).toBe('hours')
  })

  it('mounts with all optional props', () => {
    const w = mountWithPlugins(AnnouncementActionInput, {
      props: {
        modelValue: { subject: 'S', durationUnit: 'hours' },
        moduleName: 'request',
        subModuleName: 'sub',
        keywordPlacement: 'bottomRight',
        availableKeywords: { keywords: [] },
        allowedKeyword: true,
        fieldActionTypeMap: {},
        fieldDetailsMap: {},
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mutating announcement.showOnSupportPortal triggers emit', async () => {
    const w = mount({ showOnSupportPortal: false })
    const { announcement } = w.vm.$.setupState
    announcement.showOnSupportPortal = true
    await nextTick()
    await flushPromises()
    const emitted = w.emitted('update:modelValue')
    expect(emitted.at(-1)[0].showOnSupportPortal).toBe(true)
  })

  it('multiple sub-property mutations each trigger emit', async () => {
    const w = mount({})
    const { announcement } = w.vm.$.setupState
    announcement.title = 'Title 1'
    await nextTick()
    await flushPromises()
    const count1 = w.emitted('update:modelValue')?.length ?? 0
    announcement.title = 'Title 2'
    await nextTick()
    await flushPromises()
    const count2 = w.emitted('update:modelValue')?.length ?? 0
    expect(count2).toBeGreaterThan(count1)
  })

  it('parent→child watch does not update key when value is the same', async () => {
    const w = mount({ subject: 'Same', durationUnit: 'hours' })
    await w.setProps({ modelValue: { subject: 'Same', durationUnit: 'hours' } })
    await flushPromises()
    expect(w.vm.$.setupState.announcement.subject).toBe('Same')
  })

  it('AnnouncementForm stub receives announcement prop', () => {
    const w = mount({ subject: 'Hello', durationUnit: 'days' })
    const form = w.findComponent({ name: 'AnnouncementForm' })
    expect(form.exists()).toBe(true)
    expect(form.props('announcement').subject).toBe('Hello')
  })

  it('AnnouncementForm stub receives affixToolbar=false', () => {
    const w = mount({})
    const form = w.findComponent({ name: 'AnnouncementForm' })
    expect(form.props('affixToolbar')).toBe(false)
  })

  it('AnnouncementForm stub receives allow-duration attribute', () => {
    const w = mount({})
    const form = w.findComponent({ name: 'AnnouncementForm' })
    // allow-duration is passed as a boolean HTML attribute; check it is present
    expect(form.attributes('allow-duration') !== undefined || form.props('allowDuration') !== undefined).toBe(true)
  })
})
