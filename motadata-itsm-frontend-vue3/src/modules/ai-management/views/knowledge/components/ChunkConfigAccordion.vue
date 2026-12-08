<template>
  <MCollapse v-model:activeKey="activeKeys" class="collapse-menu grey-header">
    <MCollapsePanel key="chunk-config">
      <template #header>
        <div class="flex items-center gap-2 font-medium">
          <MIcon name="chunk" />
          {{ t('advance_chunk_options') }}
        </div>
      </template>
      <div class="options-row flex gap-2">
        <FlotoFormItem
          type="number"
          v-model="localMaxChunkLength"
          :min="256"
          :step="128"
          :precision="0"
          class="flex-1"
          :validation-label="t('max_chunk_length')"
        >
          <template #label>
            <label class="text-sm text-neutral-light mb-1 flex items-center gap-1">
              {{ t('max_chunk_length') }}
              <MTooltip>
                <template #trigger>
                  <MIcon name="info-circle" class="text-primary" />
                </template>
                {{ t('max_chunk_length_help') }}
              </MTooltip>
            </label>
          </template>
        </FlotoFormItem>

        <FlotoFormItem
          type="number"
          v-model="localChunkOverlap"
          :min="0"
          :max="200"
          :precision="0"
          class="flex-1"
          :validation-label="t('chunk_overlap')"
        >
          <template #label>
            <label class="text-sm text-neutral-light mb-1 flex items-center gap-1">
              {{ t('chunk_overlap') }}
              <MTooltip>
                <template #trigger>
                  <MIcon name="info-circle" class="text-primary" />
                </template>
                {{ t('max_chunk_overlap_help') }}
              </MTooltip>
            </label>
          </template>
        </FlotoFormItem>
      </div>
    </MCollapsePanel>
  </MCollapse>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref, computed, watch } from 'vue'

const props = defineProps({
  maxChunkLength: {
    type: Number,
    default: 1024,
  },
  chunkOverlap: {
    type: Number,
    default: 50,
  },
  defaultOpen: {
    type: Boolean,
    default: false,
  },
})

const { t } = useI18n()

const emit = defineEmits(['update:maxChunkLength', 'update:chunkOverlap'])

const activeKeys = ref(props.defaultOpen ? ['chunk-config'] : [])

const localMaxChunkLength = computed({
  get: () => props.maxChunkLength,
  set: (val) => emit('update:maxChunkLength', val),
})

const localChunkOverlap = computed({
  get: () => props.chunkOverlap,
  set: (val) => emit('update:chunkOverlap', val),
})
</script>

<style scoped>
.options-row {
  padding: 0.5rem 0;
}
</style>
