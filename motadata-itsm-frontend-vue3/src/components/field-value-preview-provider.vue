<template>
  <slot />
</template>

<script setup>
import { provide, reactive, toRef } from 'vue'

defineOptions({ name: 'FieldValuePreviewProvider' })

/**
 * Marks its subtree as a narrow rendering (a detail sidebar panel), where a long
 * custom-field value would otherwise swallow the whole column: fields cap their
 * read-only value and offer their own view dialog instead.
 *
 * Renderless — no wrapper element — so it can sit between a panel and its form
 * rows without disturbing the layout.
 *
 * Wrap only the inline rows. A full-form modal renders the same fields and must
 * keep showing their values in full, so it belongs outside this component.
 *
 * Consumed by the field types that can hold a long value:
 * `modules/form/components/fields/rich-text-area.vue` and `.../text.vue`.
 */
const props = defineProps({
  compact: { type: Boolean, default: true },
})

// reactive+toRef, not a plain literal: `compact` stays live if a host ever binds
// it to state rather than hard-coding it.
provide('fieldValuePreview', reactive({ compact: toRef(props, 'compact') }))
</script>
