/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/last-sync-tag.vue
 * @description Two-pill layout — time-ago pill always visible (with absolute-time tooltip),
 *              status pill only for failed / in_process. Success → just the time-ago pill.
 */
import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

// Minimal in-test translation dictionary — only keys with placeholders.
const i18nTemplates = {
  last_sync_time_label: 'Last Sync : {time}',
  last_sync_label: 'Last Sync: {status} · {trigger}',
}
const translate = (key, params) => {
  const template = i18nTemplates[key] || key
  if (!params || typeof params !== 'object') return template
  return Object.keys(params).reduce(
    (s, k) => s.replace(new RegExp(`\\{${k}\\}`, 'g'), params[k]),
    template
  )
}
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key, params) => translate(key, params),
    tc: (key, params) => translate(key, params),
    __t: (key, params) => translate(key, params),
    __tc: (key, params) => translate(key, params),
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ theme: { value: 'light_theme' } }),
}))

vi.mock('@/utils/color', () => ({
  colors: {
    success: '#89c540',
    error: '#f04e3e',
    warning: '#f58518',
    'neutral-light': '#a5bad0',
  },
  getTagStyleFromColor: (c) => ({ backgroundColor: c, color: c, borderColor: 'transparent' }),
}))

vi.mock('@/filters/timeago.js', () => ({ default: () => '2 hours ago' }))
vi.mock('@/filters/datetime.js', () => ({ default: () => 'Fri, 11th May 2026 11:30 AM' }))

import LastSyncTag from '../last-sync-tag.vue'

const stubs = {
  MTag: {
    name: 'MTag',
    template: '<span class="m-tag-stub" :data-status="$attrs[\'data-status\']"><slot /></span>',
    inheritAttrs: false,
  },
  MIcon: {
    name: 'MIcon',
    template: '<span :class="[\'m-icon-stub\', $attrs.class]" :data-name="name" />',
    props: ['name', 'size'],
    inheritAttrs: false,
  },
  MTooltip: {
    name: 'MTooltip',
    template: '<span class="m-tooltip-stub"><slot name="trigger" /><span class="tooltip-content"><slot /></span></span>',
  },
  MPopover: {
    name: 'MPopover',
    template:
      '<div class="m-popover-stub"><slot name="trigger" /><div class="popover-title"><slot name="title" /></div><div class="popover-body"><slot name="content" /></div></div>',
  },
  'i18n-t': {
    name: 'i18n-t',
    props: ['keypath', 'tag'],
    template:
      '<component :is="tag || \'span\'" class="i18n-t-stub" :data-keypath="keypath"><slot name="path" /><slot name="setting" /></component>',
  },
}

const mountTag = (props = {}) => mount(LastSyncTag, { props, global: { stubs } })

describe('LastSyncTag', () => {
  describe('time-ago pill (Pill 1)', () => {
    it('is hidden when lastSyncDate is 0 / falsy', () => {
      const wrapper = mountTag({ status: null, lastSyncDate: 0 })
      expect(wrapper.find('[data-status="last-sync-time"]').exists()).toBe(false)
    })

    it('is visible whenever lastSyncDate is set, regardless of status', () => {
      const wrapper = mountTag({ status: null, lastSyncDate: 1700000000000 })
      const pill = wrapper.find('[data-status="last-sync-time"]')
      expect(pill.exists()).toBe(true)
      expect(pill.text()).toContain('Last Sync')
      expect(pill.text()).toContain('2 hours ago')
    })

    it('exposes the absolute time via tooltip', () => {
      const wrapper = mountTag({ status: 'success', lastSyncDate: 1700000000000 })
      expect(wrapper.find('.m-tooltip-stub .tooltip-content').text()).toContain('Fri, 11th May 2026')
    })

    it('uses a clock icon', () => {
      const wrapper = mountTag({ status: 'success', lastSyncDate: 1700000000000 })
      const clockIcon = wrapper.find('[data-status="last-sync-time"] .m-icon-stub')
      expect(clockIcon.attributes('data-name')).toBe('clock')
    })
  })

  describe('status pill (Pill 2)', () => {
    it('success + schedule → green pill with check-circle icon and "Last Sync: success · schedule" label', () => {
      const wrapper = mountTag({ status: 'success', isEnableSchedule: true })
      const pill = wrapper.find('[data-status="success"]')
      expect(pill.exists()).toBe(true)
      expect(pill.text()).toContain('Last Sync:')
      expect(pill.text()).toContain('success')
      expect(pill.text()).toContain('schedule')
      expect(pill.find('.m-icon-stub').attributes('data-name')).toBe('check-circle')
    })

    it('failed + manual → red pill with warning-triangle icon and "Last Sync: failed · manual" label', () => {
      const wrapper = mountTag({ status: 'failed', isEnableSchedule: false })
      const pill = wrapper.find('[data-status="failed"]')
      expect(pill.exists()).toBe(true)
      expect(pill.text()).toContain('Last Sync:')
      expect(pill.text()).toContain('failed')
      expect(pill.text()).toContain('manual')
      expect(pill.find('.m-icon-stub').attributes('data-name')).toBe('exclamation-triangle')
    })

    it('in_process → amber pill with sync icon and sync_in_progress label', () => {
      const wrapper = mountTag({ status: 'in_process', isEnableSchedule: true })
      const pill = wrapper.find('[data-status="in_process"]')
      expect(pill.exists()).toBe(true)
      expect(pill.text()).toContain('sync_in_progress')
      // No trigger prefix on in_process.
      expect(pill.text()).not.toMatch(/manual|schedule/)
      const icon = pill.find('.m-icon-stub')
      expect(icon.attributes('data-name')).toBe('sync')
    })
  })

  describe('failure popover', () => {
    it('renders MPopover only when status is failed', () => {
      expect(mountTag({ status: 'success' }).find('.m-popover-stub').exists()).toBe(false)
      expect(mountTag({ status: 'in_process' }).find('.m-popover-stub').exists()).toBe(false)
      expect(mountTag({ status: 'failed' }).find('.m-popover-stub').exists()).toBe(true)
    })

    it('shows title + both resolution paths in the popover', () => {
      const wrapper = mountTag({ status: 'failed', isEnableSchedule: true })
      const title = wrapper.find('.popover-title').text()
      const body = wrapper.find('.popover-body').text()
      expect(title).toContain('patch_repository_sync_failed')
      expect(body).toContain('internet_or_proxy_issue')
      expect(body).toContain('internet_or_proxy_issue_resolution')
      expect(body).toContain('or')
      expect(body).toContain('air_gap_environment_patch_db_missing')
      // The air-gap resolution uses <i18n-t> with a {setting} slot that
      // renders enable_schedule in bold.
      expect(
        wrapper
          .find('[data-keypath="air_gap_environment_patch_db_missing_resolution"]')
          .exists()
      ).toBe(true)
      expect(body).toContain('enable_schedule')
    })
  })
})
