import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import PanelListItem from '../panel-list-item.vue'

const MTooltip = {
  props: ['getPopupContainer'],
  template: '<div class="stub-tip"><slot name="trigger" /><span class="tip"><slot /></span></div>',
}

const mountItem = (props = {}) =>
  mount(PanelListItem, {
    props: {
      panel: { id: 7, moduleName: 'request', name: 'INC-7', subject: 'Printer down' },
      ...props,
    },
    global: { stubs: { MTooltip } },
  })

describe('PanelListItem', () => {
  it('shows the record name and subject, repeating the subject in the tooltip', () => {
    const w = mountItem()
    expect(w.find('.dsv-item-id').text()).toBe('INC-7')
    expect(w.find('.dsv-item-subject').text()).toBe('Printer down')
    expect(w.find('.tip').text()).toBe('Printer down')
  })

  it('falls back to MODULE-id until the record has loaded its name', () => {
    const w = mountItem({ panel: { id: 9, moduleName: 'task', subject: 's' } })
    expect(w.find('.dsv-item-id').text()).toBe('TASK-9')
  })

  it('emits select when the row is clicked', async () => {
    const w = mountItem()
    await w.trigger('click')
    expect(w.emitted('select')).toHaveLength(1)
  })

  it('applies the active, pill and dense treatments from props', () => {
    const plain = mountItem()
    expect(plain.classes()).toContain('py-2')
    expect(plain.classes()).not.toContain('dsv-item--active')
    expect(plain.find('.dsv-item-id--pill').exists()).toBe(false)

    const styled = mountItem({ active: true, pill: true, dense: true })
    expect(styled.classes()).toEqual(expect.arrayContaining(['dsv-item--active', 'py-1.5']))
    expect(styled.find('.dsv-item-id--pill').exists()).toBe(true)
  })

  it('renders a close control only when closable, and closing does not select', async () => {
    expect(mountItem().find('.dsv-item-close').exists()).toBe(false)
    const w = mountItem({ closable: true })
    await w.find('.dsv-item-close').trigger('click')
    expect(w.emitted('close')).toHaveLength(1)
    expect(w.emitted('select')).toBeUndefined()
  })

  it('keeps the tooltip inside the popover that hosts the row, else the body', () => {
    const w = mountItem()
    const getContainer = w.findComponent(MTooltip).props('getPopupContainer')
    const inner = document.createElement('div')
    inner.className = 'ant-popover-inner'
    const child = document.createElement('span')
    inner.appendChild(child)
    expect(getContainer(child)).toBe(inner)
    expect(getContainer(document.createElement('span'))).toBe(document.body)
  })

  it('marks an approval with the approval icon, and only an approval', () => {
    const approval = mountItem({
      panel: { id: 3, moduleName: 'my-approval', name: 'INC-7', subject: 'Printer down' },
    })
    expect(approval.find('.dsv-item-approval').exists()).toBe(true)
    expect(mountItem().find('.dsv-item-approval').exists()).toBe(false)
  })
})
