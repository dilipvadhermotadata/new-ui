import { vi, describe, it, expect, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('moment', () => {
  const m = vi.fn(() => ({
    subtract: vi.fn().mockReturnThis(),
    startOf: vi.fn().mockReturnThis(),
    unix: vi.fn(() => 1000),
  }))
  m.fn = {}
  return { default: m }
})

import { shallowMount } from '@vue/test-utils'
import ImportLdapUserBtn from '../import-ldap-user-btn.vue'

describe('ImportLdapUserBtn', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(ImportLdapUserBtn)
    expect(wrapper.exists()).toBe(true)
  })

  it('emits trigger event when triggerAction is called', async () => {
    const wrapper = shallowMount(ImportLdapUserBtn)
    await wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('emits done event on handleConfirmAction when no handleImportUser prop', async () => {
    const wrapper = shallowMount(ImportLdapUserBtn)
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('calls handleImportUser prop and emits done when prop is provided', async () => {
    const handleImportUser = vi.fn(() => Promise.resolve())
    const wrapper = shallowMount(ImportLdapUserBtn, {
      props: { handleImportUser },
    })
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(handleImportUser).toHaveBeenCalled()
  })

  it('sets processing to true while handleImportUser is pending', async () => {
    let resolve
    const handleImportUser = vi.fn(
      () =>
        new Promise((r) => {
          resolve = r
        })
    )
    const wrapper = shallowMount(ImportLdapUserBtn, {
      props: { handleImportUser },
    })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolve()
  })
})
