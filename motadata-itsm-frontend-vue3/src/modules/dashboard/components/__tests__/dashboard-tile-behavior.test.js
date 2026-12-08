import { describe, it, expect, vi, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import DashboardTile from '../dashboard-tile.vue'

const MCard = defineComponent({
  setup:
    (_, { slots }) =>
    () =>
      h('div', [slots.header?.(), slots.extra?.(), slots.default?.()]),
})
const MModal = defineComponent({
  props: ['open'],
  emits: ['cancel', 'hide'],
  setup:
    (props, { slots }) =>
    () =>
      h('div', { class: 'modal', 'data-open': String(props.open) }, [
        h('i', { class: 'modal-title' }, slots.title?.()),
        slots.default?.(),
        slots.footer?.(),
      ]),
})
const WidgetActionMenu = defineComponent({
  name: 'WidgetActionMenu',
  props: ['moveTargets', 'inGroup', 'canEdit'],
  emits: [
    'refresh',
    'edit',
    'fullscreen',
    'duplicate',
    'export',
    'move-to-group',
    'remove',
    'chart-type',
  ],
  setup: () => () => h('div', { class: 'menu' }),
})
const FlotoLoadError = defineComponent({
  props: ['message', 'authorizationError'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'load-error' }, slots.default?.()),
})
const FlotoConfirmModal = defineComponent({
  name: 'FlotoConfirmModal',
  props: ['open'],
  emits: ['hide', 'confirm'],
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'confirm' }, slots.message?.()),
})
const MButton = defineComponent({
  emits: ['click'],
  setup:
    (_, { slots, emit }) =>
    () =>
      h('button', { onClick: () => emit('click') }, slots.default?.()),
})
const MTooltip = defineComponent({
  setup:
    (_, { slots }) =>
    () =>
      h('div', { class: 'tip' }, [slots.trigger?.(), slots.default?.()]),
})

let wrapper
const mountTile = (props = {}, provide = {}) => {
  wrapper = mount(DashboardTile, {
    props,
    slots: { default: ({ fullscreen }) => h('p', { class: 'body' }, `fs:${fullscreen}`) },
    global: {
      provide,
      stubs: {
        MCard,
        MModal,
        WidgetActionMenu,
        FlotoLoadError,
        FlotoConfirmModal,
        MButton,
        MTooltip,
        MIcon: true,
      },
    },
  })
  return wrapper
}
const menu = () => wrapper.findComponent(WidgetActionMenu)
const err = (status, data = {}) => ({ response: { status, data } })

