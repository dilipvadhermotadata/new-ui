<template>
  <FlotoDropdownPicker
    v-bind="$attrs"
    :options="options"
    :unassigned-value="unassignedValue"
    :searchable="searchable"
  />
</template>

<script setup>
import { ref, computed, onMounted, toRefs, watch } from 'vue'
import { useAttrs, useSlots, defineEmits, defineProps } from 'vue'
import { useProductTypeComputed, useProductTypeMethods } from '@/state/product-type'

defineOptions({ name: 'FlotoProductTypePicker' })

const props = defineProps({
  searchable: {
    type: Boolean,
    default: true,
  },
  value: {
    type: [String, Number, Array],
    default: null,
  },
})

const emit = defineEmits(['change'])

const unassignedValue = ref(0)

const { productTypeOptions, isProductTypeLoaded } = useProductTypeComputed()
const { fetchProductTypes } = useProductTypeMethods()

const options = computed(() => productTypeOptions.value)

onMounted(() => {
  if (!isProductTypeLoaded.value) {
    fetchProductTypes()
  }

  if (props.value) {
    const selectedValues = Array.isArray(props.value) ? props.value : [props.value]

    const availableKeys = options.value.map((u) => u.key || u.id)

    const missingItems = selectedValues.filter((id) => !availableKeys.includes(id))

    if (missingItems.length) {
      emit('change', unassignedValue.value)
    }
  }
})
</script>
