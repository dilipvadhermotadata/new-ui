import { rulesStory } from '../../_proposed/RulesView'
import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import MComment from '@ui/components/Comment/Comment.vue'
import MButton from '@ui/components/Button/Button.vue'
import { AGENTS } from '@sb/fixtures/data-display.js'
import { PEOPLE } from '../../_proposed/samples'
import DsEmailThread from '../../_proposed/DsEmailThread.vue'

/**
 * A single entry in a conversation — author, avatar, time, content and
 * actions. One message per comment: the product never nests comments.
 * The ticket conversation is the flat v2 list (`components/conversation/v2`, see Email Thread);
 * MComment shows single messages (conversation drawer, reply box, email notification).
 * For a chronological audit trail use `MTimeline` instead.
 */
const meta = {
  title: 'Components/Comment',
  component: MComment,
  argTypes: {
    author: { control: 'text', description: 'Author name (or `#author` slot)' },
    avatarSrc: { control: 'text', description: 'Avatar image URL (or `#avatar` slot)' },
    datetime: { control: 'text', description: 'Time label (or `#datetime` slot)' },
    content: { control: 'text', description: 'Message body', table: { category: 'Slots' } },
    actions: { control: false, description: 'Action links under the content (Reply, Edit…)', table: { category: 'Slots' } },
    avatar: { control: false, description: 'Custom avatar', table: { category: 'Slots' } },
    default: { control: false, description: 'Not used: the product never nests comments (one message per comment)', table: { category: 'Slots' } },
  },
  args: {
    author: AGENTS[0].name,
    avatarSrc: AGENTS[0].avatar,
    datetime: 'Today, 10:42 AM (5 minutes ago)',
    content: 'Hi Meera, I have pushed VPN client 7.4.2 to your laptop. Could you reconnect and confirm whether the drops continue?',
  },
  render: (args) => ({
    components: { MComment },
    setup: () => ({ args }),
    template: `
      <div style="max-width:640px">
        <MComment :author="args.author" :avatar-src="args.avatarSrc" :datetime="args.datetime">
          <template #content><p>{{ args.content }}</p></template>
          <template #actions><a href="javascript:;">Reply</a><a href="javascript:;">Edit</a></template>
        </MComment>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const Minimal = {
  render: () => ({
    components: { MComment },
    template: `
      <MComment author="System" datetime="Yesterday, 18:00">
        <template #content><p>Request moved to <b>Resolved</b> automatically after 72h without requester response.</p></template>
      </MComment>`,
  }),
}

export const InitialsAvatar = {
  render: () => ({
    components: { MComment },
    template: `
      <MComment author="Meera Iyer (Requester)" datetime="Today, 10:15 AM">
        <template #avatar><MAvatar :size="32" style="background:#8e5ad6">MI</MAvatar></template>
        <template #content><p>VPN keeps disconnecting every 10 minutes since yesterday's Windows update.</p></template>
      </MComment>`,
  }),
}

const ARNAV = { name: 'Arnav Desai', email: 'arnav.desai@motadata.com', tone: 'amber' }
const SARAH = { name: 'Sarah Chen', email: 'sarah.chen@motadata.com', tone: 'blue' }
const PRIYA = { name: 'Priya Sharma', email: 'priya.sharma@motadata.com', src: PEOPLE.find((x) => x.name === 'Priya Sharma').src }
const EMAIL_THREAD = [
  { id: 'e1', kind: 'email', author: SARAH, day: '4 Days Ago', time: '4 days ago', to: ['servicedesk@motadata.com'], subject: 'Migrate the Finance file server to the new cluster', text: 'We need the Finance file server moved to the new storage cluster before month end. Can you share a plan?' },
  { id: 'e2', kind: 'email', author: ARNAV, day: '4 Days Ago', time: '4 days ago', to: ['sarah.chen@motadata.com'], text: 'Received. I will check the current shares and come back with a plan by Friday.' },
  { id: 'e3', kind: 'note', author: PRIYA, day: '3 Days Ago', time: '3 days ago', text: 'Storage team confirmed 4 TB is free on the new cluster.' },
  { id: 'e4', kind: 'email', author: SARAH, day: '3 Days Ago', time: '3 days ago', to: ['arnav.desai@motadata.com'], cc: ['ops.team@motadata.com'], text: 'Please also include the Payroll share; it lives on the same server.', inReplyTo: 'e2' },
  { id: 'e5', kind: 'email', author: ARNAV, day: '2 Days Ago', time: '2 days ago', to: ['sarah.chen@motadata.com', 'ops.team@motadata.com'], cc: ['infrastructure.team@motadata.com', 'storage.team@motadata.com'],
    text: "Thanks for reaching out! I've reviewed your requirements and prepared a migration plan. The attached documents outline the implementation steps and timeline.",
    quote: 'On Mon, Sarah Chen wrote:\nPlease also include the Payroll share; it lives on the same server.',
    attachments: [{ name: 'task-changes.doc', size: '674 KB' }, { name: 'network-diagnosis.pdf', size: '2 MB' }], inReplyTo: 'e4' },
  { id: 'e6', kind: 'note', author: ARNAV, day: 'Yesterday', time: '1 day ago', text: 'Migration testing scheduled for this weekend. Will update the requester once we complete the initial deployment phase.' },
  { id: 'e7', kind: 'email', author: ARNAV, day: 'Today', time: '8 hours ago', to: ['saahil.pandya@motadata.com', 'keertan@motadata.com'], cc: ['database.team@motadata.com', 'sarah.chen@motadata.com'],
    text: "Initial deployment completed successfully. I've attached the post-deployment report and monitoring dashboard access credentials. Please review and let me know if you need any adjustments." },
]

/**
 * Product pattern: the ticket conversation as a normal email thread (the product's new conversation view).
 * One flat list in time order under date dividers; older activity folds behind "N activities".
 * Hover an email for Reply / Forward: the reply is written under that email and says which email it answers.
 */
export const EmailThread = {
  render: () => ({
    components: { DsEmailThread },
    setup: () => ({ items: EMAIL_THREAD }),
    template: `<div style="max-width:860px"><DsEmailThread :items="items" /></div>`,
  }),
}

/** Interaction: typing a reply and posting it adds it as the next message in the list (never inside the first one, as in the product). */
export const PostReply = {
  render: () => ({
    components: { MComment, MButton },
    setup() {
      const replies = ref([])
      const draft = ref('')
      const post = () => {
        if (!draft.value.trim()) return
        replies.value.push(draft.value.trim())
        draft.value = ''
      }
      return { replies, draft, post, a: { name: 'Priya Sharma', avatar: PEOPLE.find((x) => x.name === 'Priya Sharma').src } }
    },
    template: `
      <div style="max-width:640px">
        <MComment author="Meera Iyer · Requester" datetime="Today, 10:15 AM">
          <template #avatar><MAvatar :size="32" style="background:#8e5ad6">MI</MAvatar></template>
          <template #content><p>Outlook is not syncing the Finance shared mailbox.</p></template>
        </MComment>
        <MComment v-for="(r, i) in replies" :key="i" :author="a.name" :avatar-src="a.avatar" datetime="just now">
          <template #content><p>{{ r }}</p></template>
        </MComment>
        <div class="sb-row" style="margin-top:8px">
          <input v-model="draft" aria-label="Reply" class="ant-input" style="flex:1" placeholder="Write a reply…" />
          <MButton @click="post">Post</MButton>
        </div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.type(canvas.getByRole('textbox', { name: /reply/i }), 'Re-added your mailbox permissions, please restart Outlook.')
    await userEvent.click(canvas.getByRole('button', { name: /post/i }))
    await waitFor(async () => expect(await canvas.findByText(/Re-added your mailbox permissions/)).toBeVisible())
    await expect(canvasElement.querySelectorAll('.ant-comment')).toHaveLength(2)
  },
}

// Patterns that are NOT part of the design system (shown disabled, as a record only).
/** Wraps a story that is NOT part of the design system: note on top, greyed body that cannot be clicked or focused. */
const notInDs = (why, inner) => `<div class="sb-not-in-ds">
      <p class="sb-not-in-ds__note" role="note"><b>Not part of the design system.</b> ${why} Shown as a record only: do not build or use it.</p>
      <div class="sb-not-in-ds__body" inert aria-hidden="true">${inner}</div>
    </div>`

/**
 * NOT PART OF THE DESIGN SYSTEM (checked in the product code 2026-12-11): no screen nests one MComment inside another.
 * The ticket conversation is the flat v2 list (components/conversation/v2/conversation-container-v2.vue): see Email Thread.
 */
export const TicketConversationThread = {
  name: 'Ticket Conversation Thread (not in the design system)',
  parameters: { docs: { description: { story: 'Not part of our design system: the product never nests replies inside a comment. The ticket conversation is a flat list in time order (see Email Thread).' } } },
  render: () => ({
    components: { MComment },
    // Real sample photos for the two agents (same people as the Avatar pages); Meera has no photo (initials).
    setup: () => ({ a: ['Priya Sharma', 'Rahul Mehta'].map((n) => ({ name: n, avatar: PEOPLE.find((x) => x.name === n).src })) }),
    template: notInDs('The product never nests replies inside a comment: the ticket conversation is a flat list in time order (see Email Thread).', `
      <div style="max-width:680px">
        <MComment author="Meera Iyer · Requester" datetime="Today, 10:15 AM">
          <template #avatar><MAvatar :size="32" style="background:#8e5ad6">MI</MAvatar></template>
          <template #content>
            <p>VPN keeps disconnecting every 10 minutes since yesterday's Windows update. I lose my Teams calls each time.</p>
          </template>
          <template #actions><a href="javascript:;">Reply</a></template>

          <MComment :author="a[0].name + ' · Technician'" :avatar-src="a[0].avatar" datetime="Today, 10:42 AM">
            <template #content>
              <p>Thanks Meera. I have pushed VPN client 7.4.2 to <b>LAPTOP-AHM-0381</b>. Please reconnect and let me know.</p>
            </template>
            <template #actions><a href="javascript:;">Reply</a><a href="javascript:;">Edit</a></template>

            <MComment author="Meera Iyer · Requester" datetime="Today, 11:30 AM">
              <template #avatar><MAvatar :size="32" style="background:#8e5ad6">MI</MAvatar></template>
              <template #content><p>Connected for an hour now without a drop. Looks fixed, thank you!</p></template>
            </MComment>
          </MComment>

          <MComment :author="a[1].name + ' · Network Team'" :avatar-src="a[1].avatar" datetime="Today, 11:05 AM">
            <template #content>
              <p style="background:#fff8e6;padding:6px 8px;border-radius:4px"><MIcon name="lock" size="sm" /> <i>Private note:</i> Same issue reported from 6 other Windows 11 machines — linking to problem PRB-210.</p>
            </template>
          </MComment>
        </MComment>
      </div>`),
  }),
}

/**
 * A long back-and-forth: each message answers the one before it (9 replies deep).
 * The product nests every reply inside the previous one, so the text column narrows with each level.
 */
const LONG_THREAD = [
  ['Meera Iyer · Requester', '09:02 AM', 'Outlook will not open the Finance shared mailbox since this morning.'],
  ['Priya Sharma · Technician', '09:10 AM', 'Can you tell me the exact error you see?'],
  ['Meera Iyer · Requester', '09:14 AM', '"Cannot expand the folder. The set of folders cannot be opened."'],
  ['Priya Sharma · Technician', '09:21 AM', 'I have re-added your permissions. Please restart Outlook.'],
  ['Meera Iyer · Requester', '09:35 AM', 'Restarted, still the same error.'],
  ['Rahul Mehta · Network Team', '09:48 AM', 'The mailbox is on the old Exchange server; moving it now. About 20 minutes.'],
  ['Meera Iyer · Requester', '10:20 AM', 'It opens now, but the Inbox is empty.'],
  ['Priya Sharma · Technician', '10:26 AM', 'Items are still syncing after the move. Give it 10 more minutes.'],
  ['Meera Iyer · Requester', '10:41 AM', 'Everything is there now. Thank you both!'],
  ['Priya Sharma · Technician', '10:43 AM', 'Great. I will close the ticket tonight unless you need anything else.'],
]
const longThreadTemplate = (i = 0) => {
  if (i >= LONG_THREAD.length) return ''
  const [author, time, text] = LONG_THREAD[i]
  const name = author.split(' · ')[0]
  const avatar = name === 'Meera Iyer' ? `<template #avatar><MAvatar :size="32" style="background:#8e5ad6">MI</MAvatar></template>` : ''
  const src = name === 'Meera Iyer' ? '' : ` :avatar-src="photo('${name}')"`
  return `<MComment author="${author}" datetime="Today, ${time}"${src}>${avatar}<template #content><p>${text}</p></template><template #actions><a href="javascript:;">Reply</a></template>${longThreadTemplate(i + 1)}</MComment>`
}

/**
 * NOT PART OF THE DESIGN SYSTEM (user decision 2026-12-11): the product's conversation has no long reply chains,
 * so this pattern is switched off. Kept only as a record: greyed out, not clickable, hidden from keyboard and screen readers.
 */
export const LongThread = {
  name: 'Long Thread (not in the design system)',
  parameters: { docs: { description: { story: 'Not part of our design system: the product conversation has no long reply chains (10 levels of reply-to-reply). Shown disabled as a record only; do not build or use it.' } } },
  render: () => ({
    components: { MComment },
    setup: () => ({ photo: (n) => PEOPLE.find((x) => x.name === n).src }),
    template: notInDs('The product conversation has no long reply chains, so this pattern is switched off.', `<div style="max-width:680px">${longThreadTemplate()}</div>`),
  }),
}

/** Comment has no style props: only content shapes. */
export const Rules = rulesStory('Comment')

export const AllVariants = allVariants({
  component: MComment,
  name: 'MComment',
  slot: 'Restarted the service; monitoring now.',
  wrap: box(320),
  sections: [
    {
      title: 'Content',
      items: [
        { label: 'author + datetime', props: { author: 'Priya Sharma', datetime: '2 hours ago' } },
        { label: 'text only', props: {} },
      ],
    },
  ],
})

// Last story: CODE SUGGESTED rules (stories/_proposed/rules-code-c.js).
