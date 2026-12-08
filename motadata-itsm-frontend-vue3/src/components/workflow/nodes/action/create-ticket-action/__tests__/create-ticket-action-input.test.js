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

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import CreateTicketActionInput from '../create-ticket-action-input.vue'

describe('create-ticket-action-input.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts with required modelValue', () => {
    const w = shallowMountWithPlugins(CreateTicketActionInput, {
      props: { modelValue: {} },
    })
    expect(w.exists()).toBe(true)
  })

  it('mounts with full modelValue', () => {
    const w = shallowMountWithPlugins(CreateTicketActionInput, {
      props: {
        modelValue: {
          ticketType: 'incident',
          title: 'Title',
          description: 'Desc',
          categoryId: 1,
        },
        showLabels: true,
        availableKeywords: [{ keyword: 'k1' }],
        moduleName: 'request',
        subModuleName: 'sub',
        keywordPlacement: 'top',
        fieldActionTypeMap: { x: 'a' },
        fieldDetailsMap: { x: 'b' },
      },
    })
    expect(w.exists()).toBe(true)
  })

  it('emits update:modelValue', () => {
    const w = shallowMountWithPlugins(CreateTicketActionInput, {
      props: { modelValue: {} },
    })
    w.vm.$emit('update:modelValue', { title: 'X' })
    expect(w.emitted('update:modelValue').at(-1)).toEqual([{ title: 'X' }])
  })
})
