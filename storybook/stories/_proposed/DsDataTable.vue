<!--
  Proposed DataTable ("Suggested" mode). One table for every list of records:
  replaces FlotoCrudContainer (as table), FlotoCrud, FlotoPaginatedList,
  FlotoComputerList and the shared ResizableTable / ListTable.

  columns     [{ key, label, sortable?, align?: 'start'|'end', width? }]
  rows        array of records (rowKey picks the id; default 'id')
  density     compact 36px | default 44px row height          (default: default)
  selectable  checkbox column + bulk-action bar (#bulk slot) when rows are selected
  selected    initial selected row keys (Storybook)
  sort        { key, dir: 'asc'|'desc' }
  state       ready | loading | empty | error                 (default: ready)
  stickyHeader / maxHeight   header stays while the body scrolls
  slots       #cell="{ row, column, value }", #actions="{ row }", #bulk="{ count }",
              #empty, #error, #footer (pagination)

  Uses the product's tokens only.
-->
<template>
  <div class="ds-table" :class="[`ds-table--${density}`, stickyHeader && 'ds-table--sticky']">
    <div v-if="selectable && sel.length" class="ds-table__bulk" role="region" aria-label="Bulk actions">
      <span class="ds-table__bulk-count">{{ sel.length }} selected</span>
      <slot name="bulk" :count="sel.length" />
      <button type="button" class="ds-table__bulk-clear" @click="sel = []">Clear selection</button>
    </div>
    <div class="ds-table__scroll" :style="maxHeight ? { maxHeight: `${maxHeight}px` } : null">
      <table>
        <thead>
          <tr>
            <th v-if="selectable" class="ds-table__check">
              <DsCheckbox :model-value="allSelected" :indeterminate="someSelected" aria-label="Select all" @update:model-value="toggleAll" />
            </th>
            <th
              v-for="c in columns"
              :key="c.key"
              :style="c.width ? { width: typeof c.width === 'number' ? `${c.width}px` : c.width } : null"
              :class="[c.align === 'end' && 'ds-table__end']"
              :aria-sort="sort && sort.key === c.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined"
            >
              <button v-if="c.sortable" type="button" class="ds-table__sort" :class="sort && sort.key === c.key && 'ds-table__sort--on'">
                {{ c.label }}
                <svg class="ds-table__sort-icon" viewBox="0 0 12 12" aria-hidden="true">
                  <path d="M6 2 9 5H3z" :opacity="sort && sort.key === c.key && sort.dir === 'desc' ? 0.3 : 1" />
                  <path d="M6 10 3 7h6z" :opacity="sort && sort.key === c.key && sort.dir === 'asc' ? 0.3 : 1" />
                </svg>
              </button>
              <span v-else>{{ c.label }}</span>
            </th>
            <th v-if="$slots.actions" class="ds-table__actions"><span class="ds-sr">Actions</span></th>
          </tr>
        </thead>
        <tbody v-if="state === 'loading'">
          <tr v-for="i in skeletonRows" :key="i">
            <td v-if="selectable" class="ds-table__check"><span class="ds-table__sk ds-table__sk--box" /></td>
            <td v-for="(c, ci) in columns" :key="c.key"><span class="ds-table__sk" :style="{ width: `${[70, 50, 40, 60, 45][ci % 5]}%` }" /></td>
            <td v-if="$slots.actions" />
          </tr>
        </tbody>
        <tbody v-else-if="state === 'ready' && rows.length">
          <tr v-for="r in rows" :key="r[rowKey]" :class="sel.includes(r[rowKey]) && 'ds-table__row--selected'">
            <td v-if="selectable" class="ds-table__check">
              <DsCheckbox :model-value="sel.includes(r[rowKey])" :aria-label="`Select ${r[rowKey]}`" @update:model-value="toggle(r[rowKey])" />
            </td>
            <td v-for="c in columns" :key="c.key" :class="[c.align === 'end' && 'ds-table__end']">
              <slot name="cell" :row="r" :column="c" :value="r[c.key]">{{ r[c.key] }}</slot>
            </td>
            <td v-if="$slots.actions" class="ds-table__actions"><slot name="actions" :row="r" /></td>
          </tr>
        </tbody>
      </table>
      <div v-if="state === 'empty' || (state === 'ready' && !rows.length)" class="ds-table__state"><slot name="empty" /></div>
      <div v-else-if="state === 'error'" class="ds-table__state"><slot name="error" /></div>
    </div>
    <div v-if="$slots.footer" class="ds-table__footer"><slot name="footer" /></div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import DsCheckbox from './DsCheckbox.vue'

defineOptions({ name: 'DsDataTable' })
const props = defineProps({
  columns: { type: Array, default: () => [] },
  rows: { type: Array, default: () => [] },
  rowKey: { type: String, default: 'id' },
  density: { type: String, default: 'default', validator: (v) => ['compact', 'default'].includes(v) },
  selectable: { type: Boolean, default: false },
  selected: { type: Array, default: () => [] },
  sort: { type: Object, default: undefined },
  state: { type: String, default: 'ready', validator: (v) => ['ready', 'loading', 'empty', 'error'].includes(v) },
  stickyHeader: { type: Boolean, default: false },
  maxHeight: { type: Number, default: undefined },
  skeletonRows: { type: Number, default: 4 },
})
const sel = ref([...props.selected])
const keys = computed(() => props.rows.map((r) => r[props.rowKey]))
const allSelected = computed(() => keys.value.length > 0 && keys.value.every((k) => sel.value.includes(k)))
const someSelected = computed(() => sel.value.length > 0 && !allSelected.value)
const toggle = (k) => (sel.value = sel.value.includes(k) ? sel.value.filter((x) => x !== k) : [...sel.value, k])
const toggleAll = () => (sel.value = allSelected.value ? [] : [...keys.value])
</script>

<style>
.ds-table {
  --ds-row-h: 44px;
  border: 1px solid var(--border-color);
  border-radius: 8px;
  background: var(--page-background-color);
  overflow: hidden;
  font-size: var(--ds-text-base);
  color: var(--page-text-color);
  width: 100%;
}
.ds-table--compact { --ds-row-h: 36px; font-size: var(--ds-text-body); }
.ds-table__scroll { overflow: auto; }
.ds-table table { width: 100%; border-collapse: separate; border-spacing: 0; }
.ds-table th {
  height: 36px;
  padding: 0 12px;
  text-align: left;
  font-size: var(--ds-text-small);
  font-weight: 600;
  color: var(--neutral-regular);
  background: var(--neutral-lightest);
  border-bottom: 1px solid var(--border-color);
  white-space: nowrap;
}
.ds-table--sticky th { position: sticky; top: 0; z-index: 1; }
.ds-table td {
  height: var(--ds-row-h);
  padding: 0 12px;
  border-bottom: 1px solid var(--border-color);
  vertical-align: middle;
}
.ds-table tbody tr:last-child td { border-bottom: 0; }
.ds-table tbody tr:hover td { background: var(--neutral-lightest); }
.ds-table .ds-table__row--selected td { background: var(--primary-faded-bg); }
.ds-table__end { text-align: right !important; }
.ds-table__check { width: 40px; padding-right: 0 !important; }
.ds-table__actions { width: 1%; white-space: nowrap; text-align: right; }
.ds-table__sort {
  display: inline-flex; align-items: center; gap: 4px; padding: 0; border: 0; background: none;
  font: inherit; color: inherit; cursor: pointer;
}
.ds-table__sort:hover, .ds-table__sort--on { color: var(--page-text-color); }
.ds-table__sort:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; border-radius: 2px; }
.ds-table__sort-icon { width: 10px; height: 10px; fill: currentColor; }
.ds-table__bulk {
  display: flex; align-items: center; gap: 8px; padding: 6px 12px;
  background: var(--primary-faded-bg); border-bottom: 1px solid var(--border-color); min-height: 44px; box-sizing: border-box;
}
.ds-table__bulk-count { font-weight: 600; font-size: var(--ds-text-body); margin-right: 8px; }
.ds-table__bulk-clear { margin-left: auto; border: 0; background: none; color: var(--page-link-color); font-size: var(--ds-text-body); cursor: pointer; }
.ds-table__state { padding: 24px; }
.ds-table__footer { border-top: 1px solid var(--border-color); padding: 8px 12px; }
.ds-table__sk {
  display: block; height: 10px; border-radius: 4px;
  background: linear-gradient(90deg, var(--neutral-lightest) 25%, var(--neutral-lighter) 45%, var(--neutral-lightest) 65%);
  background-size: 400% 100%; animation: ds-table-sk 1.4s ease infinite;
}
.ds-table__sk--box { width: 16px; height: 16px; }
@keyframes ds-table-sk { from { background-position: 100% 0; } to { background-position: 0 0; } }
@media (prefers-reduced-motion: reduce) { .ds-table__sk { animation: none; } }
.ds-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
</style>
