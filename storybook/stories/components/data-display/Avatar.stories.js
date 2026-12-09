import { rulesStory } from '../../_proposed/RulesView'
import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { expect, within, waitFor } from 'storybook/test'
import MAvatar from '@ui/components/Avatar/Avatar.vue'
import { AGENTS } from '@sb/fixtures/data-display.js'

/**
 * Avatars represent a person or an entity (requester, technician, group).
 * Show a photo when one exists, otherwise initials or an icon. In product
 * screens prefer `FlotoUserAvatar`, which resolves the user by id and falls
 * back to initials automatically — use `MAvatar` directly only for static content.
 */
const meta = {
  title: 'Components/Avatar',
  component: MAvatar,
  argTypes: {
    size: {
      control: 'select',
      options: [24, 32, 40, 50, 64, 'small', 'default', 'large'],
      description: 'Pixel size, or one of `small` | `default` | `large`.',
      table: { defaultValue: { summary: '50' } },
    },
    shape: {
      control: 'inline-radio',
      options: ['circle', 'square'],
      table: { defaultValue: { summary: 'circle' } },
    },
    src: { control: 'text', description: 'Image URL. Falls back to the slot when the image fails to load.' },
    alt: { control: 'text', table: { defaultValue: { summary: 'Avatar' } } },
    icon: {
      control: false,
      description: 'Passed through to Ant `icon`. Prefer the `#icon` slot with an `MIcon`.',
    },
    default: { control: 'text', description: 'Initials / text content (default slot)', table: { category: 'Slots' } },
    iconSlot: { name: 'icon', control: false, description: 'Icon shown instead of the text content', table: { category: 'Slots' } },
  },
  // As the product shows avatars: every one goes through FlotoUserAvatar → shape="square".
  args: {
    size: 32,
    shape: 'square',
    src: '',
    alt: 'Priya Sharma',
    default: 'PS',
  },
  render: (args) => ({
    components: { MAvatar },
    setup: () => ({ args }),
    template: `<MAvatar v-bind="{ ...args, src: args.src || undefined }">{{ args.default }}</MAvatar>`,
  }),
}
export default meta

export const Playground = {}

export const Sizes = {
  render: () => ({
    components: { MAvatar },
    template: `
      <div class="sb-row">
        <!-- The sizes the product passes to FlotoUserAvatar, all square as in the product. -->
        <MAvatar shape="square" :size="20">PS</MAvatar>
        <MAvatar shape="square" size="small">PS</MAvatar>
        <MAvatar shape="square" :size="24">PS</MAvatar>
        <MAvatar shape="square" :size="25">PS</MAvatar>
        <MAvatar shape="square" :size="32">PS</MAvatar>
        <MAvatar shape="square" :size="70">PS</MAvatar>
      </div>`,
  }),
}

export const Shapes = {
  render: () => ({
    components: { MAvatar },
    setup: () => ({ a: AGENTS[1] }),
    template: `
      <div class="sb-row">
        <MAvatar shape="circle" :size="48" :src="a.avatar" :alt="a.name" />
        <MAvatar shape="square" :size="48" :src="a.avatar" :alt="a.name" />
        <MAvatar shape="circle" :size="48">{{ a.initials }}</MAvatar>
        <MAvatar shape="square" :size="48">{{ a.initials }}</MAvatar>
      </div>`,
  }),
}

/** The three content types: photo, initials and icon. */
export const ContentTypes = {
  render: () => ({
    components: { MAvatar },
    setup: () => ({ agents: AGENTS }),
    template: `
      <div class="sb-col">
        <div class="sb-label">Image</div>
        <div class="sb-row">
          <MAvatar v-for="a in agents" :key="a.id" :size="40" :src="a.avatar" :alt="a.name" />
        </div>
        <div class="sb-label">Initials</div>
        <div class="sb-row">
          <MAvatar v-for="a in agents" :key="a.id" :size="40" :style="{ backgroundColor: a.color }">{{ a.initials }}</MAvatar>
        </div>
        <div class="sb-label">Icon</div>
        <div class="sb-row">
          <MAvatar :size="40"><template #icon><MIcon name="user" /></template></MAvatar>
          <MAvatar :size="40" shape="square"><template #icon><MIcon name="users" /></template></MAvatar>
          <MAvatar :size="40" style="background-color:#14a37f"><template #icon><MIcon name="bot" /></template></MAvatar>
        </div>
      </div>`,
  }),
}

/** Broken image URL: the avatar falls back to its text content. */
export const ImageFallback = {
  render: () => ({
    components: { MAvatar },
    template: `
      <div class="sb-row">
        <MAvatar :size="48" src="data:image/png;base64,broken" alt="Rahul Mehta">RM</MAvatar>
      </div>`,
  }),
}

/**
 * `MAvatar` has no group component. Stacks of assignees are composed with
 * negative margins and a trailing "+N" avatar for the overflow.
 */
export const StackedWithOverflow = {
  render: () => ({
    components: { MAvatar },
    setup: () => ({ shown: AGENTS.slice(0, 4), extra: AGENTS.length - 4 }),
    template: `
      <div style="display:flex;align-items:center">
        <MAvatar
          v-for="(a, i) in shown"
          :key="a.id"
          :size="36"
          :src="a.avatar"
          :alt="a.name"
          :title="a.name"
          :style="{ marginInlineStart: i ? '-10px' : 0, border: '2px solid var(--page-background-color, #fff)' }"
        />
        <MAvatar :size="36" :title="extra + ' more'" style="margin-inline-start:-10px;border:2px solid var(--page-background-color, #fff);background:#dee5ed;color:#364658">+{{ extra }}</MAvatar>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText('+2')).toBeVisible())
    await expect(canvasElement.querySelectorAll('.ant-avatar')).toHaveLength(5)
  },
}

/** Text content scales down to fit the avatar. */
export const LongText = {
  render: () => ({
    components: { MAvatar },
    template: `
      <div class="sb-row">
        <MAvatar :size="40">Admin</MAvatar>
        <MAvatar :size="40">Service Desk</MAvatar>
        <MAvatar :size="64">Service Desk</MAvatar>
      </div>`,
  }),
}

const vsAvatarIcon = V.defineComponent({
  setup: () => () => V.h(MAvatar, { size: 40 }, { icon: () => V.h(V.resolveComponent('MIcon'), { name: 'user' }) }),
})
const vsAvatarImg = (name, i) => () => V.h(MAvatar, { size: 40, src: avatarSrcForSheet(name, i) })
import { avatarSrc as avatarSrcForSheet } from '@sb/fixtures/data-display.js'

/** Last on the page: which variant for which use case (CODE SUGGESTED; DEV SUGGESTED has its own page). */
export const Rules = rulesStory('Avatar')

/** Every shape, size and content type, with product usage. */
export const AllVariants = allVariants({
  component: MAvatar,
  name: 'MAvatar',
  slot: 'PS',
  base: { size: 40 },
  sections: [
    { prop: 'shape', default: 'circle', values: ['circle', 'square'] },
    { prop: 'size', hint: 'default is 50px', default: '50', values: ['small', 'default', 'large', 32, 40, 50, 64] },
    {
      title: 'Content',
      items: [
        { label: 'initials (default slot)', props: {} },
        { label: '#icon slot', component: vsAvatarIcon },
        { label: 'src (image)', component: V.defineComponent({ setup: () => vsAvatarImg('Priya Sharma', 0) }) },
      ],
    },
  ],
})
