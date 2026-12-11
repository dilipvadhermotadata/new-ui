<!--
  Proposed Accordion ("Suggested" mode).

  items        [{ key, title, meta?, content, disabled? }]
  modelValue   open keys (v-model)
  multiple     allow several open at once                (default: true)
  appearance   bordered (a box) | flush (rows with dividers, for side panels)  (default: bordered)

  Chevron always at the start, rotates 90° when open. Header is a real
  <button aria-expanded>; panel has role="region".
-->
<template>
  <div class="ds-acc" :class="`ds-acc--${appearance}`">
    <div v-for="it in items" :key="it.key" class="ds-acc__item" :class="isOpen(it.key) && 'ds-acc__item--open'">
      <h3 class="ds-acc__heading">
        <button
          type="button"
          class="ds-acc__trigger"
          :aria-expanded="isOpen(it.key)"
          :aria-controls="`${uid}-${it.key}`"
          :disabled="it.disabled"
          @click="toggle(it.key)"
        >
          <DsIcon class="ds-acc__chevron" name="lucide-chevron-right" />
          <span class="ds-acc__title">{{ it.title }}</span>
          <span v-if="it.meta" class="ds-acc__meta">{{ it.meta }}</span>
        </button>
      </h3>
      <div v-show="isOpen(it.key)" :id="`${uid}-${it.key}`" role="region" class="ds-acc__panel">{{ it.content }}</div>
    </div>
  </div>
</template>

<script setup>
import DsIcon from './DsIcon.vue'
import { ref, watch } from 'vue'
defineOptions({ name: 'DsAccordion' })
const props = defineProps({
  items: { type: Array, default: () => [] },
  modelValue: { type: Array, default: () => [] },
  multiple: { type: Boolean, default: true },
  appearance: { type: String, default: 'bordered', validator: (v) => ['bordered', 'flush'].includes(v) },
})
const emit = defineEmits(['update:modelValue'])
const uid = `acc${Math.random().toString(36).slice(2, 7)}`
const open = ref([...props.modelValue])
watch(() => props.modelValue, (v) => (open.value = [...v]))
const isOpen = (k) => open.value.includes(k)
const toggle = (k) => {
  open.value = isOpen(k) ? open.value.filter((x) => x !== k) : props.multiple ? [...open.value, k] : [k]
  emit('update:modelValue', open.value)
}
</script>

<style>
.ds-acc { width: 100%; color: var(--page-text-color); font-size: var(--ds-text-body); }
.ds-acc--bordered { border: 1px solid var(--border-color); border-radius: 8px; overflow: hidden; }
.ds-acc__item + .ds-acc__item { border-top: 1px solid var(--border-color); }
.ds-acc--flush .ds-acc__item { border-bottom: 1px solid var(--border-color); }
.ds-acc--flush .ds-acc__item + .ds-acc__item { border-top: 0; }
.ds-acc__heading { margin: 0; font: inherit; }
.ds-acc__trigger {
  display: flex; align-items: center; gap: 8px; width: 100%;
  min-height: 40px; padding: 0 12px; border: 0; background: transparent;
  font-family: inherit; font-size: var(--ds-text-body) /* what renders today: the old shorthand was invalid, so only family/size applied */; color: inherit; text-align: left; cursor: pointer;
}
.ds-acc--flush .ds-acc__trigger { padding: 0 4px; }
/* Hover only on the header: it is the one clickable part. The open content is not highlighted (it is not a button). */
.ds-acc__trigger { transition: background-color .12s; }
.ds-acc__trigger:hover:not(:disabled) { background: var(--neutral-lightest); }
.ds-acc__trigger:focus-visible { outline: 2px solid var(--primary); outline-offset: -2px; }
.ds-acc__trigger:disabled { color: var(--ds-text-disabled); cursor: not-allowed; }
.ds-acc__chevron { flex: none; color: var(--neutral-regular); transition: transform .15s; }
.ds-acc__item--open .ds-acc__chevron { transform: rotate(90deg); }
.ds-acc__title { flex: 1; }
.ds-acc__meta { font-weight: 400; font-size: var(--ds-text-small); color: var(--neutral-regular); }
.ds-acc__panel { padding: 0 12px 14px 36px; color: var(--neutral-dark); line-height: 1.5; }
.ds-acc--flush .ds-acc__panel { padding-left: 28px; }
@media (prefers-reduced-motion: reduce) { .ds-acc__chevron, .ds-acc__trigger { transition: none; } }
</style>
