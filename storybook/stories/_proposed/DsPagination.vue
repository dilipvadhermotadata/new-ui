<!--
  Proposed Pagination ("Suggested" mode). Sits in the DataTable #footer.

  page, pageSize, total
  pageSizes   options for "Rows per page"                (default: [10, 25, 50, 100])
  size        sm | md                                    (default: sm)

  "1–25 of 312" on the left, rows-per-page and page buttons on the right.
  Long ranges collapse with an ellipsis: 1 … 4 5 6 … 13.
-->
<template>
  <nav class="ds-pager" :class="`ds-pager--${size}`" aria-label="Pagination">
    <span class="ds-pager__range">{{ from }}–{{ to }} of {{ total.toLocaleString('en-US') }}</span>
    <span class="ds-pager__spacer" />
    <label v-if="pageSizes.length" class="ds-pager__sizes">
      Rows per page
      <span class="ds-pager__select">{{ cur.size }}
        <DsIcon name="lucide-chevron-down" size="xs" />
        <select :value="cur.size" aria-label="Rows per page" @change="setSize(Number($event.target.value))">
          <option v-for="n in pageSizes" :key="n" :value="Number(n)">{{ n }}</option>
        </select>
      </span>
    </label>
    <button type="button" class="ds-pager__btn" :disabled="cur.page <= 1" aria-label="Previous page" @click="go(cur.page - 1)">
      <DsIcon name="lucide-chevron-left" />
    </button>
    <template v-for="(p, i) in pages" :key="i">
      <span v-if="p === '…'" class="ds-pager__gap">…</span>
      <button v-else type="button" class="ds-pager__btn" :class="p === cur.page && 'ds-pager__btn--on'" :aria-current="p === cur.page ? 'page' : undefined" @click="go(p)">{{ p }}</button>
    </template>
    <button type="button" class="ds-pager__btn" :disabled="cur.page >= last" aria-label="Next page" @click="go(cur.page + 1)">
      <DsIcon name="lucide-chevron-right" />
    </button>
  </nav>
</template>

<script setup>
import { computed, reactive, watch } from 'vue'
import DsIcon from './DsIcon.vue'
defineOptions({ name: 'DsPagination' })
const props = defineProps({
  page: { type: Number, default: 1 },
  pageSize: { type: Number, default: 25 },
  total: { type: Number, default: 0 },
  pageSizes: { type: Array, default: () => [10, 25, 50, 100] },
  size: { type: String, default: 'sm', validator: (v) => ['sm', 'md'].includes(v) },
})
const emit = defineEmits(['update:page', 'update:pageSize', 'change'])
// Works on its own (keeps the page) and with v-model:page / v-model:page-size.
const cur = reactive({ page: props.page, size: props.pageSize })
watch(() => props.page, (v) => (cur.page = v))
watch(() => props.pageSize, (v) => (cur.size = v))
const last = computed(() => Math.max(1, Math.ceil(props.total / cur.size)))
const from = computed(() => (props.total ? (cur.page - 1) * cur.size + 1 : 0))
const to = computed(() => Math.min(props.total, cur.page * cur.size))
const go = (p) => {
  p = Math.min(Math.max(1, p), last.value)
  if (p === cur.page) return
  cur.page = p
  emit('update:page', p)
  emit('change', p, cur.size)
}
const setSize = (n) => {
  cur.size = n
  cur.page = 1
  emit('update:pageSize', n)
  emit('update:page', 1)
  emit('change', 1, n)
}
const pages = computed(() => {
  const n = last.value, p = cur.page
  if (n <= 7) return Array.from({ length: n }, (_, i) => i + 1)
  const out = [1]
  if (p > 3) out.push('…')
  for (let i = Math.max(2, p - 1); i <= Math.min(n - 1, p + 1); i++) out.push(i)
  if (p < n - 2) out.push('…')
  out.push(n)
  return out
})
</script>

<style>
.ds-pager { --ds-h: 28px; display: flex; align-items: center; gap: 4px; font-size: var(--ds-text-body); color: var(--neutral-regular); }
.ds-pager--md { --ds-h: 32px; font-size: var(--ds-text-base); }
.ds-pager__spacer { flex: 1; }
.ds-pager__range { color: var(--page-text-color); }
.ds-pager__sizes { display: inline-flex; align-items: center; gap: 8px; margin-right: 12px; }
.ds-pager__select {
  display: inline-flex; align-items: center; gap: 6px; height: var(--ds-h); padding: 0 8px;
  position: relative; border: 1px solid var(--border-color-input); border-radius: 4px; color: var(--page-text-color); cursor: pointer;
}
.ds-pager__select select { position: absolute; inset: 0; width: 100%; opacity: 0; cursor: pointer; font: inherit; }
.ds-pager__select:focus-within { outline: 2px solid var(--primary); outline-offset: 1px; }
.ds-pager .ds-icon { --ds-icon: 14px; }
.ds-pager__select .ds-icon { --ds-icon: 12px; }
.ds-pager__btn {
  min-width: var(--ds-h); height: var(--ds-h); padding: 0 6px; display: inline-flex; align-items: center; justify-content: center;
  border: 1px solid transparent; border-radius: 4px; background: transparent; color: var(--page-text-color); font: inherit; cursor: pointer;
}
.ds-pager__btn:hover:not(:disabled) { background: var(--neutral-lightest); }
.ds-pager__btn:focus-visible { outline: 2px solid var(--primary); outline-offset: 2px; }
.ds-pager__btn--on, .ds-pager__btn--on:hover:not(:disabled) { color: var(--primary-button-text, #fff); background: var(--primary); font-weight: 500; } /* product: dark tile, minus the drop shadow */
.ds-pager__btn:disabled { color: var(--button-disabled-text); cursor: not-allowed; }
.ds-pager__gap { min-width: 20px; text-align: center; }
</style>
