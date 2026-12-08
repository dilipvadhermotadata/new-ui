import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const changeStatus = [
  { id: 1, name: 'Requested', text: 'submitted: Requested', stage: 'submitted' },
  { id: 2, name: 'Rejected', text: 'implementation: Rejected', stage: 'implementation' },
]

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    changeStatus: { value: changeStatus },
    requestStatus: { value: [{ id: 5, name: 'Open', text: 'Open' }] },
  }),
}))

import HeaderV2 from '@/modules/ticket/components/detail/header-v2.vue'

const findPicker = (wrapper) => wrapper.findComponent({ name: 'FlotoStatusPicker' })

const mount = (props = {}) =>
  shallowMount(HeaderV2, {
    props: {
      resource: { id: 1, statusId: 1, subject: 's', name: 'CHG-1' },
      moduleName: 'change',
      updateApi: vi.fn(),
      ...props,
    },
    global: {
      stubs: {
        // shallowMount would stub DetailHeaderV2 without rendering its slots,
        // and the status picker lives in its #actions slot.
        DetailHeaderV2: {
          name: 'DetailHeaderV2',
          template: '<div><slot name="title-append" /><slot name="actions" /></div>',
        },
        FlotoStatusPicker: { name: 'FlotoStatusPicker', template: '<div />' },
      },
    },
  })

describe('ticket header-v2 — status picker', () => {
  it('scopes change statuses to the stage the record is in', () => {
    const picker = findPicker(mount({ changeStage: 'submitted' }))
    expect(picker.vm.$attrs.stage).toBe('submitted')
    // The stage heading replaces the search box for the scoped list.
    expect(picker.vm.$attrs.searchable).toBe(false)
  })

  it('leaves stageless modules on the flat searchable list', () => {
    const picker = findPicker(
      mount({ moduleName: 'request', resource: { id: 1, statusId: 5, subject: 's', name: 'R-1' } })
    )
    expect(picker.vm.$attrs.stage).toBeUndefined()
    expect(picker.vm.$attrs.searchable).toBe(true)
  })

  it('locks the picker while a stage status is rejected — Back to Planning is the only move', () => {
    const picker = findPicker(
      mount({
        changeStage: 'implementation',
        resource: { id: 1, statusId: 2, prevStatusId: 2, subject: 's', name: 'CHG-1' },
      })
    )
    expect(picker.vm.$attrs.disabled).toBe(true)
  })
})
