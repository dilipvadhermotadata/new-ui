<template>
  <div class="agent-builder-chat flex flex-col h-full">
    <!-- Tabs -->
    <div class="tabs-container w-full">
      <MTab v-model:activeKey="activeTab" size="small" class="agent-builder-tabs w-full">
        <MTabPane key="builder">
          <template #tab>
            <div class="flex items-center">
              <MIcon name="sparkles" size="lg" />
              <span>{{ t('agent_builder') }}</span>
            </div>
          </template>
        </MTabPane>
        <MTabPane key="preview">
          <template #tab>
            <div class="flex items-center">
              <MIcon name="eye" size="lg" />
              <span>{{ t('preview') }}</span>
            </div>
          </template>
        </MTabPane>
      </MTab>
    </div>

    <!-- Tab Content -->
    <div class="flex-1 flex flex-col min-h-0 overflow-hidden">
      <component
        :is="tabComponent"
        :model-value="modelValue"
        @update:modelValue="emit('update:modelValue', $event)"
        @agent-type-selected="emit('agent-type-selected', $event)"
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import AgentBuilderTab from './agent-builder-tab.vue'
import PreviewTab from './preview-tab.vue'
import { useI18n } from '@/composables/useI18n'

const props = defineProps({
  modelValue: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['update:modelValue', 'agent-type-selected'])

const { t } = useI18n()

const activeTab = ref('builder')

const tabComponent = computed(() => {
  return activeTab.value === 'builder' ? AgentBuilderTab : PreviewTab
})
</script>

<style scoped>
.agent-builder-chat {
  height: 100%;
  overflow: hidden;
}
.agent-builder-tabs :deep(.ant-tabs-nav) {
  width: 100%;
}

.agent-builder-tabs :deep(.ant-tabs-nav-list) {
  width: 100%;
  display: flex;
}

.agent-builder-tabs :deep(.ant-tabs-tab) {
  flex: 1;
  justify-content: center;
}
</style>
