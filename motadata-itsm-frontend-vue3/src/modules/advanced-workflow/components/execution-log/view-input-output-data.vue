<template>
  <div class="input-output-data">
    <p class="text-xs font-semibold mb-2">
      {{ __t('node_details') }}
    </p>
    <MTab v-model="activeTab" style="padding-bottom: 8px !important" size="small" class="w-fit">
      <MTabPane :key="'input'" :tab="t('input')">
        <div class="mt-2 p-2 bg-neutral-lightest rounded">
          <pre class="json-block">{{ prettyInput }}</pre>
        </div>
      </MTabPane>
      <MTabPane
        v-if="!(item.nodeType === 'loop' || item.executionHistoryType === 'iteration')"
        :key="'output'"
        :tab="t('output')"
      >
        <div class="mt-2 p-2 bg-neutral-lightest rounded">
          <pre class="json-block">{{ prettyOutput }}</pre>
        </div>
      </MTabPane>
      <MTabPane v-if="item.errorMessage" :key="'error-message'" :tab="t('error')">
        <div class="mt-2 p-2 bg-neutral-lightest rounded">
          <div class="json-block flex items-center text-secondary-red">
            <MIcon name="info-circle" size="lg" class="mr-2" />
            {{ item.errorMessage }}
          </div>
        </div>
      </MTabPane>
    </MTab>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'ExecutionLogViewInputOutputData' })

const props = defineProps({
  item: {
    type: Object,
    required: true,
  },
})

const { t, __t } = useI18n()

const activeTab = ref('input')

const prettyInput = computed(() => {
  try {
    return props.item.inputData ? JSON.stringify(props.item.inputData, null, 2) : t('no_data')
  } catch (e) {
    return t('no_data')
  }
})

const prettyOutput = computed(() => {
  try {
    return props.item.outputData ? JSON.stringify(props.item.outputData, null, 2) : t('no_data')
  } catch (e) {
    return t('no_data')
  }
})
</script>

<style lang="less">
.input-output-data {
  pre {
    margin-bottom: 0;
  }
}

.json-block {
  padding: 0.75rem;
  overflow-y: auto;

  max-height: 350px;
  overflow-y: auto;
  word-break: break-all;
  white-space: pre-wrap;
  background: var(--page-background-color);
}
</style>
