import { ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoNavList from '@components/_base-nav-list.vue'
import { NAV_GROUPS, NAV_GROUPS_LARGE, waitForLucide } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Grouped, collapsible side-panel list (the dashboard sidebar). Each group header
 * shows a chevron, an optional `#group-icon`, the name and an item count; rows
 * are drawn by the host through `#row`. Rows are a fixed 34 px and **windowed**,
 * so thousands of items stay cheap. Shows `FlotoNoData` when `groups` is empty.
 *
 * Groups arrive pre-filtered and pre-grouped — search/tab rules belong to the
 * host. For app navigation use the layout sidebar; for flat menus use `MMenu`.
 */
const meta = {
  title: 'App Components/Navigation/Nav List',
  component: FlotoNavList,
  loaders: [waitForLucide()],
  argTypes: {
    groups: { control: 'object', description: '`[{ key, name, items: [] }]`. Extra fields reach `#group-icon`.' },
    itemKey: { control: 'text', description: 'Unique field on every item (menu keys).' },
    ariaLabel: { control: 'text' },
    emptyMessage: { control: 'text', description: 'Shown by `FlotoNoData` when there are no groups.' },
    row: { control: false, description: '`{ item, group }` — the row content.', table: { category: 'Slots' } },
    'group-icon': { control: false, description: '`{ group }` — glyph before the group name.', table: { category: 'Slots' } },
  },
  args: {
    groups: NAV_GROUPS,
    itemKey: 'navKey',
    ariaLabel: 'Dashboards',
    emptyMessage: 'No dashboard found',
  },
  render: (args) => ({
    components: { FlotoNavList },
    setup() {
      const active = ref('mine-0')
      return { args, active }
    },
    template: `
      <aside class="sb-frame flex flex-col" style="width:280px; height:420px; padding:0">
        <FlotoNavList v-bind="args">
          <template #group-icon="{ group }">
            <MIcon v-if="group.icon" :name="group.icon" size="md" class="text-(--neutral-regular)!" />
          </template>
          <template #row="{ item }">
            <div
              class="flex items-center h-full px-2.5 ps-8 rounded cursor-pointer truncate text-sm"
              :class="item.id === active ? 'bg-[var(--neutral-lightest)] font-semibold' : 'hover:bg-[var(--neutral-lightest)]'"
              @click="active = item.id"
            >{{ item.name }}</div>
          </template>
        </FlotoNavList>
      </aside>`,
  }),
}
export default meta

export const Playground = {}

/** Click a group header to collapse it; its rows unmount, the count stays. */
export const CollapseGroup = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await canvas.findByText('Change Calendar')
    await userEvent.click(canvas.getByText('Shared With Me'))
    await waitFor(() => expect(canvas.queryByText('Change Calendar')).toBeNull())
    await expect(canvas.getByText('My Open Tickets')).toBeInTheDocument()
    await userEvent.click(canvas.getByText('Shared With Me'))
    await expect(await canvas.findByText('Change Calendar')).toBeInTheDocument()
  },
}

/** 400 rows: only the visible window (+ buffer) is in the DOM. */
export const LargeWindowedList = {
  args: { groups: NAV_GROUPS_LARGE },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await canvas.findByText('Department dashboard #1')
    await expect(canvasElement.querySelectorAll('.ant-menu-item').length).toBeLessThan(60)
    await expect(canvas.queryByText('Department dashboard #400')).toBeNull()
  },
}

export const Empty = { args: { groups: [] } }

export const WithoutGroupIcons = {
  args: { groups: NAV_GROUPS.map(({ icon, ...g }) => g) },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoNavList')
