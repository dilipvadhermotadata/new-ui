<!--
  Proposed Tabs ("Suggested" mode).

  items        [{ key, label, icon?, count?, disabled?, render? }]   render: () => vnodes for a rich label
  modelValue   active key (v-model)
  variant      line (page sections, default) | contained (switch views inside a card)
  size         sm 34px | md 48px                         (default: md)
               md follows the approved prototype: 48px, 12px 8px padding, 10px apart, 14px medium
  orientation  horizontal | vertical (settings pages)    (default: horizontal)

  role="tablist" + arrow-key navigation (roving tabindex). Overflow scrolls
  horizontally with fade edges instead of a "more" menu.
-->
<template>
  <div
    class="ds-tabs"
    :class="[`ds-tabs--${variant}`, `ds-tabs--${size}`, `ds-tabs--${orientation}`]"
    role="tablist"
    :aria-orientation="orientation"
    @keydown="onKey"
  >
    <button
      v-for="it in items"
      :key="it.key"
      ref="tabEls"
      type="button"
      role="tab"
      class="ds-tab"
      :class="[active === it.key && 'ds-tab--active']"
      :aria-selected="active === it.key"
      :tabindex="active === it.key ? 0 : -1"
      :disabled="it.disabled"
      :data-state="forceState && forceState.key === it.key ? forceState.state : undefined"
      @click="select(it.key)"
    >
      <DsIcon v-if="it.icon" :name="it.icon" size="sm" />
      <span class="ds-tab__label"><component :is="it.render" v-if="it.render" /><template v-else>{{ it.label }}</template></span>
      <DsBadge v-if="it.count !== undefined" class="ds-tab__count" :count="it.count" />
    </button>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import DsIcon from './DsIcon.vue'
import DsBadge from './DsBadge.vue'
defineOptions({ name: 'DsTabs' })
const props = defineProps({
  items: { type: Array, default: () => [] },
  modelValue: { type: String, default: undefined },
  variant: { type: String, default: 'line', validator: (v) => ['line', 'contained'].includes(v) },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  orientation: { type: String, default: 'horizontal', validator: (v) => ['horizontal', 'vertical'].includes(v) },
  /** Storybook only: { key, state: 'hover' | 'focus' } */
  forceState: { type: Object, default: undefined },
})
const emit = defineEmits(['update:modelValue'])
const active = ref(props.modelValue ?? props.items[0]?.key)
watch(() => props.modelValue, (v) => v !== undefined && (active.value = v))
const tabEls = ref([])
const select = (k) => { active.value = k; emit('update:modelValue', k) }
const onKey = (e) => {
  const next = props.orientation === 'vertical' ? ['ArrowDown', 'ArrowUp'] : ['ArrowRight', 'ArrowLeft']
  if (!next.includes(e.key)) return
  const enabled = props.items.filter((i) => !i.disabled)
  const i = enabled.findIndex((t) => t.key === active.value)
  const n = enabled[(i + (e.key === next[0] ? 1 : -1) + enabled.length) % enabled.length]
  select(n.key)
  tabEls.value[props.items.indexOf(n)]?.focus()
  e.preventDefault()
}
</script>

<style>
/* Re-based on the product's tabs (design/tabs.less): 8px side padding, text-base,
   500 weight, muted inactive text, primary active text and 2px ink bar, light
   hover fill. Only change: one look everywhere (no white "card" active tab). */
.ds-tabs { --ds-h: 48px; display: flex; gap: 4px; overflow-x: auto; scrollbar-width: none; font-size: var(--text-base, 14px); }
.ds-tabs--sm { --ds-h: 34px; font-size: var(--text-sm, 13px); }
.ds-tab {
  position: relative; display: inline-flex; align-items: center; gap: 6px; flex: none;
  height: var(--ds-h); padding: 0 8px; border: 0; font-weight: var(--ds-weight-medium); background: transparent; border-radius: 4px 4px 0 0;
  font-family: inherit /* what renders today: the old shorthand was invalid, so only family/size applied */; color: var(--neutral-regular); cursor: pointer; white-space: nowrap;
}
.ds-tab:hover:not(:disabled):not(.ds-tab--active), .ds-tab[data-state='hover'] { color: var(--page-text-color); background: var(--ds-state-hover); }
.ds-tab:focus-visible, .ds-tab[data-state='focus'] { outline: 2px solid var(--primary); outline-offset: -2px; border-radius: 4px; }
.ds-tab:disabled { color: var(--ds-text-disabled); cursor: not-allowed; }
.ds-tab--active { color: var(--primary); }
/* Count: the square neutral Badge count, unchanged when the tab is active (approved prototype) */
.ds-tabs--sm .ds-tab__count { --ds-h: 18px; }

/* line: underline indicator on a 1px rule */
.ds-tabs--line.ds-tabs--horizontal { border-bottom: 1px solid var(--neutral-lightest); gap: 10px; }
.ds-tabs--line.ds-tabs--horizontal .ds-tab { padding: 0 8px; }
.ds-tabs--line.ds-tabs--horizontal .ds-tab--active::after {
  content: ''; position: absolute; left: 0; right: 0; bottom: -1px; height: 2px; background: var(--primary); border-radius: 2px 2px 0 0;
}

/* contained: segmented look, for switching views inside a card */
.ds-tabs--contained { display: inline-flex; padding: 2px; gap: 2px; border-radius: 6px; background: var(--neutral-lightest); }
.ds-tabs--contained .ds-tab { height: calc(var(--ds-h) - 4px); border-radius: 4px; }
.ds-tabs--contained .ds-tab--active { background: var(--page-background-color); box-shadow: 0 0 0 1px var(--border-color); }

/* vertical: settings navigation */
.ds-tabs--vertical { flex-direction: column; gap: 2px; width: 220px; overflow: visible; }
.ds-tabs--vertical .ds-tab { justify-content: flex-start; width: 100%; border-radius: 4px; }
.ds-tabs--vertical .ds-tab .ds-tab__label { flex: 1; text-align: left; }
.ds-tabs--vertical .ds-tab:hover:not(:disabled) { background: var(--ds-state-hover); }
.ds-tabs--line.ds-tabs--vertical .ds-tab--active { background: var(--ds-state-selected); color: var(--primary); }
.ds-tabs--line.ds-tabs--vertical .ds-tab--active::before {
  content: ''; position: absolute; left: 0; top: 6px; bottom: 6px; width: 2px; background: var(--primary); border-radius: 2px;
}
</style>