describe('DashboardTile', () => {
  afterEach(() => wrapper?.unmount())

  it('shows the title and the description tooltip only when a description is given', () => {
    mountTile({ title: 'Open tickets', description: 'Tickets not yet closed' })
    expect(wrapper.find('h5').text()).toBe('Open tickets')
    expect(wrapper.find('.tip').text()).toContain('Tickets not yet closed')

    wrapper.unmount()
    mountTile({ title: 'x' })
    expect(wrapper.find('.tip').exists()).toBe(false)
  })

  it('re-emits the action menu events', async () => {
    mountTile({})
    menu().vm.$emit('refresh')
    menu().vm.$emit('edit')
    menu().vm.$emit('duplicate')
    menu().vm.$emit('chart-type', 'bar')
    menu().vm.$emit('export', 'pdf')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(wrapper.emitted('edit')).toHaveLength(1)
    expect(wrapper.emitted('duplicate')).toHaveLength(1)
    expect(wrapper.emitted('chart-type')[0]).toEqual(['bar'])
    expect(wrapper.emitted('export')[0]).toEqual(['pdf'])
  })

  describe('fullscreen', () => {
    it('moves the body into the modal, so only one instance renders', async () => {
      mountTile({ title: 'T', fullscreenTitle: 'Big' })
      expect(wrapper.findAll('.body')).toHaveLength(1)
      expect(wrapper.find('.modal').attributes('data-open')).toBe('false')

      menu().vm.$emit('fullscreen')
      await wrapper.vm.$nextTick()
      expect(wrapper.find('.modal').attributes('data-open')).toBe('true')
      expect(wrapper.findAll('.body')).toHaveLength(1)
      expect(wrapper.find('.body').text()).toBe('fs:true')
      expect(wrapper.find('.modal-title').text()).toBe('Big')
    })

    it('falls back to the tile title and closes from the footer button', async () => {
      mountTile({ title: 'T' })
      menu().vm.$emit('fullscreen')
      await wrapper.vm.$nextTick()
      expect(wrapper.find('.modal-title').text()).toBe('T')

      await wrapper.find('.modal button').trigger('click')
      expect(wrapper.find('.modal').attributes('data-open')).toBe('false')
      expect(wrapper.find('.body').text()).toBe('fs:false')
    })

    it.each(['cancel', 'hide'])('closes on the modal %s event', async (evt) => {
      mountTile({ title: 'T' })
      menu().vm.$emit('fullscreen')
      await wrapper.vm.$nextTick()
      wrapper.findComponent(MModal).vm.$emit(evt)
      await wrapper.vm.$nextTick()
      expect(wrapper.find('.modal').attributes('data-open')).toBe('false')
    })
  })

  describe('remove', () => {
    it('asks for confirmation, and emits remove only once confirmed', async () => {
      mountTile({ removeMessage: 'Really remove?' })
      expect(wrapper.findComponent(FlotoConfirmModal).props('open')).toBe(false)

      menu().vm.$emit('remove')
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent(FlotoConfirmModal).props('open')).toBe(true)
      expect(wrapper.find('.confirm').text()).toBe('Really remove?')
      expect(wrapper.emitted('remove')).toBeUndefined()

      wrapper.findComponent(FlotoConfirmModal).vm.$emit('confirm')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('remove')).toHaveLength(1)
      expect(wrapper.findComponent(FlotoConfirmModal).props('open')).toBe(false)
    })

    it('cancelling the confirm leaves the tile alone', async () => {
      mountTile({})
      menu().vm.$emit('remove')
      await wrapper.vm.$nextTick()
      wrapper.findComponent(FlotoConfirmModal).vm.$emit('hide')
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent(FlotoConfirmModal).props('open')).toBe(false)
      expect(wrapper.emitted('remove')).toBeUndefined()
    })
  })

  describe('error state', () => {
    it('replaces the body with the failure and lets the user reload', async () => {
      mountTile({ error: err(500) })
      expect(wrapper.find('.body').exists()).toBe(false)
      await wrapper.find('.load-error button').trigger('click')
      expect(wrapper.emitted('refresh')).toHaveLength(1)
    })

    it('does not offer a reload for a deleted source (404) and surfaces the server message', () => {
      mountTile({ error: err(404, { userMessage: 'Source deleted' }) })
      expect(wrapper.find('.load-error button').exists()).toBe(false)
      expect(wrapper.findComponent(FlotoLoadError).props('message')).toBe('Source deleted')
    })

    it.each([
      [
        'unlicensed template',
        err(403, { code: 'FAuthx7.template', userMessage: 'No licence' }),
        'No licence',
        true,
      ],
      ['plain 403', err(403, { code: 'other', userMessage: 'hidden' }), undefined, true],
      ['no response (network)', { message: 'Network Error' }, undefined, undefined],
    ])('%s', (_, error, message, authorization) => {
      mountTile({ error })
      const load = wrapper.findComponent(FlotoLoadError)
      expect(load.props('message')).toBe(message)
      expect(load.props('authorizationError')).toBe(authorization)
    })
  })

  describe('moving between groups', () => {
    const groups = () => ({
      targetsFor: vi.fn(() => [{ id: 'g2' }]),
      isGrouped: vi.fn(() => true),
      move: vi.fn(),
    })

    it('offers move targets only when draggable with a tile id inside a grid', () => {
      const tileGroups = groups()
      mountTile({ draggable: true, tileId: 't1' }, { tileGroups })
      expect(menu().props('moveTargets')).toEqual([{ id: 'g2' }])
      expect(menu().props('inGroup')).toBe(true)

      menu().vm.$emit('move-to-group', 'g2')
      expect(tileGroups.move).toHaveBeenCalledWith('t1', 'g2')
    })

    it.each([
      ['not draggable', { tileId: 't1' }, true],
      ['no tile id', { draggable: true }, true],
      ['outside a grid', { draggable: true, tileId: 't1' }, false],
    ])('offers nothing when %s', (_, props, withGroups) => {
      const tileGroups = groups()
      mountTile(props, withGroups ? { tileGroups } : {})
      expect(menu().props('moveTargets')).toEqual([])
      expect(menu().props('inGroup')).toBe(false)
      expect(tileGroups.targetsFor).not.toHaveBeenCalled()
    })
  })

  it('draws the resize corner only when draggable', () => {
    mountTile({ draggable: true })
    expect(wrapper.find('[name="resize-handle"]').exists()).toBe(true)
    wrapper.unmount()
    mountTile({})
    expect(wrapper.find('[name="resize-handle"]').exists()).toBe(false)
  })
})
