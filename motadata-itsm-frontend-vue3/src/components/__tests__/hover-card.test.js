import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import HoverCard from '../hover-card.vue'

const MTooltipStub = {
  name: 'MTooltip',
  props: ['placement', 'mouseEnterDelay', 'overlayClassName', 'overlayStyle'],
  template: '<div><slot name="trigger" /><div class="tip"><slot /></div></div>',
}

function mountCard(props = {}) {
  return mount(HoverCard, {
    props,
    slots: { trigger: '<span class="trg">T</span>', content: '<span class="cnt">C</span>' },
    global: { stubs: { MTooltip: MTooltipStub } },
  })
}

describe('HoverCard', () => {
  it('renders the trigger and puts the content in the tooltip', () => {
    const wrapper = mountCard()
    expect(wrapper.find('.trg').exists()).toBe(true)
    expect(wrapper.find('.tip .cnt').exists()).toBe(true)
  })

  it('skins the overlay as a card, bottom by default with Ant’s default delay', () => {
    const tip = mountCard().findComponent({ name: 'MTooltip' })
    expect(tip.props('overlayClassName')).toBe('hover-card')
    expect(tip.props('placement')).toBe('bottom')
    expect(tip.props('mouseEnterDelay')).toBe(0.1)
  })

  it('adds the flush modifier and passes placement and delay through', () => {
    const tip = mountCard({ flush: true, placement: 'left', mouseEnterDelay: 0.4 }).findComponent({
      name: 'MTooltip',
    })
    expect(tip.props('overlayClassName')).toBe('hover-card hover-card--flush')
    expect(tip.props('placement')).toBe('left')
    expect(tip.props('mouseEnterDelay')).toBe(0.4)
  })

  // The CSS reads the width off a custom property so one rule serves every card.
  it('caps the overlay at 280px unless the host asks for more room', () => {
    const style = (props) =>
      mountCard(props).findComponent({ name: 'MTooltip' }).props('overlayStyle')
    expect(style()).toEqual({ '--hover-card-max-width': '280px' })
    expect(style({ maxWidth: 320 })).toEqual({ '--hover-card-max-width': '320px' })
  })
})
