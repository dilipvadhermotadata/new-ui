import { describe, it, expect, vi, beforeEach, nextTick } from 'vitest'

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
  default: { template: '<div />', name: 'AnnouncementForm' },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AnnouncementActionInput from '../announcement-action-input.vue'

function mount(modelValue = {}, extraProps = {}) {
  return shallowMountWithPlugins(AnnouncementActionInput, {
    props: { modelValue, ...extraProps },
  })
}

describe('announcement-action-input.vue — ultimate coverage', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with empty modelValue', () => {
    expect(mount().exists()).toBe(true)
  })

  it('mounts with full announcement data', () => {
    const w = mount({
      title: 'My Announcement',
      durationUnit: 'days',
      duration: 3,
      showOnSupportPortal: true,
      content: 'Hello world',
    })
    expect(w.exists()).toBe(true)
  })

  it('initializes announcement with durationUnit=hours by default', () => {
    const w = mount({})
    expect(w.vm.$.setupState.announcement.durationUnit).toBe('hours')
  })

  it('initializes announcement with provided durationUnit', () => {
    const w = mount({ durationUnit: 'days' })
    expect(w.vm.$.setupState.announcement.durationUnit).toBe('days')
  })

  it('mounts with allowedKeyword=false', () => {
    const w = mount({}, { allowedKeyword: false })
    expect(w.exists()).toBe(true)
  })

  it('mounts with all optional props', () => {
    const w = mount({}, {
      moduleName: 'request',
      subModuleName: 'sub',
      keywordPlacement: 'topRight',
      availableKeywords: { keywords: [] },
      allowedKeyword: true,
      fieldActionTypeMap: {},
      fieldDetailsMap: {},
    })
    expect(w.exists()).toBe(true)
  })

})
