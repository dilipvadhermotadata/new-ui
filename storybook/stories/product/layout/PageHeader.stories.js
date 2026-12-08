import { expect, within, userEvent, waitFor } from 'storybook/test'
import FlotoPageHeader from '@components/_base-page-header.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Header row at the top of every product page and drawer: optional back link,
 * a title that truncates (with a tooltip carrying the full text), and slots for
 * actions, metadata and extra rows. Titles over 100 characters are cut with `...`.
 *
 * Use it for page/panel titles. For a section heading *inside* a page use plain
 * typography; for a tabbed module header add `FlotoModuleTabs` below it.
 */
const meta = {
  title: 'App Components/Layout/Page Header',
  component: FlotoPageHeader,
  argTypes: {
    title: { control: 'text', description: 'Title text. Over 100 chars is trimmed with `...`; full text shows in a tooltip.' },
    backLink: { control: 'object', description: 'Route (string or location object). Renders `FlotoBackButton` before the title.' },
    useDivider: { control: 'boolean', description: 'Draw an `MDivider` under the header.' },
    isAdditionalInfoExpanded: { control: 'boolean', description: 'Removes the divider bottom margin (when an expanded info row follows).' },
    usePadding: { control: 'boolean', description: 'Horizontal padding on the header column (`p-3`); `false` gives `px-0`.' },
    default: { control: false, description: 'Content below the title (sub-title, metadata).', table: { category: 'Slots' } },
    'back-button': { control: false, description: 'Replace the back button.', table: { category: 'Slots' } },
    'before-title': { control: false, description: 'Before the title (icons, badges).', table: { category: 'Slots' } },
    'resource-name': { control: false, description: 'Inline before the title text (e.g. ticket ID).', table: { category: 'Slots' } },
    'title-append': { control: false, description: 'After the title (tags, status).', table: { category: 'Slots' } },
    'after-title': { control: false, description: 'Right-aligned actions.', table: { category: 'Slots' } },
    'additional-rows': { control: false, description: 'Extra `MCol` rows inside the header row.', table: { category: 'Slots' } },
  },
  args: {
    title: 'Service Level Agreements',
    backLink: undefined,
    useDivider: false,
    isAdditionalInfoExpanded: false,
    usePadding: true,
  },
  render: (args) => ({
    components: { FlotoPageHeader },
    setup: () => ({ args }),
    template: '<div style="max-width:960px"><FlotoPageHeader v-bind="args" /></div>',
  }),
}
export default meta

export const Playground = {}

export const WithBackLink = {
  args: { title: 'Edit Workflow — Auto-assign VPN incidents', backLink: '/admin/workflows', useDivider: true },
}

/** Typical list-page header: title, actions on the right, divider below. */
export const WithActions = {
  render: () => ({
    template: `
      <div style="max-width:960px">
        <FlotoPageHeader title="Incidents" use-divider>
          <template #after-title>
            <div class="flex items-center gap-2">
              <MButton variant="neutral-lightest" :shadow="false">
                <MIcon name="file-export" class="mr-1" /> Export
              </MButton>
              <MButton id="create-btn">Create Incident</MButton>
            </div>
          </template>
        </FlotoPageHeader>
      </div>`,
  }),
}

/** Detail-page header: back link, ticket ID, status tag and a metadata line. */
export const TicketDetail = {
  render: () => ({
    template: `
      <div style="max-width:960px">
        <FlotoPageHeader back-link="/tickets" title="Unable to connect to VPN from home office" use-divider>
          <template #resource-name>
            <span class="text-neutral-light mr-2 font-normal">INC-1042</span>
          </template>
          <template #title-append>
            <MTag class="ml-2" color="processing" :closable="false">In Progress</MTag>
          </template>
          <template #after-title>
            <MButton variant="neutral-lightest" :shadow="false">Watch</MButton>
          </template>
          <small class="text-neutral-light">
            Requested by Priya Nair · Finance · Created 2 hours ago
          </small>
        </FlotoPageHeader>
      </div>`,
  }),
}

/**
 * Long titles truncate to one line; past 100 characters the text itself is cut.
 *
 * Known quirk (product): the inner row uses `flex-no-wrap`, which is not a
 * Tailwind v4 utility, so in narrow containers the back button wraps onto its
 * own line above a long title.
 */
export const LongTitleTruncation = {
  args: {
    backLink: '/tickets',
    title:
      'Quarter-close blocker: Finance users on 3rd floor guest Wi-Fi cannot authenticate to GlobalProtect VPN after MFA approval (error 691), affecting SAP production access for 14 people',
  },
  render: (args) => ({
    components: { FlotoPageHeader },
    setup: () => ({ args }),
    template: '<div style="width:520px" class="sb-frame"><FlotoPageHeader v-bind="args" /></div>',
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const text = await canvas.findByText(/^Quarter-close blocker/)
    await expect(text.textContent.trim().endsWith('...')).toBe(true)
    await expect(text.textContent.trim().length).toBe(103)
    await userEvent.hover(text)
    await waitFor(() =>
      expect(within(document.body).getByText(/affecting SAP production access for 14 people$/)).toBeInTheDocument()
    )
  },
}

export const NoPadding = { args: { usePadding: false, useDivider: true, title: 'Embedded panel header' } }

export const CustomBackButton = {
  render: () => ({
    template: `
      <div style="max-width:960px">
        <FlotoPageHeader title="Change CHG-208 — Core switch firmware upgrade">
          <template #back-button>
            <MButton variant="text" :shadow="false" size="small" class="mx-1">
              <MIcon name="times" />
            </MButton>
          </template>
        </FlotoPageHeader>
      </div>`,
  }),
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoPageHeader', { only: ['useDivider', 'usePadding'] })
