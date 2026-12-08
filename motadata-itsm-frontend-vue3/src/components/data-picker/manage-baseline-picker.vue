<template>
  <FlotoDropdownPicker
    v-model="selectedValue"
    v-bind="$attrs"
    :options="options"
    searchable
    as-input
  />
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { getManageBaselineApi } from '@/modules/asset-management/api/manage-baseline-api'

defineOptions({
  name: 'ManageBaselinePicker',
})

const props = defineProps({
  searchable: { type: Boolean, default: true },
  modelValue: { type: [String, Number, Object, Array], default: undefined },
})

const emit = defineEmits(['change', 'update:modelValue'])

const loadedOptions = ref([])

const selectedValue = computed({
  get() {
    return props.modelValue
  },
  set(value) {
    emit('update:modelValue', value)
    emit('change', value)
  },
})

const options = computed(() => loadedOptions.value)

onMounted(async () => {
  try {
    const { items } = await getManageBaselineApi({ status: 'published' })

    loadedOptions.value = items.map((i) => ({
      ...i,
      key: i.id,
      text: i.displayName,
    }))
  } catch (err) {
    console.error('Failed to load baseline options:', err)
  }
})
</script>
