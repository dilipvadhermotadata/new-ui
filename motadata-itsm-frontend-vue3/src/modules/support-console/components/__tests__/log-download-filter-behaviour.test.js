import { describe, it, expect, vi, afterEach } from 'vitest'
import Moment from 'moment'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (k) => k),
  getRootPluaralTranslator: vi.fn(() => (k) => k),
  getModuleTranslator: vi.fn(() => (k) => k),
  getModulePluaralTranslator: vi.fn(() => (k) => k),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

import { mountWithPlugins } from '@/tests/helpers/mount-helper'
import { emitModel } from '@tests/helpers/emit-model'
import LogDownloadFilter from '../log-download-filter.vue'

describe('LogDownloadFilter', () => {
  const wrappers = []
  const mountIt = (modelValue = { startDate: 0, endDate: 0 }) => {
    const w = mountWithPlugins(LogDownloadFilter, { props: { modelValue } })
    wrappers.push(w)
    return w
  }
  afterEach(() => wrappers.splice(0).forEach((w) => w.unmount()))

  it('applies the picked dates, then closes', async () => {
    const w = mountIt()
    await emitModel(w, 'FlotoDatePicker', 1000, { index: 0 })
    await emitModel(w, 'FlotoDatePicker', 2000, { index: 1 })
    await w.find('.stub-MButton').trigger('click')
    const expected = { startDate: 1000, endDate: 2000 }
    expect(w.emitted('update:modelValue')[0][0]).toEqual(expected)
    expect(w.emitted('change')[0][0]).toEqual(expected)
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('applies untouched dates unchanged', async () => {
    const w = mountIt({ startDate: 5, endDate: 9 })
    await w.find('.stub-MButton').trigger('click')
    expect(w.emitted('change')[0][0]).toEqual({ startDate: 5, endDate: 9 })
  })

  it('does not mutate the parent model before apply', async () => {
    const model = { startDate: 1, endDate: 2 }
    const w = mountIt(model)
    await emitModel(w, 'FlotoDatePicker', 50, { index: 0 })
    expect(model.startDate).toBe(1)
  })

  it('resyncs local dates when the parent model changes', async () => {
    const w = mountIt({ startDate: 1, endDate: 2 })
    await w.setProps({ modelValue: { startDate: 7, endDate: 8 } })
    await w.find('.stub-MButton').trigger('click')
    expect(w.emitted('change')[0][0]).toEqual({ startDate: 7, endDate: 8 })
  })

  it('formats timestamps and treats empty as blank', () => {
    const w = mountIt()
    const ts = Moment('2024-03-05 14:07:09').valueOf()
    expect(w.vm.$.setupState.formatDate(ts)).toBe('March 05, 2024 14:07:09')
    expect(w.vm.$.setupState.formatDate(0)).toBe('')
  })

  it.each([
    [{ startDate: 0, endDate: 100 }, ''],
    [{ startDate: 100, endDate: 0 }, ''],
    [
      { startDate: 0 + 1, endDate: 1 + 2 * 86400000 + 3 * 3600000 + 4 * 60000 },
      '2 day(s), 3 hour(s), 4 minute(s)',
    ],
    [{ startDate: 1, endDate: 1 + 3 * 3600000 + 4 * 60000 }, '3 hour(s), 4 minute(s)'],
    [{ startDate: 1, endDate: 1 + 5 * 60000 }, '5 minute(s)'],
  ])('computes the duration for %j', (dates, expected) => {
    const w = mountIt(dates)
    expect(w.vm.$.setupState.calculateDuration()).toBe(expected)
  })
})
