import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
}))

import ExecutionStatusCell from '../execution-status-cell.vue'
import { executionStatusOptions, executionStatusByKey } from '@/data/execution-status'

// The global MTooltip stub drops the trigger slot; the cell lives in it.
const MTooltipStub = defineComponent({
  name: 'MTooltip',
  props: { title: { type: String, default: '' } },
  setup:
    (props, { slots }) =>
    () =>
      h('div', { class: 'stub-MTooltip', 'data-title': props.title }, slots.trigger?.()),
})
const mountCell = (props) =>
  mount(ExecutionStatusCell, { props, global: { stubs: { MTooltip: MTooltipStub } } })

const BUSY_STATUSES = [
  'downloading_file_server',
  'downloading_dmz',
  'downloading_distribution_server',
  'downloading_endpoint',
  'resolving_dependencies',
  'installing',
]

describe('execution status list', () => {
  it('offers the 15 values in lifecycle order', () => {
    expect(executionStatusOptions().map((o) => o.key)).toEqual([
      'awaiting_download',
      'downloading_file_server',
      'downloading_dmz',
      'downloading_distribution_server',
      'awaiting_endpoint_delivery',
      'queued_on_endpoint',
      'downloading_endpoint',
      'download_completed',
      'resolving_dependencies',
      'not_applicable',
      'installing',
      'successful',
      'checksum_failed',
      'cancelled',
      'failed',
    ])
  })

  it('marks exactly the six in-flight values as busy', () => {
    const busy = executionStatusOptions()
      .filter((o) => o.busy)
      .map((o) => o.key)
    expect(busy).toEqual(BUSY_STATUSES)
  })

  it('gives every value its own --exec-* colour variable', () => {
    const colors = executionStatusOptions().map((o) => o.color)
    expect(colors.every((color) => /^var\(--exec-[a-z-]+\)$/.test(color))).toBe(true)
    expect(new Set(colors).size).toBe(colors.length)
  })
})

describe('ExecutionStatusCell', () => {
  it('renders exactly one indicator plus the label', () => {
    const wrapper = mountCell({ status: 'installing' })
    expect(wrapper.findAll('.execution-dot')).toHaveLength(1)
    expect(wrapper.text()).toContain('installing')
  })

  it('spins only for the in-flight values', () => {
    executionStatusOptions().forEach(({ key, busy }) => {
      const wrapper = mountCell({ status: key })
      expect(wrapper.find('.execution-dot').classes().includes('animate-spin')).toBe(Boolean(busy))
    })
  })

  it('paints every value with its stage colour from the shared list', () => {
    const map = executionStatusByKey()
    executionStatusOptions().forEach(({ key }) => {
      const dot = mountCell({ status: key }).find('.execution-dot')
      expect(dot.attributes('style')).toContain(map[key].color)
    })
  })

  it('shows a dash for a row that has no status yet', () => {
    const wrapper = mountCell({ status: undefined })
    expect(wrapper.text()).toContain('---')
    expect(wrapper.find('.execution-dot').attributes('style')).toContain('transparent')
  })

  it('truncates a long label and keeps the full text as a hover title', () => {
    const wrapper = mountCell({ status: 'downloading_distribution_server' })
    expect(wrapper.find('.text-ellipsis').text()).toBe('downloading_distribution_server')
    expect(wrapper.find('.stub-MTooltip').attributes('data-title')).toBe(
      'downloading_distribution_server'
    )
  })

  // Card headers: a tinted chip in the stage colour, not the bare dot + label.
  it('renders a tinted pill in the stage colour when asked for one', () => {
    const wrapper = mountCell({ status: 'successful', pill: true })
    const pill = wrapper.find('.dtp--tinted')
    expect(pill.exists()).toBe(true)
    expect(pill.attributes('style')).toContain(executionStatusByKey().successful.color)
    expect(wrapper.find('.stub-MTooltip').attributes('data-title')).toBe('successful')
    expect(wrapper.findAll('.execution-dot')).toHaveLength(1)
  })

  it('keeps the spinner inside the pill for an in-flight value', () => {
    const wrapper = mountCell({ status: 'installing', pill: true })
    expect(wrapper.find('.execution-dot').classes()).toContain('animate-spin')
  })

  it('shows a plain dash, not an empty pill, when there is no status', () => {
    const wrapper = mountCell({ status: undefined, pill: true })
    expect(wrapper.find('.dtp').exists()).toBe(false)
    expect(wrapper.text()).toContain('---')
  })

  it('shows a dash rather than breaking on a value it does not know', () => {
    const wrapper = mountCell({ status: 'something_new' })
    expect(wrapper.text()).toContain('---')
  })
})
