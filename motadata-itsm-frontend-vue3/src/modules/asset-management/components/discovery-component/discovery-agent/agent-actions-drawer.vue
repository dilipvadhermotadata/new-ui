<template>
  <a class="ml-2 mr-2" @click="triggerAction">
    <slot>
      <MButton id="agent-actions-btn" variant="primary">
        {{ tc('agent_actions') }}
      </MButton>
    </slot>
    <FlotoDrawer :open="showDrawer" width="65%" @hide="hideDrawer">
      <template v-slot:title>
        {{ tc('agent_actions') }}
      </template>
      <FlotoCrudContainer
        ref="listRef"
        as-table
        prepend-new-item
        :columns="tableColumns"
        :fetch-fn="getAgentActions"
        :update-fn="updateAgentAction"
        :create-fn="createAgentAction"
        :default-item="defaultItem"
        form-width="55%"
      >
        <template v-slot:add-controls="{ refreshList, create }">
          <MRow :gutter="0">
            <MCol :size="12" class="!flex items-center justify-between w-full">
              <div class="flex-1 mr-2">
                <FlotoSearchBar
                  ref="searchBarRef"
                  :module-name="Constants.AGENT_ACTIONS"
                  :allow-save-search="false"
                  :allow-keywords="false"
                  :persist-criteria="false"
                  prevent-supported-api
                  @change="applyCriteria($event, refreshList)"
                />
              </div>
              <MButton variant="primary" shape="circle" :aria-label="t('add')" @click="create">
                <MIcon name="plus" size="md" />
              </MButton>
            </MCol>
          </MRow>
        </template>
        <template v-slot:form-header="{ item }">
          {{ item.id ? t('edit_action_task') : t('create_action_task') }}
        </template>
        <template v-slot:form-items="{ item, resetForm }">
          <AgentActionsForm :form-data="item" :reset-form="resetForm" />
        </template>
        <template v-slot:form-actions="{ submit, cancel, item, processing }">
          <MButton
            id="publish-btn"
            variant="primary"
            :loading="processing"
            type="submit"
            @click="handlePublish(item, submit)"
          >
            {{ t('publish') }}
          </MButton>
          <MButton
            v-if="canSaveAsDraft"
            id="saveas-draft-btn"
            :loading="processing"
            type="submit"
            @click="handleSaveAsDraft(item, submit)"
          >
            {{ tc('save_as_draft') }}
          </MButton>
          <MButton id="cancel-btn" variant="default" @click="cancel">
            {{ t('cancel') }}
          </MButton>
        </template>
        <template v-slot:name="{ item }">
          <td class="text-ellipsis">
            <ResourceListTitle :name="item.name" />
          </td>
        </template>
        <template v-slot:agentActionType="{ item }">
          <td class="text-ellipsis">
            <span v-if="item.agentActionType" :title="tc(item.agentActionType)">{{
              tc(item.agentActionType)
            }}</span>
            <span v-else>---</span>
          </td>
        </template>
        <template v-slot:createdById="{ item }">
          <td class="text-ellipsis">
            <span v-if="item.createdById"> <FlotoUserDrawer :user-id="item.createdById" /></span>
            <span v-else>---</span>
          </td>
        </template>
        <template v-slot:createdAt="{ item }">
          <td class="text-ellipsis">
            <span v-if="item.createdAt">{{ datetime(item.createdAt) }}</span>
            <span v-else>---</span>
          </td>
        </template>
        <template v-slot:installAfterTime="{ item }">
          <td class="text-ellipsis">
            <span v-if="item.installAfterTime">{{ datetime(item.installAfterTime) }}</span>
            <span v-else>---</span>
          </td>
        </template>
        <template v-slot:expireTime="{ item }">
          <td class="text-ellipsis">
            <span v-if="item.expireTime">{{ datetime(item.expireTime) }}</span>
            <span v-else>---</span>
          </td>
        </template>
        <template v-slot:updatedTime="{ item }">
          <td class="text-ellipsis">
            <span v-if="item.updatedTime">{{ datetime(item.updatedTime) }}</span>
            <span v-else>---</span>
          </td>
        </template>
        <template v-slot:totalInstallations="{ item }">
          <td class="text-ellipsis">
            <span v-if="hasNoAgentTasks(item)">---</span>
            <span v-else>{{ item.totalInstallations || 0 }}</span>
          </td>
        </template>
        <template v-slot:totalSuccessfulAgentTasks="{ item }">
          <td class="text-ellipsis">
            <span v-if="hasNoAgentTasks(item)">---</span>
            <span v-else :class="{ 'text-success': item.totalSuccessfulAgentTasks }">{{
              item.totalSuccessfulAgentTasks || 0
            }}</span>
          </td>
        </template>
        <template v-slot:totalFailedAgentTasks="{ item }">
          <td class="text-ellipsis">
            <span v-if="hasNoAgentTasks(item)">---</span>
            <span v-else :class="{ 'text-secondary-red': item.totalFailedAgentTasks }">{{
              item.totalFailedAgentTasks || 0
            }}</span>
          </td>
        </template>
        <template v-slot:remoteDeployStage="{ item }">
          <td class="text-ellipsis">
            <AgentActionStatusTag :status="item.remoteDeployStage" />
          </td>
        </template>
        <template v-slot:actions="{ item, edit }">
          <td class="text-ellipsis">
            <div class="flex items-center">
              <MTooltip v-if="item.remoteDeployStage === 'draft'">
                <template v-slot:trigger>
                  <MButton variant="transparent" class="small-icon-button" @click="edit">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
              <AgentActionsViewDrawer :resource="item" />
              <CancelAgentActions
                v-if="
                  item.remoteDeployStage === 'ready_to_deploy' ||
                  item.remoteDeployStage === 'draft' ||
                  item.remoteDeployStage === 'in_progress'
                "
                :resource="item"
                :module-name="Constants.AGENT_ACTIONS"
                :update-api="updateAgentAction"
                :refresh-list="refresh"
              />
            </div>
          </td>
        </template>
      </FlotoCrudContainer>
      <template v-slot:actions="{ hide }">
        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('done') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </a>
