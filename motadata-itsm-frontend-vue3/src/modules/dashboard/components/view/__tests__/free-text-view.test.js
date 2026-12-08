import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, __t: (k, p) => `${k}:${p?.item}` }),
}))

import FreeTextView from '../free-text-view.vue'

const mountView = (props = {}) =>
  shallowMount(FreeTextView, {
    props: { dashlet: { i: 'ft1', name: 'Note', content: '<p>hello</p>' }, ...props },
  })

const tile = (w) => w.findComponent({ name: 'DashboardTile' })

describe('FreeTextView', () => {
  it('passes tile config and allows edit/remove when enabled', () => {
    const wrapper = mountView()
    const p = tile(wrapper).props()
    expect(p.tileId).toBe('ft1')
    expect(p.title).toBe('Note')
    expect(p.draggable).toBe(true)
    expect(p.canEdit).toBe(true)
    expect(p.canRemove).toBe(true)
    expect(p.removeMessage).toBe('remove_from_dashboard:free_text')
  })

  it('falls back to the translated title and locks the tile when disabled', () => {
    const wrapper = mountView({ dashlet: { i: 'a', content: '' }, disabled: true })
    const p = tile(wrapper).props()
    expect(p.title).toBe('free_text')
    expect(p.draggable).toBe(false)
    expect(p.canEdit).toBe(false)
    expect(p.canRemove).toBe(false)
  })

  it('blocks removal when the dashboard cannot be managed', () => {
    const wrapper = mountView({ dashboardCanManage: false })
    expect(tile(wrapper).props('canRemove')).toBe(false)
  })

  it.each([
    ['<span style="background-color: transparent">x</span>', true],
    ['<span style="background: rgba(0,0,0,0)">x</span>', true],
    ['<span data-color="#00000000">x</span>', true],
    ['<span style="background-color: #ff0000">x</span>', false],
    ['<p>plain</p>', false],
  ])('bare class for %s is %s', (content, bare) => {
    const wrapper = mountView({ dashlet: { i: 'a', content } })
    expect(tile(wrapper).classes('db-tile-note-bare')).toBe(bare)
  })

  it('header variant is bare', () => {
    const wrapper = mountView({ dashlet: { i: 'a', variant: 'header', content: '' } })
    expect(tile(wrapper).classes('db-tile-note-bare')).toBe(true)
  })

  it('emits edit with the note and canEdit flag, and remove', async () => {
    const wrapper = mountView()
    await tile(wrapper).vm.$emit('edit')
    expect(wrapper.emitted('edit')[0][0].item).toMatchObject({ i: 'ft1', canEdit: true })
    await tile(wrapper).vm.$emit('remove')
    expect(wrapper.emitted('remove')).toHaveLength(1)
  })

  it('edit reports canEdit false when disabled', async () => {
    const wrapper = mountView({ disabled: true })
    await tile(wrapper).vm.$emit('edit')
    expect(wrapper.emitted('edit')[0][0].item.canEdit).toBe(false)
  })
})
