<!--
  Proposed AvatarGroup (Suggested Design System). Several people in a small space: members of a group,
  people viewing a request, approvers.
  Molecule: our Avatar (square, as in the product) + Tooltip (name on hover / focus) + the floating list
  of Select (the "+N" opens the rest with avatar and name).

  people   [{ name, src? }]   (name is required: initials, tooltip, alt text)
  max      avatars shown before the "+N" chip           (default: 4, as the product's users list)
  size     xs 20 | sm 24 | md 32 | lg 40 | xl 64       (default: sm)
  Overlap a quarter of the size; each avatar ringed 2px in the page colour; the chip is slate.
  Nothing hidden → no chip.
  Live product: users avatar list (4 + "N+", user groups, report log, item selection) and the
  "viewing this request" faces (overlapping, "+N" opens the full list).
-->
<template>
  <div class="ds-avatar-group" :class="`ds-avatar-group--${size}`" role="group" :aria-label="label || `${people.length} people`">
    <DsTooltip v-for="(p, i) in visible" :key="p.name" :content="p.name" class="ds-avatar-group__item">
      <DsAvatar :name="p.name" :src="p.src" :tone="tones[i]" :size="size" />
    </DsTooltip>
    <button
      v-if="rest.length"
      ref="more"
      type="button"
      class="ds-avatar-group__more"
      :aria-expanded="open"
      :aria-label="`Show ${rest.length} more: ${rest.map((p) => p.name).join(', ')}`"
      @click="open = !open"
      @keydown.esc="open = false"
    >
      <DsAvatar :initials="`+${rest.length}`" :size="size" class="ds-avatar-group__count" />
    </button>
    <Teleport to="body" :disabled="staticMenu">
      <div v-if="isOpen" ref="panel" class="ds-menu ds-avatar-group__menu" :class="staticMenu ? 'ds-avatar-group__menu--static' : 'ds-avatar-group__menu--float'" :style="staticMenu ? undefined : float.style.value" role="list">
        <div v-for="p in rest" :key="p.name" class="ds-menu__item ds-avatar-group__row" role="listitem">
          <DsAvatar :name="p.name" :src="p.src" :tone="p.tone" size="sm" />
          <span class="ds-menu__item-text">{{ p.name }}<span v-if="p.role" class="ds-avatar-group__role">{{ p.role }}</span></span>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useFloating } from './useFloating'
import './forms.css'
import DsAvatar from './DsAvatar.vue'
import DsTooltip from './DsTooltip.vue'
import { stackTones } from './avatarTone'

defineOptions({ name: 'DsAvatarGroup' })
const props = defineProps({
  people: { type: Array, default: () => [] },
  max: { type: Number, default: 4 },
  size: { type: String, default: 'sm', validator: (v) => ['xs', 'sm', 'md', 'lg', 'xl'].includes(v) },
  label: { type: String, default: undefined },
  /** Storybook only: show the "+N" list open in place. */
  staticMenu: { type: Boolean, default: false },
})
const visible = computed(() => props.people.slice(0, props.max))
const rest = computed(() => props.people.slice(props.max))
// Colour from the name, but two neighbours in the stack never share one.
const tones = computed(() => stackTones(visible.value))
const open = ref(false)
const isOpen = computed(() => props.staticMenu || open.value)
const more = ref(null)
const panel = ref(null)
const float = useFloating(more, panel, computed(() => open.value && !props.staticMenu), { placement: 'bottom-start', onClose: () => (open.value = false) })
const onDoc = (e) => { if (open.value && !more.value?.contains(e.target) && !panel.value?.contains(e.target)) open.value = false }
onMounted(() => document.addEventListener('mousedown', onDoc))
onBeforeUnmount(() => document.removeEventListener('mousedown', onDoc))
</script>

<style>
.ds-avatar-group { --ds-ov: 6px; position: relative; display: inline-flex; align-items: center; }
.ds-avatar-group--xs { --ds-ov: 5px; }
.ds-avatar-group--md { --ds-ov: 8px; }
.ds-avatar-group--lg { --ds-ov: 10px; }
.ds-avatar-group--xl { --ds-ov: 16px; }
.ds-avatar-group__item, .ds-avatar-group__more { display: inline-flex; position: relative; }
.ds-avatar-group > * + * { margin-left: calc(var(--ds-ov) * -1); }
/* 2px ring in the page colour keeps overlapping squares apart (a cut-out in both themes). */
.ds-avatar-group .ds-avatar__box { box-shadow: 0 0 0 2px var(--page-background-color); }
.ds-avatar-group__item:hover, .ds-avatar-group__item:focus-within { z-index: 1; }
.ds-avatar-group__more { padding: 0; border: 0; background: none; cursor: pointer; border-radius: 4px; }
.ds-avatar-group__more:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.ds-avatar-group__more:hover .ds-avatar__box { background: var(--neutral-regular); }
.ds-avatar-group__menu { min-width: 200px; max-height: 280px; overflow: auto; box-sizing: border-box; }
.ds-avatar-group__menu--float { position: fixed; z-index: 2000; }
.ds-avatar-group__menu--static { position: absolute; top: calc(100% + 4px); left: 0; z-index: 1; }
.ds-avatar-group__row { gap: 8px; cursor: default; }
.ds-avatar-group__row .ds-menu__item-text { display: flex; flex-direction: column; line-height: 1.3; }
.ds-avatar-group__role { font-size: var(--ds-text-micro, 11px); color: var(--neutral-regular); }
</style>
