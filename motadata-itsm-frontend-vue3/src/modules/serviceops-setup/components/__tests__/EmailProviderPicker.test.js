/**
 * Test type: Component
 * Covers: EmailProviderPicker.vue — Microsoft 365 (Graph) / Exchange Web Services /
 * Other tiles, active class derived from provider + connect type, disabled blocks
 * click, emits update:modelValue + update:connectType + change.
 * Regression: Bug 46614 — Graph API option was missing from onboarding.
 */
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'

import EmailProviderPicker from '../../components/EmailProviderPicker.vue'

const tilesOf = (wrapper) => wrapper.findAll('.email-provider-item')

describe('EmailProviderPicker', () => {
  it('renders three provider tiles: Microsoft 365, Exchange Web Services, Other', () => {
    const wrapper = mount(EmailProviderPicker, {
      props: { modelValue: 'outlook', connectType: 'graph' },
    })
    const tiles = tilesOf(wrapper)
    expect(tiles).toHaveLength(3)
    expect(tiles[0].text()).toContain('sign_in_with_microsoft_365')
    expect(tiles[1].text()).toContain('sign_in_with_exchange_web_services')
  })

  it('marks the Microsoft 365 tile active for outlook + graph', () => {
    const wrapper = mount(EmailProviderPicker, {
      props: { modelValue: 'outlook', connectType: 'graph' },
    })
    const tiles = tilesOf(wrapper)
    expect(tiles[0].classes()).toContain('active')
    expect(tiles[1].classes()).not.toContain('active')
    expect(tiles[2].classes()).not.toContain('active')
  })

  it('marks the Exchange Web Services tile active for outlook + ews', () => {
    const wrapper = mount(EmailProviderPicker, {
      props: { modelValue: 'outlook', connectType: 'ews' },
    })
    const tiles = tilesOf(wrapper)
    expect(tiles[0].classes()).not.toContain('active')
    expect(tiles[1].classes()).toContain('active')
  })

  it('defaults to the Microsoft 365 tile when no connect type is supplied', () => {
    const wrapper = mount(EmailProviderPicker, { props: { modelValue: 'outlook' } })
    expect(tilesOf(wrapper)[0].classes()).toContain('active')
  })

  it('marks the other tile active when modelValue is "other"', () => {
    const wrapper = mount(EmailProviderPicker, {
      props: { modelValue: 'other' },
    })
    const tiles = tilesOf(wrapper)
    expect(tiles[0].classes()).not.toContain('active')
    expect(tiles[1].classes()).not.toContain('active')
    expect(tiles[2].classes()).toContain('active')
  })

  it('emits outlook + graph when the Microsoft 365 tile is clicked', async () => {
    const wrapper = mount(EmailProviderPicker, {
      props: { modelValue: 'other' },
    })
    await tilesOf(wrapper)[0].trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['outlook']])
    expect(wrapper.emitted('update:connectType')).toEqual([['graph']])
    expect(wrapper.emitted('change')).toEqual([['outlook', 'graph']])
  })

  it('emits outlook + ews when the Exchange Web Services tile is clicked', async () => {
    const wrapper = mount(EmailProviderPicker, {
      props: { modelValue: 'outlook', connectType: 'graph' },
    })
    await tilesOf(wrapper)[1].trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['outlook']])
    expect(wrapper.emitted('update:connectType')).toEqual([['ews']])
    expect(wrapper.emitted('change')).toEqual([['outlook', 'ews']])
  })

  it('emits other with a null connect type when the Other tile is clicked', async () => {
    const wrapper = mount(EmailProviderPicker, {
      props: { modelValue: 'outlook' },
    })
    await tilesOf(wrapper)[2].trigger('click')

    expect(wrapper.emitted('update:modelValue')).toEqual([['other']])
    expect(wrapper.emitted('update:connectType')).toEqual([[null]])
    expect(wrapper.emitted('change')).toEqual([['other', null]])
  })

  it('does not emit when disabled', async () => {
    const wrapper = mount(EmailProviderPicker, {
      props: { modelValue: 'outlook', disabled: true },
    })
    await tilesOf(wrapper)[2].trigger('click')

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('update:connectType')).toBeUndefined()
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('applies opacity-50 + cursor-not-allowed classes when disabled', () => {
    const wrapper = mount(EmailProviderPicker, {
      props: { modelValue: 'outlook', disabled: true },
    })
    tilesOf(wrapper).forEach((tile) => {
      expect(tile.classes()).toContain('opacity-50')
      expect(tile.classes()).toContain('cursor-not-allowed')
    })
  })

  it('renders the Microsoft logo on both Microsoft tiles', () => {
    const wrapper = mount(EmailProviderPicker, {
      props: { modelValue: 'outlook' },
    })
    const images = wrapper.findAll('img.provider-logo')
    expect(images).toHaveLength(2)
    images.forEach((img) => {
      expect(img.attributes('src')).toContain('ms-symbollockup_mssymbol.png')
    })
  })
})
