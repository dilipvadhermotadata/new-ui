import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/modules/organization/announcement-api', () => ({
  getAnnouncementsInfoApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn((key, operator, value) => ({
    key,
    operator,
    value,
  })),
}))

import AnnouncementPicker from '@components/data-picker/_base-announcement-picker.vue'
import { getAnnouncementsInfoApi } from '@/modules/organization/announcement-api'

const setup = (props = {}) => mount(AnnouncementPicker, { props }).vm.$.setupState

describe('FlotoAnnouncementPicker', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getAnnouncementsInfoApi.mockResolvedValue({ items: [], total: 0 })
  })

  it('renders', () => {
    expect(mount(AnnouncementPicker).exists()).toBe(true)
  })

  it('loads the list up front rather than waiting for a search term', () => {
    // immediate-search makes FlotoDropdownPicker fire searchFn on mount with an empty
    // query; without it the dropdown opens empty until the user types.
    const picker = mount(AnnouncementPicker).findComponent({ name: 'FlotoDropdownPicker' })
    expect(picker.attributes()).toHaveProperty('immediate-search')
  })

  it('maps announcements to dropdown options', () => {
    expect(
      setup().transformOptions({
        items: [
          { id: 1, name: 'Outage' },
          { id: 2, name: 'Maintenance' },
        ],
      })
    ).toEqual([
      { text: 'Outage', key: 1 },
      { text: 'Maintenance', key: 2 },
    ])
  })

  it('tolerates a missing items array', () => {
    expect(setup().transformOptions({})).toEqual([])
  })

  describe('searchAnnouncements', () => {
    it('searches by name', async () => {
      await setup().searchAnnouncements('out', [])
      expect(getAnnouncementsInfoApi).toHaveBeenCalledWith(undefined, {
        quals: [{ key: 'name', operator: 'contains', value: 'out' }],
      })
    })

    it('sends no qualification for an empty query', async () => {
      await setup().searchAnnouncements('', [])
      expect(getAnnouncementsInfoApi).toHaveBeenCalledWith(undefined, { quals: [] })
    })

    it('passes no limit so the API applies its own default page size', async () => {
      await setup().searchAnnouncements('out', [])
      expect(getAnnouncementsInfoApi.mock.calls.at(-1)).toHaveLength(2)
    })

    it('resolves a saved id by id on the first call — a name search cannot find it', async () => {
      const state = setup({ modelValue: 42 })
      await state.searchAnnouncements('', [])
      expect(getAnnouncementsInfoApi).toHaveBeenCalledWith(
        undefined,
        { quals: [{ key: 'id', operator: 'in', value: [42] }] },
        1,
        0
      )
    })

    it('falls back to a name search once the saved id is resolved', async () => {
      const state = setup({ modelValue: 42 })
      await state.searchAnnouncements('', [])
      await state.searchAnnouncements('out', [])
      expect(getAnnouncementsInfoApi).toHaveBeenLastCalledWith(undefined, {
        quals: [{ key: 'name', operator: 'contains', value: 'out' }],
      })
    })

    it('does not id-resolve when nothing is selected', async () => {
      await setup().searchAnnouncements('', [])
      expect(getAnnouncementsInfoApi).toHaveBeenCalledWith(undefined, { quals: [] })
    })

    it('sends no qualification when called with no term at all (mount-time load)', async () => {
      await setup().searchAnnouncements()
      expect(getAnnouncementsInfoApi).toHaveBeenCalledWith(undefined, { quals: [] })
    })

    it('keeps the current selection in the list so a narrower query cannot blank the label', async () => {
      getAnnouncementsInfoApi.mockResolvedValue({ items: [{ id: 9, name: 'Other' }] })
      const result = await setup().searchAnnouncements('oth', [{ key: 1, text: 'Outage' }])
      expect(result.items).toEqual([
        { id: 1, name: 'Outage' },
        { id: 9, name: 'Other' },
      ])
    })

    it('does not duplicate a selected item the search also returns', async () => {
      getAnnouncementsInfoApi.mockResolvedValue({ items: [{ id: 1, name: 'Outage' }] })
      const result = await setup().searchAnnouncements('out', [{ key: 1, text: 'Outage' }])
      expect(result.items).toEqual([{ id: 1, name: 'Outage' }])
    })

    it('defaults selectedItems and tolerates empty results', async () => {
      getAnnouncementsInfoApi.mockResolvedValue({})
      const result = await setup().searchAnnouncements('out')
      expect(result.items).toEqual([])
    })
  })

  it('accepts an array modelValue', async () => {
    await setup({ modelValue: [7, 8] }).searchAnnouncements('', [])
    expect(getAnnouncementsInfoApi).toHaveBeenCalledWith(
      undefined,
      { quals: [{ key: 'id', operator: 'in', value: [7, 8] }] },
      2,
      0
    )
  })
})
