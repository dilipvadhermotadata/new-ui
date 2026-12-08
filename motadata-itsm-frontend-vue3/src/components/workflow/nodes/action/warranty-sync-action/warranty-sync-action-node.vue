<template>
  <FlotoFormItem :label="t('warranty_sync')" :model-value="selectedAction">
    <WarrantySyncPicker
      v-model="selectedAction"
      as-input
      searchable
      :module-name="node.moduleName"
    />
  </FlotoFormItem>
</template>

<script setup>
import { computed, inject, onMounted } from 'vue'
import { useActionFormData } from '../../../composables/useActionFormData'
import { useI18n } from '@/composables/useI18n'
import WarrantySyncPicker from '@components/data-picker/warranty-sync-picker.vue'

defineOptions({ name: 'WarrantySyncActionNode' })

const props = defineProps({
  modelValue: {
    type: Object,
    required: true,
  },
})

const emit = defineEmits(['update:modelValue', 'output-change'])

const { t } = useI18n()

const canvasContext = inject('canvasContext')

const node = computed(() => canvasContext.selectedNode)

const formData = useActionFormData(props, emit, {
  actionType: 'warranty',
  serverActionType: 'WarrantySyncAction',
})

const selectedAction = computed({
  get() {
    return formData.value.value || ''
  },
  set(value) {
    formData.value = {
      ...formData.value,
      value,
    }
  },
})

onMounted(() => {
  emit('output-change', {
    noOutput: true,
  })
})
</script>