</template>
<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import datetime from '@/filters/datetime.js'
import {
  searchRemoteDeploymentApi,
  createApi,
  updateApi,
} from '@/modules/remote-deployment/remote-deployment-api'
import AgentActionsForm from './agent-actions-form.vue'
import AgentActionsViewDrawer from './agent-actions-view-drawer.vue'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import CancelAgentActions from './cancel-agent-actions.vue'
import AgentActionStatusTag from './agent-action-status-tag.vue'
import { POWER_ACTION_TYPES, STAGES_WITHOUT_AGENT_TASKS } from '@/data/remote-deployment'

defineOptions({ name: 'AgentActionsDrawer' })

const { t, tc } = useI18n()

const props = defineProps({
  resource: { type: Object, default: undefined },
  type: {
    type: String,
    default: 'agent',
  },
})

const emit = defineEmits(['trigger'])

const showDrawer = ref(false)
const publish = ref(false)
const canSaveAsDraft = ref(true)
const processing = ref(false)
const listRef = ref(null)
const searchBarRef = ref(null)

const defaultItem = {
  configType: 'remote_agent_actions',
}

const searchCriterias = ref({
  quals: [],
  type: 'FlatQualificationRest',
})

const tableColumns = [
  {
    name: `${tc('id')}`,
    key: 'name',
    sortable: true,
  },
  {
    name: `${tc('name')}`,
    key: 'displayName',
  },
  {
    name: `${tc('action_type')}`,
    key: 'agentActionType',
  },
  {
    name: `${tc('created_by')}`,
    key: 'createdById',
    sortable: true,
  },
  {
    name: `${tc('status')}`,
    key: 'remoteDeployStage',
  },
  {
    name: `${tc('created_date')}`,
    key: 'createdAt',
    sortable: true,
  },
  {
    name: `${tc('start_date')}`,
    key: 'installAfterTime',
    sortable: true,
  },
  {
    name: `${tc('end_date')}`,
    key: 'expireTime',
    sortable: true,
  },
  {
    name: `${tc('total_agents')}`,
    key: 'totalInstallations',
  },
  {
    name: `${tc('success')}`,
    key: 'totalSuccessfulAgentTasks',
  },
  {
    name: `${tc('failed')}`,
    key: 'totalFailedAgentTasks',
  },
  {
    name: `${tc('action')}`,
    key: 'actions',
    minWidth: '200px',
  },
]

function applyCriteria(searchCriteria, refreshList) {
  searchCriterias.value = searchCriteria
  refreshList()
}

function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    showDrawer.value = true
  }, 400)
}

function hasNoAgentTasks(item) {
  return STAGES_WITHOUT_AGENT_TASKS.includes(item.remoteDeployStage)
}

function hideDrawer() {
  showDrawer.value = false
  // The drawer body (and its search bar) is destroyed on close but this component isn't,
  // so the old filter would be reapplied when the list remounts on reopen.
  searchCriterias.value = {
    quals: [],
    type: 'FlatQualificationRest',
  }
}

function refresh() {
  listRef.value.refresh()
}

function getAgentActions(limit, offset, sortedColumn) {
  return searchRemoteDeploymentApi(
    Constants.AGENT_ACTIONS,
    searchCriterias.value,
    limit,
    offset,
    sortedColumn
  ).then((data) => {
    return data
  })
}

function handlePublish(item, submit) {
  if (hasNoWayToRespond(item)) {
    // The form already shows this error, but it can sit below the fold; bring it into view so the click visibly responds.
    document
      .getElementById('no-user-response-error')
      ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    return
  }
  publish.value = true
  return submit(item)
}

// Skip/Postpone with both turned off gives the endpoint user nothing to respond with.
function hasNoWayToRespond(item) {
  return (
    POWER_ACTION_TYPES.includes(item.agentActionType) &&
    item.shutdownMode === 'allow_skip_or_postpone' &&
    !item.allowSkip &&
    !item.allowUserToPostpone
  )
}

function handleSaveAsDraft(item, submit) {
  publish.value = false
  return submit(item)
}

function createAgentAction(data) {
  processing.value = true
  return createApi(
    {
      ...data,
      remoteDeployStage: publish.value ? 'ready_to_deploy' : 'draft',
    },
    Constants.AGENT_ACTIONS
  )
    .then((data) => {
      return data
    })
    .finally(() => (processing.value = false))
}

function updateAgentAction(item, submit) {
  processing.value = true
  const remoteDeployStage =
    item.remoteDeployStage === 'cancelled'
      ? 'cancelled'
      : publish.value
        ? 'ready_to_deploy'
        : 'draft'
  return updateApi(
    {
      ...item,
      remoteDeployStage,
    },
    Constants.AGENT_ACTIONS
  )
    .then((data) => {
      processing.value = false
      return data
    })
    .finally(() => (processing.value = false))
}
</script>
