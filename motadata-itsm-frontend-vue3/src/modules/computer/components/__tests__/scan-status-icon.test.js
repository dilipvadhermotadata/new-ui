/**
 * @testType Component
 * @covers src/modules/computer/components/scan-status-icon.vue
 * @description Color + dot mapping for the per-row scan-status pill rendered
 *              on the computer / endpoint detail page. Visibility rule: when
 *              status is null / unknown, nothing renders.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

vi.mock('@/utils/color', () => ({
  colors: {
    primary: '#3d8bd0',
    success: '#89c540',
    error: '#f04e3e',
    warning: '#f58518',
    'neutral-light': '#a5bad0',
  },
}))

import ScanStatusIcon from '../scan-status-icon.vue'

const stubs = {
  MTooltip: {
    name: 'MTooltip',
    template:
      '<span class="m-tooltip-stub" :data-disabled="disabled"><slot name="trigger" /><span class="tooltip-content"><slot /></span></span>',
    props: ['disabled', 'placement'],
  },
  DetailTagPill: {
    name: 'DetailTagPill',
    template: '<span class="pill-stub" :data-color="color" :data-icon="icon"><slot /></span>',
    props: ['color', 'icon'],
  },
}

const mountIcon = (props = {}) =>
  mount(ScanStatusIcon, { props: { scanType: 'vulnerability', ...props }, global: { stubs } })

describe('ScanStatusIcon', () => {
  describe('visibility (NA → nothing renders)', () => {
    it('renders nothing when status is null', () => {
      const wrapper = mountIcon({ status: null })
      expect(wrapper.find('.m-tooltip-stub').exists()).toBe(false)
    })

    it('renders nothing when status is empty string', () => {
      const wrapper = mountIcon({ status: '' })
      expect(wrapper.find('.m-tooltip-stub').exists()).toBe(false)
    })

    it('renders nothing for an unknown status value', () => {
      const wrapper = mountIcon({ status: 'PENDING' })
      expect(wrapper.find('.m-tooltip-stub').exists()).toBe(false)
    })
  })

  const pillIcon = (wrapper) => wrapper.find('.pill-stub').attributes('data-icon')
  const pillColor = (wrapper) => wrapper.find('.pill-stub').attributes('data-color')

  describe('IN_PROGRESS', () => {
    it('renders an orange pill with the in-process icon', () => {
      const wrapper = mountIcon({ status: 'IN_PROGRESS' })
      expect(pillColor(wrapper)).toBe('#f58518')
      expect(pillIcon(wrapper)).toBe('inProcess')
    })

    it('shows the in_progress label', () => {
      const wrapper = mountIcon({ status: 'IN_PROGRESS' })
      expect(wrapper.text()).toContain('in_progress')
    })
  })

  describe('COMPLETED / SUCCESS', () => {
    it('renders a green pill with the check-circle icon when status is COMPLETED', () => {
      const wrapper = mountIcon({ status: 'COMPLETED' })
      expect(pillColor(wrapper)).toBe('#89c540')
      expect(pillIcon(wrapper)).toBe('check-circle')
      expect(wrapper.text()).toContain('completed')
    })

    it('treats SUCCESS as an alias of COMPLETED', () => {
      const wrapper = mountIcon({ status: 'SUCCESS' })
      expect(pillColor(wrapper)).toBe('#89c540')
      expect(pillIcon(wrapper)).toBe('check-circle')
      expect(wrapper.text()).toContain('completed')
    })

    it('lowercase variants normalise correctly', () => {
      const wrapper = mountIcon({ status: 'success' })
      expect(pillColor(wrapper)).toBe('#89c540')
    })
  })

  describe('FAILED', () => {
    it('renders a red pill with the warning icon and the "failed" label', () => {
      const wrapper = mountIcon({ status: 'FAILED' })
      expect(pillColor(wrapper)).toBe('#f04e3e')
      expect(pillIcon(wrapper)).toBe('exclamation-triangle')
      expect(wrapper.text()).toContain('failed')
    })

    it('the tooltip surfaces the errorMessage when provided', () => {
      const wrapper = mountIcon({ status: 'FAILED', errorMessage: 'No connectivity to scanner' })
      // Tooltip is ENABLED when errorMessage is present (disabled prop is false).
      expect(wrapper.find('.m-tooltip-stub').attributes('data-disabled')).toBe('false')
      expect(wrapper.find('.tooltip-content').text()).toContain('No connectivity to scanner')
    })

    it('the tooltip is disabled when no errorMessage is provided', () => {
      const wrapper = mountIcon({ status: 'FAILED' })
      // disabled = !errorMessage → true when errorMessage is falsy.
      expect(wrapper.find('.m-tooltip-stub').attributes('data-disabled')).toBe('true')
    })
  })
})
