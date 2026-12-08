<template>
  <div v-if="suggestedValues?.suggestedKbId" class="suggested-item-container">
    <div class="flex flex-1">
      <MTooltip placement="topLeft">
        <template #trigger>
          <div class="text-ellipsis">
            <div class="font-bold">
              {{ t('suggested_knowledge') }}
            </div>
            {{ knowledge.name }}: {{ knowledge.subject }}
          </div>
        </template>
        {{ knowledge.name }}: {{ knowledge.subject }}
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
        {{ t('insert_knowledge') }}
      </MTooltip>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, inject } from 'vue'
import { getKnowledgeApi } from '@modules/knowledge/knowledge-api'
import { useI18n } from '@/composables/useI18n'

const { t, tc } = useI18n()

const props = defineProps({
  resource: { type: Object, required: true },
})

const suggestedFieldValuesContext = inject('suggestedFieldValuesContext')
const knowledge = ref({})

const suggestedValues = computed(() => {
  const fieldValue =
    (suggestedFieldValuesContext?.suggestedFieldValues || []).find(
      (i) => i.refId === props.resource.id
    ) || {}
  return fieldValue.suggestedKbId ? fieldValue : undefined
})

watch(
  () => suggestedValues.value?.suggestedKbId,
  (newValue) => {
    if (newValue) {
      getKnowledgeApi(newValue).then((data) => {
        knowledge.value = data
      })
    }
  },
  { immediate: true }
)

const handleSuggestedItemSelect = () => {
  emit('insert', knowledge.value)
}

const emit = defineEmits(['insert'])
</script>

<style scoped>
.suggested-item-container {
  /* Replacing @apply rounded mx-4 mb-3 p-2 flex */
  border-radius: 0.25rem;
  margin-left: 1rem;
  margin-right: 1rem;
  margin-bottom: 0.75rem;
  padding: 0.5rem;
  display: flex;
  color: var(--secondary-green);
  background: var(--success-outline-button-hover-bg);
}
</style>
