/**
 * Test type: Component
 * Covers: components/detail-card/detail-tag-pill.vue — click/keydown emit,
 * close `.stop` emit, and the FlotoDeleteBtn confirm branch.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

import DetailTagPill from '../detail-tag-pill.vue'

const stubs = {
  MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-name="name" />' },
  FlotoDeleteBtn: {
    name: 'FlotoDeleteBtn',
    props: ['message'],
    emits: ['confirm'],
    template: '<div class="stub-delete-btn" :data-message="message"><slot name="trigger" /></div>',
  },
}

describe('DetailTagPill', () => {
  it('emits click when clickable and the pill is clicked', async () => {
    const w = mount(DetailTagPill, { props: { clickable: true }, global: { stubs } })
    await w.find('.dtp').trigger('click')
    expect(w.emitted('click')).toHaveLength(1)
  })

  it('does not emit click when not clickable', async () => {
    const w = mount(DetailTagPill, { global: { stubs } })
    await w.find('.dtp').trigger('click')
    expect(w.emitted('click')).toBeUndefined()
  })

  it('emits click on Enter and prevents default, when clickable', async () => {
    const w = mount(DetailTagPill, { props: { clickable: true }, global: { stubs } })
    const event = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true, bubbles: true })
    w.find('.dtp').element.dispatchEvent(event)
    await w.vm.$nextTick()
    expect(w.emitted('click')).toHaveLength(1)
    expect(event.defaultPrevented).toBe(true)
  })

  it('emits click on Space, when clickable', async () => {
    const w = mount(DetailTagPill, { props: { clickable: true }, global: { stubs } })
    await w.find('.dtp').trigger('keydown.space')
    expect(w.emitted('click')).toHaveLength(1)
  })

  it('does not emit click on keydown when not clickable', async () => {
    const w = mount(DetailTagPill, { global: { stubs } })
    await w.find('.dtp').trigger('keydown.enter')
    expect(w.emitted('click')).toBeUndefined()
  })

  it('closable without a confirm message: the close icon emits close and stops propagation', async () => {
    const w = mount(DetailTagPill, {
      props: { closable: true, clickable: true },
      global: { stubs },
    })
    await w.find('.dtp-close').trigger('click')
    expect(w.emitted('close')).toHaveLength(1)
    expect(w.emitted('click')).toBeUndefined()
  })

  it('closable with a confirm message renders FlotoDeleteBtn instead of the plain close icon', () => {
    const w = mount(DetailTagPill, {
      props: { closable: true, confirmMessage: 'Remove this tag?' },
      global: { stubs },
    })
    const deleteBtn = w.findComponent({ name: 'FlotoDeleteBtn' })
    expect(deleteBtn.exists()).toBe(true)
    expect(deleteBtn.props('message')).toBe('Remove this tag?')
  })

  it('emits close when FlotoDeleteBtn confirms', async () => {
    const w = mount(DetailTagPill, {
      props: { closable: true, confirmMessage: 'Remove this tag?' },
      global: { stubs },
    })
    await w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('renders the leading icon only when given', () => {
    const w = mount(DetailTagPill, { props: { icon: 'lucide-triangle-alert' }, global: { stubs } })
    expect(w.find('.dtp-icon').attributes('data-name')).toBe('lucide-triangle-alert')

    const without = mount(DetailTagPill, { global: { stubs } })
    expect(without.find('.dtp-icon').exists()).toBe(false)
  })

  it('a tenant color wins over tone, applying dtp--tinted instead of a tone class', () => {
    const toned = mount(DetailTagPill, { props: { tone: 'danger' }, global: { stubs } })
    expect(toned.find('.dtp').classes()).toContain('dtp--danger')

    const colored = mount(DetailTagPill, {
      props: { tone: 'danger', color: '#ff0000' },
      global: { stubs },
    })
    const classes = colored.find('.dtp').classes()
    expect(classes).toContain('dtp--tinted')
    expect(classes).not.toContain('dtp--danger')
    expect(colored.find('.dtp').attributes('style')).toContain('#ff0000')
  })
})
