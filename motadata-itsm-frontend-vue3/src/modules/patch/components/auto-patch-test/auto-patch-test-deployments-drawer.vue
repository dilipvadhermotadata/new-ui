<template>
  <FlotoDrawer width="55%" :open="isDrawerOpen" @hide="hideDrawer">
    <template #title> {{ patchTest.name }}: {{ patchTest.displayName }} </template>
    <MTab v-model:activeKey="activeTabKey" size="small">
      <MTabPane key="patch-deployment" :tab="tc('patch_deployment')">
        <FlotoCrudContainer
          as-table
          :fetch-fn="getAutoPatchDeployments"
          :columns="tableColumns"
          immediate
        >
          <template #add-controls="{ refreshList }">
            <MRow class="items-center" :gutter="0">
              <MCol :size="6" class="!flex !items-center !mb-4">
                <div>
                  <MInput
                    v-model="searchTerm"
                    class="search-box !mr-2"
                    :placeholder="tc('search')"
                    @enterKey="refreshList"
                  >
                    <template #prefix>
                      <MIcon name="search" />
                    </template>
                  </MInput>
                </div>
                <MDropdown
                  :options="filterOptions"
                  :model-value="filterType"
                  @change="handleChange($event, refreshList)"
                >
                  <template #trigger>
                    <MButton variant="transparent" :shadow="false" class="pr-1">
                      {{ tc(filterType) }}
                      <MIcon name="filter" size="lg" />
                    </MButton>
                  </template>
                </MDropdown>
              </MCol>
            </MRow>
          </template>

          <template #name="{ item }">
            <td class="text-ellipsis">
              <ResourceListTitle
                v-if="item.id"
                :name="item.name"
                open-in-new-tab
                :link="
                  modulesStore.getModuleRoute('remote-deployment', 'view', {
                    params: {
                      id: item.id,
                      configType: Constants.PATCH_REMOTE_DEPLOYMENT,
                    },
                  })
                "
              />
            </td>
          </template>

          <template #displayName="{ item }">
            <td class="text-ellipsis">
              {{ item.displayName || '---' }}
            </td>
          </template>

          <template #status="{ item }">
            <td class="text-ellipsis">
              {{
                item.remoteDeployStage
                  ? (
                      remoteDeployStageOptionsValue.find((p) => p.key === item.remoteDeployStage) ||
                      {}
                    ).text
                  : '---'
              }}
            </td>
          </template>

          <template #testStatus="{ item }">
            <td class="text-ellipsis">
              {{
                item.testStatus
                  ? (testStatusOptionsValue.find((p) => p.key === item.testStatus) || {}).text
                  : '---'
              }}
            </td>
          </template>

          <template #createdTime="{ item }">
            <td class="text-ellipsis">
              {{ !item.createdTime ? '---' : datetime(item.createdTime) }}
            </td>
          </template>

          <template #observationStartTime="{ item }">
            <td class="text-ellipsis">
              {{ !item.observationStartTime ? '---' : datetime(item.observationStartTime) }}
            </td>
          </template>

          <template #remainingApprovalTime="{ item }">
            <td class="text-ellipsis">
              {{ !item.remainingApprovalTime ? '---' : datetime(item.remainingApprovalTime) }}
            </td>
          </template>

          <template #actions="{ item, refreshList }">
            <td>
              <MTooltip>
                <template #trigger>
                  <MIcon
                    name="times"
                    class="text-secondary-red"
                    :disabled="item.testStatus !== 'under_observation'"
                    @click="markAsFailed(item, refreshList)"
                  />
                </template>
                {{ tc('marked_as_failed') }}
              </MTooltip>
            </td>
          </template>
        </FlotoCrudContainer>
      </MTabPane>

      <!-- Analytics Tab -->
      <MTabPane key="analytics" :tab="tc('analytics')">
        <AnalyticsTab :patch-test="patchTest" />
      </MTabPane>
    </MTab>

    <template #actions="{ hide }">
      <MButton id="done-btn" variant="default" @click="hide">
        {{ tc('done') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, defineExpose } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@constants'
import { remoteDeployStageOptions } from '@modules/remote-deployment/helpers/options-map'
import { testStatusOptions } from '@modules/patch/helpers/options-map'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import {
  getAutoPatchDeploymentsApi,
  markDeploymentAsFailedApi,
} from '../../api/auto-test-patch-api'
import datetime from '@/filters/datetime'
import AnalyticsTab from './analytics-tab.vue'

defineOptions({ name: 'AutoPatchTestDeploymentsDrawer' })

const props = defineProps({
  patchTest: { type: Object, required: true },
})

const { t, tc } = useI18n()
const modulesStore = useModulesStore()

const isDrawerOpen = ref(false)
const searchTerm = ref('')
const filterType = ref('pending')
const activeTabKey = ref('patch-deployment')

const testStatusOptionsValue = testStatusOptions()
const remoteDeployStageOptionsValue = remoteDeployStageOptions()

const tableColumns = computed(() => [
  { key: 'name', name: `${tc('id')}` },
  { key: 'displayName', name: `${tc('name')}` },
  { key: 'status', name: `${tc('status')}` },
  { key: 'testStatus', name: `${t('test_status')}` },
  { key: 'createdTime', name: `${tc('created_time')}` },
  {
    key: 'observationStartTime',
    name: `${tc('observation_start_time')}`,
  },
  {
    key: 'remainingApprovalTime',
    name: `${tc('remaining_approval_time')}`,
  },
  { key: 'actions', name: `${tc('action', 2)}` },
])

const filterOptions = computed(() => [
  { key: 'all', text: `${tc('all')}` },
  { key: 'pending', text: `${tc('pending')}` },
  { key: 'completed', text: `${tc('completed')}` },
])

function handleChange(option, refreshFn) {
  filterType.value = option.key
  refreshFn()
}

function hideDrawer() {
  setTimeout(() => {
    isDrawerOpen.value = false
    filterType.value = 'pending'
  }, 200)
}

function getAutoPatchDeployments(limit, offset) {
  const filters = {}
  if (searchTerm.value) {
    filters.name = searchTerm.value
  }
  if (filterType.value === 'pending') {
    filters.pending = ['pending', 'under_observation']
  }
  if (filterType.value === 'completed') {
    filters.completed = ['success', 'failed']
  }
  return getAutoPatchDeploymentsApi(filters, limit, offset, props.patchTest.id)
}

function markAsFailed(item, refreshFn) {
  markDeploymentAsFailedApi(item.id).then(() => {
    refreshFn()
  })
}

defineExpose({
  open: () => {
    isDrawerOpen.value = true
  },
})
</script>
