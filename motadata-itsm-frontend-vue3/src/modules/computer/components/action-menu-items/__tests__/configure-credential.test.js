/**
 * Test type: Component
 * Covers: action-menu-items/configure-credential.vue — drawer open/close, prefill/mask
 * (CRED_001 return-state), and submit payload
 */
import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

import ConfigureCredential from '../configure-credential.vue'

describe('ConfigureCredential', () => {
  function createWrapper(props = {}) {
    return shallowMount(ConfigureCredential, {
      props: { updateApi: vi.fn().mockResolvedValue({}), ...props },
    })
  }

  it('renders without errors', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('drawer is closed by default', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('opens drawer via exposed open()', () => {
    const wrapper = createWrapper()
    wrapper.vm.open()
    expect(wrapper.vm.showDrawer).toBe(true)
  })

  // ── First-time state (CRED_001 §8) — no adminUserName prop given ──
  describe('first-time state (no existing credential)', () => {
    it('opens with both fields blank', () => {
      const wrapper = createWrapper()
      wrapper.vm.open()
      expect(wrapper.vm.formData).toEqual({ adminUserName: '', adminPassword: '' })
    })

    it('requires the password field', () => {
      const wrapper = createWrapper()
      wrapper.vm.open()
      expect(wrapper.vm.passwordRules).toBe('required')
    })

    it('resets stale form data on each open()', () => {
      const wrapper = createWrapper()
      wrapper.vm.formData.adminUserName = 'stale'
      wrapper.vm.open()
      expect(wrapper.vm.formData).toEqual({ adminUserName: '', adminPassword: '' })
    })
  })

  // ── Return state (CRED_001 §9) — adminUserName prop is prefilled ──
  describe('return state (existing credential)', () => {
    it('prefills Username and shows a fixed password mask', () => {
      const wrapper = createWrapper({ adminUserName: 'administrator' })
      wrapper.vm.open()
      expect(wrapper.vm.formData.adminUserName).toBe('administrator')
      expect(wrapper.vm.formData.adminPassword).toMatch(/^•+$/)
    })

    it('password is not required while the mask is untouched', () => {
      const wrapper = createWrapper({ adminUserName: 'administrator' })
      wrapper.vm.open()
      expect(wrapper.vm.passwordRules).toBe('')
    })

    it('clears the mask and requires a value once the password field is focused', () => {
      const wrapper = createWrapper({ adminUserName: 'administrator' })
      wrapper.vm.open()
      wrapper.vm.handlePasswordFocus()
      expect(wrapper.vm.formData.adminPassword).toBe('')
      expect(wrapper.vm.passwordRules).toBe('required')
    })

    it('focusing twice does not re-clear a value the user already typed', () => {
      const wrapper = createWrapper({ adminUserName: 'administrator' })
      wrapper.vm.open()
      wrapper.vm.handlePasswordFocus()
      wrapper.vm.formData.adminPassword = 'NewPass1'
      wrapper.vm.handlePasswordFocus()
      expect(wrapper.vm.formData.adminPassword).toBe('NewPass1')
    })

    it('submits without adminPassword when the mask was never touched (keeps existing password)', async () => {
      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = createWrapper({ adminUserName: 'administrator', updateApi })
      wrapper.vm.open()

      await wrapper.vm.handleSubmit()

      expect(updateApi).toHaveBeenCalledWith({ adminUserName: 'administrator' })
    })

    it('submits the new adminPassword once the user types a replacement', async () => {
      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = createWrapper({ adminUserName: 'administrator', updateApi })
      wrapper.vm.open()
      wrapper.vm.handlePasswordFocus()
      wrapper.vm.formData.adminPassword = 'NewPass1'

      await wrapper.vm.handleSubmit()

      expect(updateApi).toHaveBeenCalledWith({
        adminUserName: 'administrator',
        adminPassword: 'NewPass1',
      })
    })
  })

  it('closes drawer on cancel', () => {
    const wrapper = createWrapper()
    wrapper.vm.open()
    wrapper.vm.handleCancel()
    expect(wrapper.vm.showDrawer).toBe(false)
  })

  it('submits adminUserName and adminPassword via updateApi', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = createWrapper({ updateApi })
    wrapper.vm.open()
    wrapper.vm.formData.adminUserName = 'administrator'
    wrapper.vm.formData.adminPassword = 'S3cret!'

    const result = wrapper.vm.handleSubmit()
    expect(wrapper.vm.processing).toBe(true)
    await result

    expect(updateApi).toHaveBeenCalledWith({
      adminUserName: 'administrator',
      adminPassword: 'S3cret!',
    })
    expect(wrapper.vm.showDrawer).toBe(false)
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('stops processing and keeps drawer state consistent when updateApi rejects', async () => {
    const updateApi = vi.fn().mockRejectedValue(new Error('fail'))
    const wrapper = createWrapper({ updateApi })
    wrapper.vm.open()

    await expect(wrapper.vm.handleSubmit()).rejects.toThrow('fail')
    expect(wrapper.vm.processing).toBe(false)
  })

  it('does not throw and stays idle when no updateApi is provided', async () => {
    const wrapper = createWrapper({ updateApi: undefined })
    wrapper.vm.open()
    await expect(wrapper.vm.handleSubmit()).resolves.toBeUndefined()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('defaults nonMacCount to 0 and shows no warning', () => {
    const wrapper = createWrapper()
    expect(wrapper.props('nonMacCount')).toBe(0)
    expect(wrapper.text()).not.toContain('credential_non_mac_endpoints_skipped_warning')
  })

  it('shows a non-mac warning banner when nonMacCount is greater than 0', () => {
    const wrapper = createWrapper({ nonMacCount: 3 })
    expect(wrapper.text()).toContain('credential_non_mac_endpoints_skipped_warning')
  })
  describe('v-model bindings', () => {
    // The form items live in FlotoDrawerForm's default slot, which the global
    // stub does render — but shallowMount replaces it, so stub it explicitly.
    const mountOpen = (props = {}) => {
      const wrapper = shallowMount(ConfigureCredential, {
        props: { updateApi: vi.fn().mockResolvedValue({}), ...props },
        global: {
          stubs: {
            FlotoDrawerForm: { template: '<div><slot /></div>' },
          },
        },
      })
      wrapper.vm.open()
      return wrapper
    }

    const findFormItem = async (wrapper, id) => {
      await wrapper.vm.$nextTick()
      return wrapper
        .findAllComponents({ name: 'FlotoFormItem' })
        .find((c) => c.attributes('id') === id)
    }

    it('username FlotoFormItem: update:modelValue writes formData.adminUserName and reaches the submit payload', async () => {
      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountOpen({ updateApi })
      const usernameItem = await findFormItem(wrapper, 'admin-username-input')
      await usernameItem.vm.$emit('update:modelValue', 'root')
      expect(wrapper.vm.formData.adminUserName).toBe('root')
      await wrapper.vm.handleSubmit()
      expect(updateApi).toHaveBeenCalledWith(expect.objectContaining({ adminUserName: 'root' }))
    })

    it('password FlotoFormItem: update:modelValue writes formData.adminPassword and reaches the submit payload', async () => {
      const updateApi = vi.fn().mockResolvedValue({})
      const wrapper = mountOpen({ updateApi })
      const passwordItem = await findFormItem(wrapper, 'admin-password-input')
      await passwordItem.vm.$emit('update:modelValue', 's3cret')
      expect(wrapper.vm.formData.adminPassword).toBe('s3cret')
      await wrapper.vm.handleSubmit()
      expect(updateApi).toHaveBeenCalledWith(expect.objectContaining({ adminPassword: 's3cret' }))
    })
  })
})
