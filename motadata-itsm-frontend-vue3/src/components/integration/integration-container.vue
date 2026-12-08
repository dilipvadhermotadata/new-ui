<template>
  <FlotoCrudContainer
    ref="crudContainerRef"
    :fetch-fn="getIntegration"
    :scrollable="false"
    :create-fn="addIntegration"
    :columns="tableColumns"
    :show-no-data="true"
    as-table
  >
    <template #add-controls="{ create }">
      <component
        :is="stickySearch ? 'MAffix' : 'div'"
        v-if="!disabled"
        :offset-top="offsetTop"
        @change="searchAffixed = $event"
      >
        <div :class="{ 'pt-2': searchAffixed }">
          <MRow>
            <MCol class="text-right">
              <MButton variant="neutral" @click="create">
                {{ t('add_integration') }}
              </MButton>
            </MCol>
          </MRow>
          <MDivider class="mb-0 mx-1" />
        </div>
      </component>
    </template>

    <template #form-header>
      {{ t('add_integration') }}
    </template>

    <template #form-items="{ item: integration }">
      <IntegrationForm :integration="integration" :group-id="groupId" :resource="resource" />
    </template>

    <template #form-actions="{ submit, cancel, processing }">
      <MButton id="add-btn" :loading="processing" @click="submit">
        {{ tc('add') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>

    <template #jiraIssueKey="{ item }">
      <td class="text-ellipsis">
        <a :href="item.browseUrl" target="_blank">
          {{ item.jiraIssueKey }}
        </a>
      </td>
    </template>

    <template #project="{ item }">
      <td class="text-ellipsis">{{ item.projectKey }}</td>
    </template>

    <template #issueType="{ item }">
      <td class="text-ellipsis">{{ item.issueType }}</td>
    </template>

    <template #priority="{ item }">
      <td class="text-ellipsis">{{ item.priority }}</td>
    </template>

    <template #subject="{ item }">
      <td class="text-ellipsis">{{ item.subject }}</td>
    </template>

    <template #integrationType="{ item }">
      <td class="text-ellipsis">{{ item.integrationType }}</td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import Bus from '@utils/emitter'
import IntegrationForm from './integration-form.vue'
import { getIntegrationApi, createJiraApi } from './api'
import { useI18n } from '@/composables/useI18n'

const { t, tc } = useI18n()

// Props
const props = defineProps({
  disabled: { type: Boolean, default: false },
  resourceId: { type: Number, required: true },
  groupId: { type: Number, default: 0 },
  moduleName: { type: String, required: true },
  stickySearch: { type: Boolean, default: false },
  offsetTop: { type: Number, default: 0 },
  resource: { type: Object, required: true },
})

// Template refs
const crudContainerRef = ref(null)

// Reactive state
const searchAffixed = ref(false)

// Computed
const tableColumns = computed(() => [
  { name: `${tc('jira_id')}`, key: 'jiraIssueKey' },
  { name: `${tc('project')}`, key: 'project' },
  { name: `${t('issue_type')}`, key: 'issueType' },
  { name: `${t('priority')}`, key: 'priority' },
  { name: `${t('subject')}`, key: 'subject' },
  { name: `${t('Application')}`, key: 'integrationType' },
])

// Methods
function getIntegration(limit, offset) {
  // @TODO Apply filters here
  return getIntegrationApi(props.resourceId, limit, offset)
}

function addIntegration(data) {
  return createJiraApi(props.resourceId, { ...data })
}

// Lifecycle
onMounted(() => {
  const createIntegrationHandler = () => {
    crudContainerRef.value?.showCreateForm()
  }
  Bus.on('create-integration', createIntegrationHandler)

  onBeforeUnmount(() => {
    Bus.off('create-integration', createIntegrationHandler)
  })
})
</script>
