import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))
vi.mock('@utils/id', () => ({ generateId: vi.fn(() => 'g-1') }))

// Lightweight stub so the reference-slot regression test stays fast. The SFC
// must still statically import this path (the fix added the missing import) —
// otherwise the <ReferenceFieldSelector> tag would not resolve to this stub.
vi.mock('../../reference-field-selector.vue', () => ({
  default: {
    name: 'ReferenceFieldSelector',
    template: '<div class="stub-ReferenceFieldSelector" />',
  },
}))

// Stub the placeholder-configure child. Under full mount its setup fires
// getConfigurableKeywordsApi(), and the global @/api mock resolves to undefined
// -> `data.map(...)` rejects as an unhandled error. It is not under test here.
vi.mock('@src/components/placeholder-configure/placeholder-configure-input.vue', () => ({
  default: {
    name: 'PlaceholderConfigureInput',
    template: '<div class="stub-PlaceholderConfigureInput" />',
  },
}))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import TeamActionInput from '../team-action-input.vue'

describe('team-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with default modelValue', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: {}, useEmailContent: false, moduleName: 'request' },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { notifyEmails: ['a@b.com'], groupIds: [1, 2] },
        useEmail: true,
        useTechnicianGroup: true,
        useEmailContent: true,
        useEmailNotificationTemplate: true,
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with all flags off', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: {
        modelValue: {},
        useEmail: false,
        useTechnicianGroup: false,
        useEmailContent: false,
        moduleName: 'request',
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(TeamActionInput, {
      props: { modelValue: {}, useEmailContent: false, moduleName: 'request' },
    })
    w.vm.$emit('update:modelValue', { x: 1 })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ x: 1 }])
  })

  // Regression: the email reference slot renders ReferenceFieldSelector, which
  // was previously referenced in the template without being imported.
  it('renders ReferenceFieldSelector in the email reference slot', () => {
    const w = mountWithPlugins(TeamActionInput, {
      props: {
        modelValue: {
          notifyEmailsValueOriginType: 'reference',
          notifyEmails: '$.ReferenceValueRest.email',
        },
        useEmail: true,
        useEmailContent: false,
        moduleName: 'request',
      },
    })
    expect(w.findComponent({ name: 'ReferenceFieldSelector' }).exists()).toBe(true)
  })

  it('renders the direct slot (not ReferenceFieldSelector) when origin is direct', () => {
    const w = mountWithPlugins(TeamActionInput, {
      props: {
        modelValue: { notifyEmailsValueOriginType: 'direct', notifyEmails: [] },
        useEmail: true,
        useEmailContent: false,
        moduleName: 'request',
      },
    })
    expect(w.findComponent({ name: 'ReferenceFieldSelector' }).exists()).toBe(false)
  })
})
