import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import FieldRowLabel from '../field-row-label.vue'

describe('FieldRowLabel', () => {
  it('renders the label without a required marker by default', () => {
    const w = mount(FieldRowLabel, { props: { label: 'Owner' } })
    expect(w.find('.field-row-label').text()).toBe('Owner')
    expect(w.find('.field-row-required').exists()).toBe(false)
  })

  it('adds a decorative required marker after the label', () => {
    const w = mount(FieldRowLabel, { props: { label: 'Owner', required: true } })
    const marker = w.find('.field-row-required')
    expect(marker.classes()).toContain('field-lable-required')
    expect(marker.attributes('aria-hidden')).toBe('true')
    expect(marker.text()).toBe('')
  })

  it('places the label-extra slot (the pin) after the marker', () => {
    const w = mount(FieldRowLabel, {
      props: { label: 'Owner', required: true },
      slots: { 'label-extra': '<button class="pin" />' },
    })
    const order = w
      .findAll('.field-row-label, .field-row-required, .pin')
      .map((n) => n.classes()[0])
    expect(order).toEqual(['field-row-label', 'field-row-required', 'pin'])
  })
})

describe('FieldRowLabel — overflow tooltip', () => {
  const MTooltip = {
    template:
      '<span class="tip"><slot name="trigger" /><span class="tip-text"><slot /></span></span>',
  }

  function mountWith(scrollWidth, clientWidth) {
    const sw = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(scrollWidth)
    const cw = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(clientWidth)
    const w = mount(FieldRowLabel, {
      props: { label: 'Technician Group' },
      attachTo: document.body,
      global: { stubs: { MTooltip } },
    })
    sw.mockRestore()
    cw.mockRestore()
    return w
  }

  it('shows the full label in a tooltip only when the text is clipped', async () => {
    const w = mountWith(140, 80)
    await nextTick()
    expect(w.find('.tip-text').text()).toBe('Technician Group')
    expect(w.find('.field-row-label').text()).toBe('Technician Group')
    w.unmount()
  })

  it('renders a bare label when it fits', async () => {
    const w = mountWith(80, 80)
    await nextTick()
    expect(w.find('.tip').exists()).toBe(false)
    expect(w.find('.field-row-label').text()).toBe('Technician Group')
    w.unmount()
  })
})
