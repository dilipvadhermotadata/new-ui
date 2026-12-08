<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    :form-width="'65%'"
    :fetch-fn="getAutomaticPatchDeployments"
    :create-fn="createAutomaticPatchDeployment"
    :update-fn="updateAutomaticPatchDeployment"
    :delete-fn="deleteAutomaticPatchDeployment"
    :get-fn="getSingleAutomaticPatchDeployment"
    :columns="tableColumns"
    :default-item="defaultItem"
  >
    <template #add-controls="{ create }">
      <FlotoPageHeader :use-padding="true">
        <template #title>
          {{ tc('automatic_patch_deployment', 2) }}
        </template>
        <template #after-title>
          <MRow class="mb-4" :gutter="0">
            <MCol :size="12" class="text-right">
              <MButton id="create-auto-patch-deploy-btn" variant="primary" @click="create">
                {{ t('create_automatic_patch_deployment') }}
              </MButton>
            </MCol>
          </MRow>
        </template>
      </FlotoPageHeader>
    </template>

    <template #form-header="{ item }">
      {{ t(item.id ? 'edit_automatic_patch_deployment' : 'create_automatic_patch_deployment') }}
    </template>

    <template #form-items="{ item: autoPatchDeployment, resetForm }">
      <AutoPatchDeploymentForm
        :form-data="autoPatchDeployment"
        :reset-form="resetForm"
        @update:form-data="(newData) => Object.assign(autoPatchDeployment, newData)"
      />
    </template>

    <template #form-actions="{ submit, cancel, item, processing }">
      <MButton id="update-create-btn" :loading="processing" @click="submit">
        {{ t(item.id ? 'update' : 'create') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>

    <template #lastRunTime="{ item }">
      <td class="resource-link">
        {{ item.lastRunTime === 0 ? '---' : datetime(item.lastRunTime) }}
      </td>
    </template>

    <template #nextRunTime="{ item }">
      <td class="resource-link">
        {{ item.nextRunTime === 0 ? '---' : datetime(item.nextRunTime) }}
      </td>
    </template>

    <template #disabled="{ item }">
      <td class="resource-link">
        <MSwitch size="small" :checked="!item.disabled" @change="handleToggle(item)" />
      </td>
    </template>

    <template #actions="{ item, remove, edit }">
      <td>
        <span class="flex items-center">
          <MTooltip>
            <template #trigger>
              <MButton variant="transparent" class="small-icon-button" @click="edit">
                <MIcon name="pencil" size="lg" />
              </MButton>
            </template>
            {{ tc('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            only-icon
            :message="
              t('confirm_delete_item', {
                item: tc('automatic_patch_deployment'),
              })
            "
            size="lg"
            @confirm="remove"
          />
          <AutoPatchDeploymentsDrawer
            :ref="(el) => setViewRef(item.id, el)"
            :patch-deployment="item"
          />
          <MTooltip>
            <template #trigger>
              <MButton variant="transparent" class="small-icon-button">
                <MIcon name="eye" size="lg" @click="handleViewTrigger(item.id, item)" />
              </MButton>
            </template>
            {{ tc('view') }}
          </MTooltip>
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AutoPatchDeploymentsDrawer from '../../components/auto-patch-deployment/auto-patch-deployment-drawer.vue'
import {
  getAutomaticPatchDeploymentsApi,
  createAutomaticPatchDeploymentApi,
  updateAutomaticPatchDeploymentApi,
  deleteAutomaticPatchDeploymentApi,
  getAutomaticPatchDeploymentApi,
  toggleEnablePatchDeploymentApi,
} from '../../api/automatic-patch-deployment-api'
import AutoPatchDeploymentForm from './automatic-patch-deployment-form.vue'
import datetime from '@/filters/datetime'

defineOptions({ name: 'AutomaticPatchDeploymentList' })

const { t, tc } = useI18n()

const list = ref()
const viewRefs = ref({})

// TFS-40289: pre-fill expiry to 10 days for new APDs so deployments cannot
// remain stuck "In Progress" forever. Admin can still change or clear.
const APD_EXPIRY_DEFAULT_DAYS = 10
const defaultItem = computed(() => ({
  appSelectionType: 'all_application',
  expireAfter: APD_EXPIRY_DEFAULT_DAYS,
  expireAfterTimeUnit: 'days',
  timeIntervalUnit: 'hours',
  platform: 'windows',
  patchSeverities: ['critical', 'important', 'moderate', 'low', 'unspecified'],
}))

const tableColumns = ref([
  {
    name: `${tc('id')}`,
    key: 'name',
  },
  {
    name: `${tc('name')}`,
    key: 'displayName',
  },
  {
    name: `${tc('last_execution_time')}`,
    key: 'lastRunTime',
  },
  {
    name: `${tc('next_execution_time')}`,
    key: 'nextRunTime',
  },
  {
    name: `${tc('enable')}`,
    key: 'disabled',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
  },
])

function getAutomaticPatchDeployments(limit, offset) {
  return getAutomaticPatchDeploymentsApi({}, limit, offset)
}

function createAutomaticPatchDeployment(data) {
  return createAutomaticPatchDeploymentApi(data)
}

function handleToggle(item) {
  const data = { id: item.id, disabled: !item.disabled }
  return toggleEnablePatchDeploymentApi(data).then(() => refresh())
}

function updateAutomaticPatchDeployment(data) {
  return updateAutomaticPatchDeploymentApi(data)
}

function deleteAutomaticPatchDeployment({ id }) {
  return deleteAutomaticPatchDeploymentApi(id)
}

function getSingleAutomaticPatchDeployment({ id }) {
  return getAutomaticPatchDeploymentApi(id)
}

function refresh() {
  list.value?.refresh()
}
function setViewRef(id, el) {
  if (el) {
    viewRefs.value[id] = el
  }
}
const handleViewTrigger = (id, item) => {
  setTimeout(() => {
    viewRefs.value[id]?.open?.()
  }, 400)
}
</script>
