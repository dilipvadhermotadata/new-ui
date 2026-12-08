<template>
  <div v-if="(suggestedValues || {}).suggestedResponseTemplateId" class="suggested-item-container">
    <div class="flex flex-1">
      <MTooltip placement="topLeft">
        <template #trigger>
          <div class="text-ellipsis">
            <div class="font-bold">
              {{ t('suggested_template') }}
            </div>
            {{ responseTemplate.name }}
          </div>
        </template>
        {{ responseTemplate.name }}
      </MTooltip>
    </div>
    <div class="flex items-center">
      <MTooltip placement="topLeft">
        <template #trigger>
          <MIcon
            name="lucide-check"
            size="2x"
            class="cursor-pointer"
            @click="handleSuggestedItemSelect"
          />
        </template>
        {{ t('insert_from_template') }}
      </MTooltip>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, inject, watch } from 'vue'
import { getResponseTemplateApi } from '@modules/response-template/response-template-api'
import { useI18n } from '@/composables/useI18n'

// Props
const props = defineProps({
  resource: { type: Object, required: true },
})

// Emits
const emit = defineEmits(['insert'])

// Composables
const { t, tc } = useI18n()

// Inject
const suggestedFieldValuesContext = inject('suggestedFieldValuesContext', {})

// Refs
const responseTemplate = ref({})

// Computed
const suggestedValues = computed(() => {
  // return { suggestedResponseTemplateId: 1 }
  let value
  const fieldValue =
    ((suggestedFieldValuesContext || {}).suggestedFieldValues || []).find(
      (i) => i.refId === props.resource.id
    ) || {}
  if ((fieldValue || {}).suggestedResponseTemplateId) {
    value = fieldValue
  }
  return value
})

// Methods
const handleSuggestedItemSelect = () => {
  emit('insert', responseTemplate.value)
}

// Watch
watch(
  () => suggestedValues.value?.suggestedResponseTemplateId,
  (newValue) => {
    if (newValue) {
      getResponseTemplateApi(newValue).then((data) => {
        responseTemplate.value = data
      })
    }
  },
  { immediate: true }
)
</script>

<style lang="less" scoped>
.suggested-item-container {
  border-radius: 0.25rem;
  margin: 0 1rem;
  margin-bottom: 0.75rem;
  padding: 0.5rem;
  display: flex;

  color: var(--secondary-green);
  background: var(--success-outline-button-hover-bg);
}
</style>
