import FlotoAdminPage from '@components/_base-admin-page.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Page frame for Admin screens: a fixed-height view with a `#header-content`
 * area and a scrolling body (or a non-scrolling flex body with `removeScroll`,
 * for pages whose content — usually `FlotoCrudContainer` — scrolls itself).
 * Registered as `AdminPage`. Not for module list/detail pages, which use their
 * own page header.
 *
 * `backLink`, `hideBreadcrumb` and `showDivider` are accepted but currently inert
 * (the admin header is commented out mid-migration).
 */
const meta = {
  title: 'App Components/Layout/Admin Page',
  component: FlotoAdminPage,
  parameters: { layout: 'fullscreen' },
  argTypes: {
    removeScroll: { control: 'boolean', description: 'Body is a flex column without its own scroll view' },
    backLink: { control: 'text', description: 'Inert while the admin header is disabled' },
    hideBreadcrumb: { control: 'boolean', description: 'Inert while the admin header is disabled' },
    showDivider: { control: 'boolean', description: 'Inert while the admin header is disabled' },
    'header-content': { control: false, description: 'Title / toolbar above the body', table: { category: 'Slots' } },
    default: { control: false, description: 'Page body', table: { category: 'Slots' } },
  },
  args: { removeScroll: false, hideBreadcrumb: false, showDivider: true },
  render: (args) => ({
    components: { FlotoAdminPage },
    setup: () => ({
      args,
      rows: [
        ['Service Desk', 'Default group for incoming requests', 12],
        ['Network Team', 'Routers, switches, VPN and Wi-Fi', 6],
        ['Database Team', 'Oracle, PostgreSQL and SQL Server', 4],
        ['Field Support', 'Desk-side support in all offices', 9],
        ['Security Operations', 'Vulnerability and incident response', 5],
      ],
    }),
    template: `
      <div style="height:520px" class="flex flex-col">
        <FlotoAdminPage v-bind="args">
          <template #header-content>
            <div class="flex items-center justify-between px-4 pt-4">
              <div>
                <h4 class="mb-1">Technician Groups</h4>
                <div class="text-neutral-regular text-sm">Group technicians to route and assign tickets.</div>
              </div>
              <MButton>Add Technician Group</MButton>
            </div>
          </template>
          <div class="px-4 w-full">
            <div v-for="[name, desc, count] in rows" :key="name" class="sb-frame mb-3 flex items-center justify-between">
              <div><div class="font-medium">{{ name }}</div><div class="text-sm text-neutral-regular">{{ desc }}</div></div>
              <MTag :closable="false">{{ count }} technicians</MTag>
            </div>
          </div>
        </FlotoAdminPage>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Content scrolls itself — the frame does not add a scroll view. */
export const RemoveScroll = { name: 'Remove scroll', args: { removeScroll: true } }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'AdminPage')
