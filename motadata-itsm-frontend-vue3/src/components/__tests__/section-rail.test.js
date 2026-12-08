import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SectionRail from '@components/section-rail.vue'

const MButtonStub = {
  name: 'MButton',
  emits: ['click'],
  template: '<button class="stub-MButton" @click="$emit(\'click\')"><slot /></button>',
}

const items = [
  { value: 'os', text: 'OS', icon: 'disc' },
  { value: 'ram', text: 'RAM', icon: 'memory-stick' },
  { value: 'cpu', text: 'Processor', icon: 'cpu' },
]

const wrap = (props = {}) =>
  mount(SectionRail, {
    props: { items, ...props },
    global: { stubs: { MButton: MButtonStub } },
  })

const rows = (wrapper) => wrapper.findAll('.section-rail-item')

describe('components/section-rail.vue', () => {
  it('lists every item with its icon', () => {
    const wrapper = wrap()

    expect(rows(wrapper).map((row) => row.text())).toEqual(['OS', 'RAM', 'Processor'])
    expect(rows(wrapper).map((row) => row.find('.section-rail-icon').attributes('name'))).toEqual([
      'disc',
      'memory-stick',
      'cpu',
    ])
  })

  it('marks the active item and ticks the checked ones', () => {
    const wrapper = wrap({ active: 'ram', checked: ['os', 'cpu'] })

    expect(rows(wrapper).map((row) => row.classes('is-active'))).toEqual([false, true, false])
    expect(rows(wrapper).map((row) => row.find('[name="check"]').exists())).toEqual([
      true,
      false,
      true,
    ])
  })

  it('emits the clicked item value', async () => {
    const wrapper = wrap()

    await rows(wrapper)[2].trigger('click')

    expect(wrapper.emitted('select')).toEqual([['cpu']])
  })
})
