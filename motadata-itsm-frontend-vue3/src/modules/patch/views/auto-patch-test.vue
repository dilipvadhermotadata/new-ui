<template>
  <FlotoCrudContainer
    as-table
    form-width="60%"
    :columns="tableColumns"
    :fetch-fn="fetchFn"
    :update-fn="updateFn"
    :delete-fn="deleteFn"
    :create-fn="createFn"
    :default-item="defaultData"
  >
    <template #add-controls="{ create }">
      <FlotoPageHeader :use-padding="true" use-divider :title="tc('auto_patch_test', 2)">
        <template #after-title>
          <div class="text-right">
            <MButton id="create-btn" variant="primary" @click="create">
              {{ tc('create') }}
            </MButton>
          </div>
        </template>
      </FlotoPageHeader>
    </template>

    <template #form-header="{ item }">
      {{ tc(item.id ? 'edit_auto_patch_test' : 'create_auto_patch_test') }}
    </template>

    <template #form-items="{ item: patch, resetForm }">
      <AutoPatchTestForm :patch="patch" :reset-form="resetForm" />
    </template>

    <template #form-actions="{ submit, cancel, processing, item }">
      <MButton id="update-create-btn" :loading="processing" @click="submit">
        {{ tc(item.id ? 'update' : 'create') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="cancel">
        {{ t('cancel') }}
      </MButton>
    </template>

    <template #id="{ item }">
      <td class="text-ellipsis">
        {{ item.name || '---' }}
      </td>
    </template>

    <template #displayName="{ item }">
      <td class="text-ellipsis">
        {{ item.displayName || '---' }}
      </td>
    </template>

    <template #totalTests="{ item }">
      <td class="text-ellipsis">
        {{ item.totalTests || '---' }}
      </td>
    </template>

    <template #pendingTests="{ item }">
      <td class="text-ellipsis">
        {{ item.pendingTests || '---' }}
      </td>
    </template>

    <template #completedTests="{ item }">
      <td class="text-ellipsis">
        {{ item.completedTests || '---' }}
      </td>
    </template>

    <template #lastRunTime="{ item }">
      <td class="text-ellipsis">
        {{ !item.lastRunTime ? '---' : datetime(item.lastRunTime) }}
      </td>
    </template>

    <template #nextRunTime="{ item }">
      <td class="text-ellipsis">
        {{ !item.nextRunTime ? '---' : datetime(item.nextRunTime) }}
      </td>
    </template>

    <template #enabled="{ item, refreshList }">
      <td align="center">
        <MSwitch
          :checked="item.enabled"
          size="small"
          class="mr-2"
          @change="toggleFn({ ...item, disabled: !$event }, refreshList)"
        />
      </td>
    </template>

    <template #actions="{ remove, edit, item }">
      <td class="text-ellipsis">
        <span class="flex items-center">
          <MTooltip>
            <template #trigger>
              <MButton variant="transparent" class="small-icon-button" @click="edit(item.id, item)">
                <MIcon name="pencil" />
              </MButton>
            </template>
            {{ t('edit') }}
          </MTooltip>
          <FlotoDeleteBtn
            :message="
              t('confirm_remove_item', {
                item: tc('auto_patch_test'),
              })
            "
            only-icon
            size="lg"
            @confirm="remove"
          />
          <MTooltip>
            <template #trigger>
              <MButton variant="transparent" class="small-icon-button">
                <MIcon name="eye" size="lg" @click="handleViewTrigger(item.id, item)" />
              </MButton>
            </template>
            {{ tc('view') }}
          </MTooltip>
          <AutoPatchTestDeploymentsDrawer
            :ref="(el) => setViewRef(item.id, el)"
            :patch-test="item"
          />
        </span>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getApi,
  deleteApi,
  createApi,
  updateApi,
  toggleEnableApi,
} from '../api/auto-test-patch-api'
import AutoPatchTestDeploymentsDrawer from '../components/auto-patch-test/auto-patch-test-deployments-drawer.vue'
import AutoPatchTestForm from '../components/auto-patch-test/auto-patch-test-form.vue'
import datetime from '@/filters/datetime'

defineOptions({ name: 'AutoPatchTestList' })

const { t, tc } = useI18n()

const tableColumns = ref([
  { name: `${tc('id')}`, key: 'id' },
  { name: `${tc('name')}`, key: 'displayName' },
  {
    name: `${tc('total_test', 2)}`,
    key: 'totalTests',
  },
  {
    name: `${tc('pending_test', 2)}`,
    key: 'pendingTests',
  },
  {
    name: `${tc('completed_test', 2)}`,
    key: 'completedTests',
  },
  { name: `${tc('last_execution_time')}`, key: 'lastRunTime' },
  {
    name: `${tc('next_execution_time')}`,
    key: 'nextRunTime',
  },
  {
    name: `${tc('enable')}`,
    key: 'enabled',
    width: '70px',
  },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
  },
])

const defaultData = computed(() => ({
  appSelectionType: 'all_application',
  expireAfterTimeUnit: 'hours',
  patchSeverities: ['critical', 'important', 'moderate', 'low', 'unspecified'],
  platform: 'windows',
}))

function fetchFn(limit, offset) {
  return getApi(limit, offset)
}

function updateFn(data) {
  return updateApi(data)
}

function createFn(data) {
  return createApi(data)
}

function deleteFn(item) {
  return deleteApi(item)
}

function toggleFn(data, refreshFn) {
  return toggleEnableApi(data.id, { disabled: data.disabled }).then(() => refreshFn())
}
// drawer programmatic control (per-row refs keyed by id)
const viewRefs = ref({})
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
