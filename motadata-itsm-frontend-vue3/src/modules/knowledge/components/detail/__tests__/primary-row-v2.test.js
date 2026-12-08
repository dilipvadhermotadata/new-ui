import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'
import PrimaryRowV2 from '../primary-row-v2.vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/filters/datetime', () => ({ default: () => '02 Sep 2020' }))
vi.mock('@/filters/timeago', () => ({ default: () => '6 years ago' }))
vi.mock('@/components/detail-card/detail-meta-row.vue', () => ({
  default: { name: 'DetailMetaRow', props: ['entries', 'resource'], template: '<div />' },
}))

const article = { id: 10, owner: 7, createdAt: 1, folderName: 'Troubleshooting', totalRead: 557 }

const build = (props = {}) => mount(PrimaryRowV2, { props: { resource: article, ...props } })

const entries = (w) => w.vm.metaEntries

describe('knowledge primary row v2', () => {
  // Status and approval belong to the sidebar's Key Information card, not here.
  it('shows author, created date, folder and read count — and nothing else', () => {
    expect(entries(build()).map((e) => e.key)).toEqual([
      'createdBy',
      'createdDate',
      'folder',
      'totalRead',
    ])
  })

  // read.vue gated this whole line on !isPortalLogin.
  it('renders nothing for the portal', () => {
    expect(entries(build({ isPortal: true }))).toEqual([])
  })

  // FlotoUserDrawer renders the name itself, so the entry's own value stays
  // empty — the same pattern ticket's assignee entry uses.
  it('leaves the author value to the user drawer when there is an owner', () => {
    expect(entries(build()).find((e) => e.key === 'createdBy').value).toBe('')
  })

  it('falls back to a dash when the record has no author, date or folder', () => {
    const w = build({ resource: { id: 10 } })
    const byKey = Object.fromEntries(entries(w).map((e) => [e.key, e.value]))
    expect(byKey.createdBy).toBe('---')
    expect(byKey.createdDate).toBe('---')
    expect(byKey.folder).toBe('---')
  })

  it('pairs the created date with a relative suffix only when there is a date', () => {
    expect(entries(build()).find((e) => e.key === 'createdDate').suffix).toBe('(6 years ago)')
    const none = build({ resource: { id: 10 } })
    expect(entries(none).find((e) => e.key === 'createdDate').suffix).toBe('')
  })

  // A count of zero is meaningful, so it must render as "0", not as a dash.
  it('reports a zero read count rather than a dash', () => {
    const w = build({ resource: { ...article, totalRead: 0 } })
    expect(entries(w).find((e) => e.key === 'totalRead').value).toBe('0')
  })

  // `book-open` was unregistered and fell back to a generic glyph; `folder` is
  // already a registered lucide key under its bare name.
  it('marks folder and total read with the prototype lucide glyphs', () => {
    const row = mount(PrimaryRowV2, {
      props: { resource: article },
      global: {
        stubs: {
          DetailMetaRow: {
            name: 'DetailMetaRow',
            props: ['entries'],
            template:
              '<div><template v-for="e in entries" :key="e.key"><slot name="entry-icon" :entry="e" /></template></div>',
          },
          MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-icon="name" />' },
          FlotoUserDrawer: true,
        },
      },
    })
    const names = row.findAllComponents({ name: 'MIcon' }).map((i) => i.props('name'))
    expect(names).toEqual(['folder', 'lucide-book-open'])
  })
})
