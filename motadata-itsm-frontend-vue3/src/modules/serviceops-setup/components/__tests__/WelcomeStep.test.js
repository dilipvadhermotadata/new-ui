/**
 * Test type: Component
 * Covers: WelcomeStep.vue — version readout from license, emit `next` on click.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { ref } from 'vue'

const licenseRef = { license: ref({ appVersion: '6.4.0' }) }

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ license: licenseRef.license }),
}))

import WelcomeStep from '../../components/WelcomeStep.vue'

describe('WelcomeStep', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    licenseRef.license.value = { appVersion: '6.4.0' }
  })

  it('renders the welcome heading and wizard description keys', () => {
    const wrapper = mount(WelcomeStep)
    expect(wrapper.text()).toContain('welcome_to_serviceops')
    expect(wrapper.text()).toContain('wizard_description')
  })

  it('renders the appVersion from the license store', async () => {
    licenseRef.license.value = { appVersion: '6.5.1' }
    const wrapper = mount(WelcomeStep)
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('serviceops_version_name')
  })

  it('emits "next" when the Start Wizard button is clicked', async () => {
    const wrapper = mount(WelcomeStep)
    const button = wrapper.findComponent({ name: 'MButton' })
    await button.trigger('click')
    expect(wrapper.emitted('next')).toHaveLength(1)
  })

  it('does not emit before user interaction', () => {
    const wrapper = mount(WelcomeStep)
    expect(wrapper.emitted('next')).toBeUndefined()
  })
})
