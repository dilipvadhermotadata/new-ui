import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoCardList from '@components/_base-card-list.vue'
import { autoVariants } from '../../_shared/AutoVariants'

const FILES = [
  { id: 1, icon: 'file-archive', iconTone: 'error', title: 'Windows10.0-KB5034441-x64.msu', subtitle: '412 MB · SHA-256 verified' },
  { id: 2, icon: 'file-text', iconTone: 'info', title: 'install-notes.txt', subtitle: '4 KB · Added by Kenji Tanaka' },
  { id: 3, icon: 'file-archive', iconTone: 'warning', title: 'rollback-scripts.zip', subtitle: '18 MB · Added by Aarav Shah' },
]

const LONG = [
  {
    id: 9,
    icon: 'file-alt',
    iconTone: 'primary',
    title: 'Cumulative-Update-for-Windows-Server-2022-for-x64-based-Systems-KB5034439-2024-01.msu',
    subtitle: '1.2 GB',
  },
]

/**
 * Vertical list of row cards (icon tile, title, subtitle, actions) with a header
 * line, built-in loading skeleton and empty state. Used in detail sidebars
 * (patch files, affected products, linked assets). For tabular data use
 * `FlotoCrudContainer`; for a card *grid* use the entity card grid.
 */
const meta = {
  title: 'App Components/Display/Card List',
  component: FlotoCardList,
  argTypes: {
    items: { control: 'object', description: '`{ icon, iconTone, title, subtitle }[]` (required)' },
    loading: { control: 'boolean', description: 'Show the stacked card skeleton' },
    titleWrap: { control: 'boolean', description: 'Wrap long titles instead of truncating' },
    noBorder: { control: 'boolean', description: 'Drop each row card’s border/background' },
    emptyIcon: { control: 'text' },
    emptyTitle: { control: 'text', description: 'Required: empty-state title' },
    emptySubtitle: { control: 'text' },
    header: { control: false, description: 'Left side of the header line', table: { category: 'Slots' } },
    actions: { control: false, description: 'Right side of the header line', table: { category: 'Slots' } },
    item: { control: false, description: 'Replaces the whole row; receives `{ item }`', table: { category: 'Slots' } },
    'item-actions': { control: false, description: 'Per-row actions; receives `{ item }`', table: { category: 'Slots' } },
    empty: { control: false, description: 'Replaces the empty state', table: { category: 'Slots' } },
  },
  args: {
    items: FILES,
    loading: false,
    titleWrap: false,
    noBorder: false,
    emptyIcon: 'file-alt',
    emptyTitle: 'No files found',
    emptySubtitle: 'Files attached to this patch will appear here.',
    onDownload: fn(),
  },
  render: (args) => ({
    components: { FlotoCardList },
    setup: () => ({ args }),
    template: `
      <div style="width:420px">
        <FlotoCardList v-bind="args">
          <template #header>Files <span class="detail-title">{{ args.items.length }}</span></template>
          <template #item-actions="{ item }">
            <MButton variant="transparent" class="small-icon-button" :aria-label="'Download ' + item.title" @click="args.onDownload(item)">
              <MIcon name="download" />
            </MButton>
          </template>
        </FlotoCardList>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const Loading = { args: { loading: true } }

export const Empty = { args: { items: [] } }

export const NoBorder = { name: 'No border', args: { noBorder: true } }

/** Long file names truncate by default… */
export const LongTitleTruncated = { name: 'Long title (truncated)', args: { items: LONG } }
/** …or wrap with `titleWrap`. */
export const LongTitleWrapped = { name: 'Long title (wrapped)', args: { items: LONG, titleWrap: true } }

/** Row action emits with its item. */
export const RowAction = {
  name: 'Row action',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /Download install-notes\.txt/ }))
    await waitFor(() => expect(args.onDownload).toHaveBeenCalledWith(expect.objectContaining({ id: 2 })))
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoCardList')
