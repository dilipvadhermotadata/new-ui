<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem :label="tc('endpoint_id')">
            <FlotoDropdownPicker
              v-model="props.formData.endpointId"
              as-input
              :options="endpointIdOptions"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6" class="pl-2">
          <FlotoFormItem :label="tc('nomination_category')">
            <FlotoDropdownPicker
              v-model="props.formData.nominationCategory"
              disabled
              :allow-clear="false"
              as-input
              :options="nominationCategoryOptions"
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
      <MRow :gutter="0">
        <MCol :size="6" class="pr-2">
          <FlotoFormItem :label="tc('repo_sync_status')">
            <FlotoDropdownPicker
              v-model="props.formData.repoSyncStatus"
              disabled
              :allow-clear="false"
              as-input
              :options="repoSyncStatusOptions"
            />
          </FlotoFormItem>
        </MCol>
        <MCol :size="6" class="pl-2">
          <FlotoFormItem :label="tc('last_sync_time')">
            <FlotoDatePicker
              v-model="props.formData.lastSyncTime"
              show-time
              :placeholder="t('select')"
              disabled
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getAgentsApi } from '../api/agent-nomination-api'

defineOptions({ name: 'AgentNominationForm' })

const props = defineProps({
  formData: { type: Object, required: true },
})

const { t, tc } = useI18n()

const nominationCategoryOptions = [
  { text: tc('workstation'), key: 'workstation' },
  { text: tc('desktop'), key: 'desktop' },
  { text: tc('server'), key: 'server' },
]
const repoSyncStatusOptions = [
  { text: tc('in_progress'), key: 'in_progress' },
  { text: tc('success'), key: 'success' },
  { text: tc('failed'), key: 'failed' },
]
const endpointIdOptions = ref([])

// created
getAgentsApi(props.formData.nominationCategory).then((data) => {
  endpointIdOptions.value = data
})
</script>
