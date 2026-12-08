import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import { MList, MListItem, MListItemMeta } from '@ui/components/List'
import MTag from '@ui/components/Tags/Tag.vue'
import { AGENTS, TICKETS, STATUS_TAG } from '@sb/fixtures/data-display.js'

/**
 * A simple vertical list of homogeneous items — recent tickets, technicians,
 * attachments. Rows are rendered through the `#item` slot (`{ item }`) using
 * `MListItem` + `MListItemMeta`. For sortable/filterable columns use `MTable`
 * (or `FlotoCrudContainer`) instead.
 *
 * Note: `split` has no default, so rows have **no dividers** unless `split` is set.
 */
const meta = {
  title: 'Components/List',
  component: MList,
  subcomponents: { MListItem, MListItemMeta },
  argTypes: {
    data: { control: 'object', description: 'Rows (required)' },
    bordered: { control: 'boolean', table: { defaultValue: { summary: 'false' } } },
    split: { control: 'boolean', description: 'Divider between rows', table: { defaultValue: { summary: 'false' } } },
    itemLayout: { control: 'inline-radio', options: ['horizontal', 'vertical'], table: { defaultValue: { summary: 'horizontal' } } },
    pagination: { control: 'object', description: '`false` or Ant pagination config (`{ pageSize }`)', table: { defaultValue: { summary: 'false' } } },
    paginationPosition: { control: 'inline-radio', options: [undefined, 'top', 'bottom', 'both'] },
    grid: { control: 'object', description: 'Ant grid config, e.g. `{ gutter: 16, column: 3 }`' },
    rowKey: { control: false, description: 'Row key function. Default: `item.key || item.id`' },
    locale: { control: false, description: 'Declared as String; Ant expects `{ emptyText }`' },
    loading: { control: 'boolean', description: 'Falls through to Ant `loading` (not a declared prop)' },
    item: { control: false, description: 'Row renderer, receives `{ item }`', table: { category: 'Slots' } },
    header: { control: false, table: { category: 'Slots' } },
    footer: { control: false, table: { category: 'Slots' } },
    loadMore: { control: false, table: { category: 'Slots' } },
  },
  args: {
    data: TICKETS.slice(0, 4),
    bordered: true,
    split: true,
    itemLayout: 'horizontal',
    pagination: false,
    loading: false,
  },
  render: (args) => ({
    components: { MList, MListItem, MListItemMeta, MTag },
    setup: () => ({ args, STATUS_TAG }),
    template: `
      <div style="width:620px">
        <MList v-bind="args">
          <template #item="{ item }">
            <MListItem>
              <MListItemMeta>
                <template #title><a href="javascript:;">{{ item.displayName }}</a> · {{ item.subject }}</template>
                {{ item.requester }} · {{ item.group }} · {{ item.createdAt }}
              </MListItemMeta>
              <template #actions>
                <MTag :closable="false" :variant="STATUS_TAG[item.status]">{{ item.status }}</MTag>
              </template>
            </MListItem>
          </template>
        </MList>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const WithAvatarAndActions = {
  render: () => ({
    components: { MList, MListItem, MListItemMeta },
    setup: () => ({ agents: AGENTS.slice(0, 4) }),
    template: `
      <div style="width:560px">
        <MList :data="agents" split>
          <template #header><b>Technicians — Service Desk</b></template>
          <template #item="{ item }">
            <MListItem>
              <MListItemMeta :avatar-src="item.avatar">
                <template #title>{{ item.name }}</template>
                {{ item.role }} · {{ item.group }}
              </MListItemMeta>
              <template #actions>
                <a href="javascript:;">Assign</a>
                <a href="javascript:;">Profile</a>
              </template>
            </MListItem>
          </template>
        </MList>
      </div>`,
  }),
}

export const Vertical = {
  render: () => ({
    components: { MList, MListItem, MListItemMeta },
    setup: () => ({ rows: TICKETS.slice(0, 2), agents: AGENTS }),
    template: `
      <div style="width:620px">
        <MList :data="rows" item-layout="vertical" split bordered>
          <template #item="{ item }">
            <MListItem>
              <MListItemMeta :avatar-src="agents[0].avatar">
                <template #title><a href="javascript:;">{{ item.displayName }}: {{ item.subject }}</a></template>
                Reported by {{ item.requester }} · {{ item.createdAt }}
              </MListItemMeta>
              Users across the {{ item.group }} queue reported this issue. Initial triage shows it started after the latest patch cycle.
              <template #actions>
                <span><MIcon name="message-square" size="sm" /> 4</span>
                <span><MIcon name="paperclip" size="sm" /> 2</span>
              </template>
              <template #extraContent>
                <div style="width:120px;height:72px;background:#eef2f6;border-radius:4px;display:flex;align-items:center;justify-content:center"><MIcon name="image" size="2x" /></div>
              </template>
            </MListItem>
          </template>
        </MList>
      </div>`,
  }),
}

export const Loading = { args: { loading: true } }

export const Empty = { args: { data: [] } }

export const HeaderAndFooter = {
  render: () => ({
    components: { MList, MListItem },
    setup: () => ({ files: ['vpn-client-log.txt (24 KB)', 'screenshot-error.png (310 KB)', 'event-viewer-export.evtx (1.2 MB)'].map((name, id) => ({ id, name })) }),
    template: `
      <div style="width:420px">
        <MList :data="files" bordered split>
          <template #header><b>Attachments</b></template>
          <template #item="{ item }">
            <MListItem><MIcon name="paperclip" size="sm" style="margin-inline-end:8px" />{{ item.name }}</MListItem>
          </template>
          <template #footer><a href="javascript:;">Download all</a></template>
        </MList>
      </div>`,
  }),
}

export const GridLayout = {
  render: () => ({
    components: { MList, MListItem },
    setup: () => ({ agents: AGENTS }),
    template: `
      <div style="width:640px">
        <MList :data="agents" :grid="{ gutter: 12, column: 3 }">
          <template #item="{ item }">
            <MListItem>
              <MCard :body-style="{ padding: '12px' }">
                <div style="display:flex;gap:8px;align-items:center">
                  <MAvatar :size="32" :src="item.avatar" :alt="item.name" />
                  <div><div style="font-weight:500">{{ item.name }}</div><small class="text-neutral">{{ item.group }}</small></div>
                </div>
              </MCard>
            </MListItem>
          </template>
        </MList>
      </div>`,
  }),
}

/** Interaction: pagination moves to page 2 and shows the next rows. */
export const Paginated = {
  args: { data: TICKETS, pagination: { pageSize: 3, size: 'small' } },
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText(/INC-1042/)).toBeVisible())
    await userEvent.click(canvasElement.querySelector('.ant-pagination-item-2'))
    await waitFor(() => expect(canvas.getByText(/INC-1045/)).toBeVisible())
    await expect(canvas.queryByText(/INC-1042/)).toBeNull()
  },
}

const vsListData = AGENTS.slice(0, 3).map((a) => ({ id: a.id, title: a.name, description: a.role }))
const VsList = V.defineComponent({
  inheritAttrs: false,
  setup: (_, { attrs }) => () =>
    V.h(MList, { data: vsListData, ...attrs }, {
      item: ({ item }) => V.h(MListItem, null, () => V.h(MListItemMeta, { title: item.title, description: item.description })),
    }),
})

/** Bordered, layout, split and pagination, with product usage. */
export const AllVariants = allVariants({
  component: VsList,
  name: 'MList',
  wrap: box(280),
  sections: [
    { prop: 'bordered', default: 'false', values: [false, true] },
    { prop: 'split', hint: 'divider between rows', default: 'true', values: [true, false] },
    { prop: 'itemLayout', default: 'horizontal', values: ['horizontal', 'vertical'] },
    { title: 'pagination', items: [{ label: 'pagination (2 per page)', props: { pagination: { pageSize: 2, size: 'small' } } }] },
  ],
})
