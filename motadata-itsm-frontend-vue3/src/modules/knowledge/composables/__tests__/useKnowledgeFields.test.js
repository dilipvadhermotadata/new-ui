import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'
import { useKnowledgeFields } from '../useKnowledgeFields'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))
vi.mock('@utils/status', () => ({
  KnowledgeStatusOptions: () => [
    { key: 'draft', text: 'Draft' },
    { key: 'published', text: 'Published' },
  ],
}))

const resource = {
  status: 'published',
  approvalStatus: 'approved',
  createdAt: 1000,
  updatedAt: 2000,
  owner: 7,
  lastUpdatedByData: { id: 9 },
  folderName: 'FAQs',
  totalRead: 486,
  readTimeMin: 7,
  tags: ['vpn'],
  expiryDate: 3000,
}

function build({ isPortal = false, res = resource, query = '', pinned = () => false } = {}) {
  const props = { resource: res, disabled: false, isPortal }
  return useKnowledgeFields(props, {
    emit: vi.fn(),
    searchQuery: ref(query),
    isPinned: pinned,
  })
}

describe('useKnowledgeFields', () => {
  it('exposes every field to a technician, in prototype order', () => {
    const { unpinnedFieldKeys } = build()
    expect(unpinnedFieldKeys.value).toEqual([
      'status',
      'approvalStatus',
      'createdDate',
      'lastUpdatedBy',
      'lastUpdatedDate',
      'folder',
      'author',
      'tags',
      'expiryDate',
    ])
  })

  // Read count and read time are Analytics tiles in the reference, not rows
  // in Key Information — the composable must not offer them as fields.
  it('does not expose read count or read time as fields', () => {
    const keys = build().unpinnedFieldKeys.value
    expect(keys).not.toContain('totalRead')
    expect(keys).not.toContain('readTime')
  })

  // DETAIL-UI-REVIEW.md P1: these gates mirror read.vue's !isPortalLogin blocks.
  it('withholds internal metadata from the portal', () => {
    const { unpinnedFieldKeys } = build({ isPortal: true })
    expect(unpinnedFieldKeys.value).toEqual(['status', 'lastUpdatedBy', 'lastUpdatedDate'])
  })

  it('leaves the last-updated user drawer unopenable on the portal', () => {
    expect(build({ isPortal: true }).fieldProps('lastUpdatedBy').disabled).toBe(true)
    expect(build().fieldProps('lastUpdatedBy').disabled).toBe(false)
  })

  it('labels each field from its own key', () => {
    const { fieldLabel } = build()
    expect(fieldLabel('folder')).toBe('folder')
    expect(fieldLabel('author')).toBe('author')
  })

  it('renders status and approval as colored dots', () => {
    const { fieldProps } = build()
    expect(fieldProps('status')).toMatchObject({ text: 'Published' })
    expect(fieldProps('status').color).toBeTruthy()
    expect(fieldProps('approvalStatus').color).toBeTruthy()
  })

  it('shows the created date without a relative suffix, labelled Created on', () => {
    const { fieldProps, fieldLabel } = build()
    expect(fieldLabel('createdDate')).toBe('created_on')
    expect(fieldProps('createdDate').text).toBe('dt(1000)')
  })

  it('shows who last updated the article and when as separate rows', () => {
    const { fieldProps, fieldComponent } = build()
    expect(fieldComponent('lastUpdatedBy')).toBe('FlotoUserDrawer')
    expect(fieldProps('lastUpdatedBy').user).toEqual({ id: 9 })
    expect(fieldProps('lastUpdatedDate').text).toBe('dt(2000)')
  })

  it('falls back to --- when the created or updated date is missing', () => {
    const { fieldProps } = build({ res: { ...resource, createdAt: 0, updatedAt: 0 } })
    expect(fieldProps('createdDate').text).toBe('---')
    expect(fieldProps('lastUpdatedDate').text).toBe('---')
  })

  it('omits approval and expiry when the article carries neither', () => {
    const keys = build({ res: { ...resource, approvalStatus: undefined, expiryDate: 0 } })
      .unpinnedFieldKeys.value
    expect(keys).not.toContain('approvalStatus')
    expect(keys).not.toContain('expiryDate')
  })

  it('keeps tags read-only — the port must not add an edit surface', () => {
    expect(build().fieldProps('tags').disabled).toBe(true)
  })

  it('filters by label when searching', () => {
    expect(build({ query: 'folder' }).unpinnedFieldKeys.value).toEqual(['folder'])
  })

  it('falls back to a placeholder when a value is missing', () => {
    const { fieldProps } = build({ res: { ...resource, folderName: undefined } })
    expect(fieldProps('folder').text).toBe('---')
  })
})
