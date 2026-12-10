<!--
  Proposed SearchField ("Suggested" mode). The one search box: list toolbars,
  menus, pickers and the global search in the top bar.

  modelValue   text
  placeholder  name what is searched: "Search requests"
  shortcut     key hint shown when empty, e.g. "/"           (default: none)
  size         sm 28px | md 32px                              (default: md)
  clearable    × button when there is text                    (default: true)
  loading      spinner instead of the clear button

  Uses the shared control box (forms.css): same height, border and focus as
  TextField and Select.
-->
<template>
  <div class="ds-control ds-search" :class="[size === 'sm' && 'ds-control--sm']" :data-state="forceState" role="search">
    <svg class="ds-svg ds-search__icon" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="7" cy="7" r="4.5" /><path d="m10.5 10.5 3 3" stroke-linecap="round" /></svg>
    <input
      class="ds-control__input"
      type="search"
      :value="text"
      :placeholder="placeholder"
      :aria-label="placeholder"
      @input="text = $event.target.value"
    />
    <span v-if="loading" class="ds-spinner" aria-label="Searching" />
    <button v-else-if="clearable && text" type="button" class="ds-search__clear" aria-label="Clear search" @click="text = ''">
      <svg class="ds-svg ds-svg--sm" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3 3 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" /></svg>
    </button>
    <kbd v-else-if="shortcut && !text" class="ds-search__kbd">{{ shortcut }}</kbd>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import './forms.css'
defineOptions({ name: 'DsSearchField' })
const props = defineProps({
  modelValue: { type: String, default: '' },
  placeholder: { type: String, default: 'Search' },
  shortcut: { type: String, default: undefined },
  size: { type: String, default: 'md', validator: (v) => ['sm', 'md'].includes(v) },
  clearable: { type: Boolean, default: true },
  loading: { type: Boolean, default: false },
  /** Storybook only: hover | focus */
  forceState: { type: String, default: undefined },
})
const text = ref(props.modelValue)
watch(() => props.modelValue, (v) => (text.value = v))
</script>

<style>
.ds-search { cursor: text; }
.ds-search__icon { color: var(--neutral-regular); }
.ds-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; font: inherit; color: inherit; padding: 0; height: calc(var(--ds-h) - 2px); }
.ds-search input::placeholder { color: var(--input-placeholder-color); }
.ds-search input::-webkit-search-cancel-button { display: none; }
.ds-search__clear { display: inline-flex; padding: 2px; border: 0; background: transparent; color: var(--neutral-regular); cursor: pointer; border-radius: 2px; }
.ds-search__clear:hover { color: var(--page-text-color); background: var(--neutral-lightest); }
.ds-search__kbd {
  font: 500 var(--ds-text-caption)/16px ui-monospace, Consolas, monospace; padding: 0 5px; border-radius: 4px;
  border: 1px solid var(--border-color); color: var(--neutral-regular); background: var(--neutral-lightest);
}
</style>
