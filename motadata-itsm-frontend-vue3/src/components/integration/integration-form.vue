<template>
  <FlotoContentLoader :loading="loading">
    <MRow>
      <MCol>
        <MRow>
          <MCol :size="6">
            <FlotoFormItem v-model="resource.subject" disabled :label="tc('subject')" />
          </MCol>
        </MRow>
        <MRow>
          <MCol>
            <FlotoFormItem :label="tc('description')">
              <FlotoRichEditor
                v-model="resource.description"
                :no-bg-white="true"
                disabled
                class="ant-input-disabled"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol>
            <FlotoFormItem
              :label="tc('project')"
              rules="required"
              :model-value="integration.projectKey"
            >
              <FlotoDropdownPicker
                v-model="integration.projectKey"
                as-input
                :options="projectOptions"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol>
            <FlotoFormItem
              :label="tc('issue_type')"
              rules="required"
              :model-value="integration.issueType"
            >
              <FlotoDropdownPicker
                v-model="integration.issueType"
                @update:model-value="(v) => (integration.issueType = v)"
                as-input
                :options="issueTypeOptions"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
        <MRow>
          <MCol>
            <FlotoFormItem
              :label="tc('priority')"
              rules="required"
              :model-value="integration.priority"
            >
              <FlotoDropdownPicker
                v-model="integration.priority"
                @update:model-value="(v) => (integration.priority = v)"
                as-input
                :options="priorityOptions"
              />
            </FlotoFormItem>
          </MCol>
        </MRow>
      </MCol>
    </MRow>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { getJiraIssueInfoApi } from './api'
import { useI18n } from '@/composables/useI18n'

const { tc } = useI18n()

// props
const props = defineProps({
  integration: { type: Object, required: true },
  resource: { type: Object, required: true },
  groupId: { type: Number, default: 0 },
})

// state
const metadata = ref({})
const loading = ref(false)

// computed
const projectOptions = computed(() => {
  const options = metadata.value.projects || []
  return options.map((o) => ({ key: o.key, text: o.name }))
})

const issueTypeOptions = computed(() => {
  const options = metadata.value.issueTypes || []
  return options.map((o) => ({ key: o.id, text: o.description }))
})

const priorityOptions = computed(() => {
  const options = metadata.value.priorities || []
  return options.map((o) => ({ key: o.id, text: o.name }))
})

// lifecycle
onMounted(async () => {
  loading.value = true
  const result = await getJiraIssueInfoApi()
  metadata.value = result
  loading.value = false
})
</script>
