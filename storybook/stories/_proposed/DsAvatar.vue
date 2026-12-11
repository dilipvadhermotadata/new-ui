<!--
  Proposed Avatar (Suggested Design System). A person or a thing: a photo, two letters (initials), or an icon.
  Square with rounded corners everywhere (our approach; the product's avatars are square today).

  name      person or thing: gives the letter, the accessible name and the colour
  src       photo URL; if it is missing or fails, the letter shows (never an empty box)
  initials  overrides the letters ("+N" for a count)
  icon      a thing rather than a person (team, group, service account): an icon on slate
  size      xs 20 | sm 24 | md 32 | lg 40 | xl 64       (default: sm)
            numbers and old names (25, 30, 35, 70, small, large…) snap to the nearest step
  role      requester (orange) | technician (blue): the colour says the role (approved prototype);
            other people keep the colour from their name
  empty     nobody: a dashed empty square ("Unassigned")
  tone      slate | blue | green | amber | rose | purple
            left unset it comes from the name, so one person is always one colour on every screen;
            slate is kept for "+N", things (icon) and no name
  status    online | offline   a dot on the bottom-right corner, ringed in the page colour (chat)
  editable  a pencil button on the corner (own profile): opens the file picker, emits select(file)

  Corners: 4px up to 32, 6px at 40, 8px at 64. Two letters (first and last name, "AD") at every size
  (approved prototype, 2026-12-11); one word gives its first two letters.
  All colours are full solid fills with white text, never light tints or see-through.
  Several people: <DsAvatarGroup>.
-->
<template>
  <span
    class="ds-avatar"
    :class="[`ds-avatar--${step}`, `ds-avatar--${shape}`, `ds-avatar--${toneName}`, empty && 'ds-avatar--empty']"
    role="img"
    :aria-label="label"
  >
    <span class="ds-avatar__box">
      <span v-if="empty" class="ds-avatar__empty" aria-hidden="true" />
      <img v-else-if="showImage" :src="src" alt="" @error="failed = true" />
      <span v-else-if="$slots.icon" class="ds-avatar__slot" aria-hidden="true"><slot name="icon" /></span>
      <DsIcon v-else-if="icon" :name="icon" class="ds-avatar__icon" />
      <span v-else-if="$slots.default || letter" class="ds-avatar__initials" aria-hidden="true"><slot>{{ letter }}</slot></span>
      <DsIcon v-else name="lucide-user" class="ds-avatar__icon" />
    </span>
    <span v-if="status" class="ds-avatar__status" :class="`ds-avatar__status--${status}`" :title="status === 'online' ? 'Online' : 'Offline'" />
    <button v-if="editable" type="button" class="ds-avatar__edit" :aria-label="editLabel" :title="editLabel" @click="pick">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10.75 2.75 13.25 5.25 6 12.5 3 13l.5-3z" /></svg>
      <input ref="file" type="file" accept="image/*" hidden @change="onFile" />
    </button>
  </span>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import DsIcon from './DsIcon.vue'
import { toneOf } from './avatarTone'
defineOptions({ name: 'DsAvatar' })
const STEPS = { xs: 20, sm: 24, md: 32, lg: 40, xl: 64 }
const props = defineProps({
  name: { type: String, default: '' },
  src: { type: String, default: undefined },
  initials: { type: String, default: undefined },
  icon: { type: String, default: undefined },
  size: { type: [String, Number], default: 'sm' },
  tone: { type: String, default: undefined, validator: (v) => ['slate', 'blue', 'green', 'amber', 'rose', 'purple'].includes(v) },
  /** Square for people and things. circle is kept only so old calls do not break; it renders square. */
  shape: { type: String, default: 'square', validator: (v) => ['circle', 'square'].includes(v) },
  status: { type: String, default: undefined, validator: (v) => ['online', 'offline'].includes(v) },
  editable: { type: Boolean, default: false },
  editLabel: { type: String, default: 'Change photo' },
  role: { type: String, default: undefined, validator: (v) => ['requester', 'technician'].includes(v) },
  empty: { type: Boolean, default: false },
})
const emit = defineEmits(['select'])
const failed = ref(false)
watch(() => props.src, () => (failed.value = false))
const showImage = computed(() => props.src && !failed.value)
/** Product sizes (small, 20, 24, 25, 32, 50, 70 …) snap to the nearest step. */
const step = computed(() => {
  const s = props.size
  if (STEPS[s]) return s
  const px = { small: 24, default: 32, medium: 32, large: 40 }[s] ?? Number(s)
  if (!px) return 'sm'
  return Object.entries(STEPS).reduce((best, [k, v]) => (Math.abs(v - px) < Math.abs(STEPS[best] - px) ? k : best), 'sm')
})
const isCount = computed(() => /^\+\d+$/.test(props.initials || props.name))
const letter = computed(() => {
  if (isCount.value) return props.initials || props.name
  if (props.initials) return props.initials.trim().slice(0, 2).toUpperCase()
  const words = props.name.trim().split(/\s+/).filter(Boolean)
  if (!words.length) return ''
  // always two letters: first + last name; one word ("Priya", "PS") gives its first two letters
  return (words.length > 1 ? words[0][0] + words[words.length - 1][0] : words[0].slice(0, 2)).toUpperCase()
})
/** Same name → same colour, everywhere (see avatarTone.js). */
const toneName = computed(() => {
  if (props.tone) return props.tone
  if (isCount.value || props.icon) return 'slate'
  if (props.role) return props.role === 'requester' ? 'amber' : 'blue'
  return toneOf(props.name)
})
const label = computed(() => {
  if (isCount.value) return `${(props.initials || props.name).slice(1)} more`
  if (props.empty) return props.name || 'Unassigned'
  const who = props.name || 'User'
  return props.status ? `${who}, ${props.status}` : who
})
const file = ref(null)
const pick = () => file.value?.click()
const onFile = (e) => {
  const f = e.target.files?.[0]
  if (f) emit('select', f)
  e.target.value = ''
}
</script>

<style>
.ds-avatar {
  --ds-s: 24px;
  --ds-r: 4px;
  --ds-dot: 8px;
  position: relative;
  display: inline-flex;
  flex: none;
  border-radius: var(--ds-r); /* anything painted on the outer box follows the same corners */
  width: var(--ds-s);
  height: var(--ds-s);
  vertical-align: middle;
  user-select: none;
}
.ds-avatar__box {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  box-sizing: border-box;
  border-radius: var(--ds-r);
  overflow: hidden;
  background: var(--ds-av-bg);
  color: var(--ds-av-fg);
  font-weight: 600;
  line-height: 1;
}
.ds-avatar img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ds-avatar__initials { display: block; white-space: nowrap; text-align: center; }

/* Sizes: two letters, a step smaller than the box; corners grow with the box. */
.ds-avatar--xs { --ds-s: 20px; --ds-dot: 6px; font-size: 10px; }
.ds-avatar--sm { --ds-s: 24px; --ds-dot: 8px; font-size: 11px; }
.ds-avatar--md { --ds-s: 32px; --ds-dot: 10px; font-size: 13px; }
.ds-avatar--lg { --ds-s: 40px; --ds-dot: 10px; --ds-r: 6px; font-size: 16px; }
.ds-avatar--xl { --ds-s: 64px; --ds-dot: 14px; --ds-r: 8px; font-size: 24px; }
.ds-avatar--xs .ds-avatar__initials, .ds-avatar--sm .ds-avatar__initials { letter-spacing: -0.02em; }

/* Tones: full solid colour with white text (no light tints, no alpha). slate = the product's grey avatar. */
.ds-avatar--slate  { --ds-av-bg: var(--neutral-light); --ds-av-fg: var(--ds-text-on-fill); }
.ds-avatar--blue   { --ds-av-bg: var(--blue-600); --ds-av-fg: var(--ds-text-on-fill); }
.ds-avatar--green  { --ds-av-bg: var(--green-600); --ds-av-fg: var(--ds-text-on-fill); }
.ds-avatar--amber  { --ds-av-bg: var(--secondary-orange); --ds-av-fg: var(--ds-text-on-fill); }
.ds-avatar--rose   { --ds-av-bg: var(--secondary-red); --ds-av-fg: var(--ds-text-on-fill); }
.ds-avatar--purple { --ds-av-bg: var(--purple-600); --ds-av-fg: var(--ds-text-on-fill); }

/* Empty (nobody assigned): a dashed empty square in the page colour */
.ds-avatar--empty .ds-avatar__box { background: var(--page-background-color); border: 1.5px dashed var(--border-color-hover); }
.ds-avatar__empty { display: block; }

/* Ring in the page colour (stacks): keeps overlapping tiles apart, follows the rounded corners. */
.ds-avatar--ring .ds-avatar__box { box-shadow: 0 0 0 2px var(--page-background-color); }

/* Icons size themselves to the box: 12 · 14 · 16 · 20 · 28. A real length, not a % (DsIcon nests). */
.ds-avatar .ds-avatar__icon { --ds-icon: 14px; }
.ds-avatar--xs .ds-avatar__icon { --ds-icon: 12px; }
.ds-avatar--md .ds-avatar__icon { --ds-icon: 16px; }
.ds-avatar--lg .ds-avatar__icon { --ds-icon: 20px; }
.ds-avatar--xl .ds-avatar__icon { --ds-icon: 28px; }
.ds-avatar__icon svg { width: 100% !important; height: 100% !important; }
.ds-avatar__slot { display: inline-flex; font-size: 60%; }

/* Status: a dot that straddles the bottom-right corner, with a ring in the page colour (a cut-out in both themes). */
.ds-avatar__status {
  position: absolute; right: -3px; bottom: -3px;
  width: var(--ds-dot); height: var(--ds-dot);
  border-radius: 50%; border: 2px solid var(--page-background-color);
}
.ds-avatar__status--online { background: var(--secondary-green); }
.ds-avatar__status--offline { background: var(--neutral-light); }

/* Edit (own profile only): a round dark badge on the corner, like the status dot — ringed in the page colour
   so it reads as a cut-out, no gap; a thin white pencil inside. Size follows the avatar. */
.ds-avatar__edit {
  --ds-edit: 22px;
  position: absolute; right: calc(var(--ds-edit) / -4); bottom: calc(var(--ds-edit) / -4);
  display: inline-flex; align-items: center; justify-content: center;
  width: var(--ds-edit); height: var(--ds-edit); padding: 0; cursor: pointer; box-sizing: border-box;
  border-radius: 50%; border: 2px solid var(--page-background-color);
  background: var(--page-text-color); color: var(--page-background-color);
}
.ds-avatar__edit svg { width: 55%; height: 55%; fill: none; stroke: currentColor; stroke-width: 1.75; stroke-linejoin: round; stroke-linecap: round; }
.ds-avatar--lg .ds-avatar__edit { --ds-edit: 18px; }
.ds-avatar--xs .ds-avatar__edit, .ds-avatar--sm .ds-avatar__edit, .ds-avatar--md .ds-avatar__edit { --ds-edit: 16px; }
.ds-avatar__edit:hover { background: var(--primary); }
.ds-avatar__edit:focus-visible { outline: 2px solid var(--primary); outline-offset: 1px; }
</style>
