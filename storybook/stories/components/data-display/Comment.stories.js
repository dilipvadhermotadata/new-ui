import { rulesStory } from '../../_proposed/RulesView'
import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import MComment from '@ui/components/Comment/Comment.vue'
import MButton from '@ui/components/Button/Button.vue'
import { AGENTS } from '@sb/fixtures/data-display.js'

/**
 * A single entry in a conversation — author, avatar, time, content and
 * actions. Nest comments in the default slot to show replies. The product's
 * ticket conversation (`components/conversation`) is built on this.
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
    default: { control: false, description: 'Nested replies', table: { category: 'Slots' } },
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

/** Product pattern: a ticket conversation thread with nested replies. */
export const TicketConversationThread = {
  render: () => ({
    components: { MComment },
    setup: () => ({ a: AGENTS }),
    template: `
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
      </div>`,
  }),
}

/** Interaction: typing a reply and posting it appends a new comment to the thread. */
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
      return { replies, draft, post, a: AGENTS[0] }
    },
    template: `
      <div style="max-width:640px">
        <MComment author="Meera Iyer · Requester" datetime="Today, 10:15 AM">
          <template #avatar><MAvatar :size="32" style="background:#8e5ad6">MI</MAvatar></template>
          <template #content><p>Outlook is not syncing the Finance shared mailbox.</p></template>
          <MComment v-for="(r, i) in replies" :key="i" :author="a.name" :avatar-src="a.avatar" datetime="just now">
            <template #content><p>{{ r }}</p></template>
          </MComment>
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

const vsCommentNested = V.defineComponent({
  setup: () => () =>
    V.h(MComment, { author: 'Priya Sharma', datetime: '2 hours ago' }, () => [
      'Restarted the service; monitoring now.',
      V.h(MComment, { author: 'Rahul Mehta', datetime: '1 hour ago' }, () => 'Confirmed, the link is back up.'),
    ]),
})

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
        { label: 'nested reply', component: vsCommentNested },
      ],
    },
  ],
})

// Last story: CODE SUGGESTED rules (stories/_proposed/rules-code-c.js).
