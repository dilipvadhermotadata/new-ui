import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

// base-license-checker-mailto.test.js covers the expired-contact links; the
// polling lifecycle and the expiry watchers are what it never reaches.

const lic = vi.hoisted(() => ({ license: null, trial: null, expired: null }))
const fetchLicense = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const updateLicense = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, a) => (a?.value ? a.value : a?.type ? `${k}:${a.type}` : k),
    tc: (k) => k,
  }),
}))
vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  lic.license = ref({ seats: 10 })
  lic.trial = ref(false)
  lic.expired = ref(false)
  return {
    useLicenseComputed: () => ({
      license: lic.license,
      isTrialExpired: lic.trial,
      isLicenseExpired: lic.expired,
    }),
    useLicenseMethods: () => ({ fetchLicense, updateLicense }),
  }
})

import LicenseChecker from '../_base-license-checker.vue'

const st = (w) => w.vm.$.setupState

const mountChecker = async (slots = { default: '<p class="app">app</p>' }) => {
  const w = mount(LicenseChecker, { slots })
  await nextTick()
  await Promise.resolve()
  await nextTick()
  return w
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.clearAllMocks()
  fetchLicense.mockResolvedValue({})
  lic.license.value = { seats: 10 }
  lic.trial.value = false
  lic.expired.value = false
})

afterEach(() => {
  vi.useRealTimers()
})

describe('FlotoLicenseChecker — gating', () => {
  it('renders the app while the licence is valid', async () => {
    const w = await mountChecker()
    expect(w.find('.app').exists()).toBe(true)
  })

  it('replaces the app with a contact notice once the trial expires', async () => {
    lic.trial.value = true
    const w = await mountChecker()
    expect(w.find('.app').exists()).toBe(false)
    expect(w.text()).toContain('license_expired_contact_us')
  })

  it('replaces the app once the licence expires', async () => {
    lic.expired.value = true
    const w = await mountChecker()
    expect(w.find('.app').exists()).toBe(false)
  })

  it('names the trial as the thing that expired', async () => {
    lic.trial.value = true
    const w = await mountChecker()
    expect(w.text()).toContain('license_expired_contact_us:trial')
  })

  it('names the licence when it is the licence that expired', async () => {
    lic.expired.value = true
    const w = await mountChecker()
    expect(w.text()).toContain('license_expired_contact_us:license')
  })

  it('offers a sales mailto and a phone link', async () => {
    lic.expired.value = true
    const w = await mountChecker()
    const hrefs = w.findAll('a').map((a) => a.attributes('href'))
    expect(hrefs[0]).toBe('mailto:sales@motadata.com')
    expect(hrefs[1]).toContain('tel:')
  })

  it('passes the portal layout class onto the wrapper', async () => {
    const w = mount(LicenseChecker, {
      attrs: { 'support-portal-layout-class': 'portal-shell' },
      slots: { default: '<p />' },
    })
    await nextTick()
    expect(w.find('.portal-shell').exists()).toBe(true)
  })
})

describe('FlotoLicenseChecker — polling', () => {
  it('refreshes the licence on mount', async () => {
    await mountChecker()
    expect(fetchLicense).toHaveBeenCalledTimes(1)
  })

  it('starts polling once the licence is confirmed valid', async () => {
    const w = await mountChecker()
    expect(st(w).currentInterval).not.toBeNull()
  })

  it('does not poll when the trial has already expired', async () => {
    lic.trial.value = true
    const w = await mountChecker()
    expect(st(w).currentInterval).toBeNull()
  })

  it('does not poll when the licence has already expired', async () => {
    lic.expired.value = true
    const w = await mountChecker()
    expect(st(w).currentInterval).toBeNull()
  })

  it('pushes the licence back to the store when it changes under it', async () => {
    await mountChecker()
    lic.license.value = { seats: 25 }
    vi.advanceTimersByTime(60000)
    expect(updateLicense).toHaveBeenCalledWith({ seats: 25 })
  })

  it('stays quiet while the licence is unchanged', async () => {
    await mountChecker()
    vi.advanceTimersByTime(180000)
    expect(updateLicense).not.toHaveBeenCalled()
  })

  it('compares against a snapshot, so a mutation in place is still noticed', async () => {
    await mountChecker()
    lic.license.value.seats = 99
    vi.advanceTimersByTime(60000)
    expect(updateLicense).toHaveBeenCalledWith({ seats: 99 })
  })

  it('polls once a minute', async () => {
    await mountChecker()
    lic.license.value = { seats: 11 }
    vi.advanceTimersByTime(59000)
    expect(updateLicense).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1000)
    expect(updateLicense).toHaveBeenCalled()
  })
})

describe('FlotoLicenseChecker — stopping the poll', () => {
  it('clears the interval when the trial flag turns false', async () => {
    lic.trial.value = true
    const w = await mountChecker()
    st(w).currentInterval = 123
    lic.trial.value = false
    await nextTick()
    expect(st(w).currentInterval).toBeNull()
  })

  it('clears the interval when the licence flag turns false', async () => {
    lic.expired.value = true
    const w = await mountChecker()
    st(w).currentInterval = 123
    lic.expired.value = false
    await nextTick()
    expect(st(w).currentInterval).toBeNull()
  })

  it('leaves the interval alone when a flag turns true', async () => {
    const w = await mountChecker()
    const before = st(w).currentInterval
    lic.trial.value = true
    await nextTick()
    expect(st(w).currentInterval).toBe(before)
  })

  it('stops polling when unmounted', async () => {
    const w = await mountChecker()
    w.unmount()
    lic.license.value = { seats: 50 }
    vi.advanceTimersByTime(120000)
    expect(updateLicense).not.toHaveBeenCalled()
  })

  it('unmounts cleanly when it never started polling', async () => {
    lic.expired.value = true
    const w = await mountChecker()
    expect(() => w.unmount()).not.toThrow()
  })
})
