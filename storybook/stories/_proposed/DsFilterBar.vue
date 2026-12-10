<!--
  Proposed FilterBar ("Suggested" mode). The toolbar above every list:
  replaces FlotoSearchBar and FlotoSearchSelector.

  view        saved search / view name shown in the selector  ("All open requests")
  filters     [{ field, value }]  applied filters as removable chips
  mode        basic (search + chips) | keyword (query language)   (default: basic)
  query       keyword-mode text
  searchPlaceholder
  slots       #actions (right side: e.g. Export, New request)
              #addMenu (the "Add filter" menu, drawn open in Storybook)

  Layout: [View ▾] [Search…] [chips …] [+ Add filter] [Clear]  ……  [#actions]
-->
<template>
  <div class="ds-filterbar">
    <div class="ds-filterbar__row">
      <button v-if="view" type="button" class="ds-filterbar__view" aria-haspopup="menu">
        <svg class="ds-svg" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2.5 4h11M4.5 8h7M6.5 12h3" stroke-linecap="round" /></svg>
        <span>{{ view }}</span>
        <svg class="ds-svg ds-svg--sm" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.5" /></svg>
      </button>
      <div v-if="mode === 'keyword'" class="ds-control ds-control--sm ds-filterbar__query">
        <code>{{ query }}</code>
        <span class="ds-filterbar__mode">Keyword</span>
      </div>
      <div v-else class="ds-filterbar__search"><DsSearchField size="sm" :placeholder="searchPlaceholder" shortcut="/" :model-value="search" /></div>
      <span class="ds-filterbar__spacer" />
      <div v-if="$slots.actions" class="ds-filterbar__actions"><slot name="actions" /></div>
    </div>
    <div v-if="mode !== 'keyword'" class="ds-filterbar__row ds-filterbar__chips">
      <span v-for="f in filters" :key="f.field" class="ds-filterbar__chip">
        <span class="ds-filterbar__field">{{ f.field }}:</span> {{ f.value }}
        <button type="button" :aria-label="`Remove ${f.field} filter`">
          <svg class="ds-svg ds-svg--sm" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3 3 9" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" /></svg>
        </button>
      </span>
      <span class="ds-filterbar__add-wrap">
        <DsButton variant="tertiary" size="sm">
          <template #leading><svg class="ds-svg" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" /></svg></template>
          Add filter
        </DsButton>
        <div v-if="$slots.addMenu" class="ds-filterbar__menu"><slot name="addMenu" /></div>
      </span>
      <DsButton v-if="filters.length" variant="link" size="sm">Clear all</DsButton>
    </div>
  </div>
</template>

<script setup>
import DsSearchField from './DsSearchField.vue'
import DsButton from './DsButton.vue'
import './forms.css'
defineOptions({ name: 'DsFilterBar' })
defineProps({
  view: { type: String, default: undefined },
  filters: { type: Array, default: () => [] },
  mode: { type: String, default: 'basic', validator: (v) => ['basic', 'keyword'].includes(v) },
  query: { type: String, default: '' },
  search: { type: String, default: '' },
  searchPlaceholder: { type: String, default: 'Search' },
})
</script>

<style>
.ds-filterbar { display: flex; flex-direction: column; gap: 8px; width: 100%; font-size: var(--ds-text-body); color: var(--page-text-color); }
.ds-filterbar__row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.ds-filterbar__spacer { flex: 1; }
.ds-filterbar__actions { display: flex; gap: 8px; }
.ds-filterbar__search { width: 280px; }
.ds-filterbar__view {
  display: inline-flex; align-items: center; gap: 6px; height: 28px; padding: 0 8px;
  border: 0; border-radius: 4px; background: transparent; font-family: inherit; font-size: var(--ds-text-body) /* what renders today: the old shorthand was invalid, so only family/size applied */; color: var(--page-text-color); cursor: pointer;
}
.ds-filterbar__view:hover { background: var(--neutral-lightest); }
.ds-filterbar__view:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.ds-filterbar__query { width: 520px; gap: 8px; }
.ds-filterbar__query code { flex: 1; min-width: 0; font: var(--ds-text-small)/20px ui-monospace, Consolas, monospace; color: var(--page-text-color); background: none; padding: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ds-filterbar__mode { font-size: var(--ds-text-caption); font-weight: 600; color: var(--blue-600); background: var(--blue-50); border-radius: 4px; padding: 0 6px; line-height: 18px; }
.ds-filterbar__chip {
  display: inline-flex; align-items: center; gap: 4px; height: 24px; padding: 0 4px 0 8px;
  border: 1px solid var(--border-color-input); border-radius: 4px; background: var(--page-background-color); font-size: var(--ds-text-small);
}
.ds-filterbar__field { color: var(--neutral-regular); }
.ds-filterbar__chip button { display: inline-flex; padding: 2px; border: 0; background: transparent; color: var(--neutral-regular); cursor: pointer; border-radius: 2px; }
.ds-filterbar__chip button:hover { color: var(--page-text-color); background: var(--neutral-lightest); }
.ds-filterbar__add-wrap { position: relative; display: inline-flex; flex-direction: column; }
.ds-filterbar__menu { position: absolute; top: calc(100% + 4px); left: 0; z-index: 3; }
</style>
