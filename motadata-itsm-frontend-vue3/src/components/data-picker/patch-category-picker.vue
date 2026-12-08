<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :searchable="searchable"
    :options="options"
    :unassigned-value="unassignedValue"
  />
</template>

<script setup>
import { ref, computed } from 'vue'
import DeepClone from 'lodash/cloneDeep'
import { patchCategoryOptions } from '@/modules/patch/helpers/options-map'

defineOptions({ name: 'PatchCategoryPicker' })

defineProps({
  searchable: {
    type: Boolean,
    default: true,
  },
})

const unassignedValue = ref(null)

const options = computed(() => DeepClone(patchCategoryOptions()))
</script>
