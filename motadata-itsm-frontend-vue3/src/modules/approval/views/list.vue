<template>
  <component
    :is="parentModule ? 'div' : 'AdminPage'"
    :remove-scroll="true"
    :class="{ 'flex-1 min-w-0': parentModule }"
  >
    <FlotoCrudContainer
      ref="approvalWorkflowListRef"
      sortable
      descending-sorting
      as-table
      :scrollable="parentModule ? false : true"
      :default-item="currentApprovalSettings"
      :create-fn="updateApprovalSettings"
      :bulk-update-fn="bulkUpdateApproval"
      :fetch-fn="getApprovals"
      :delete-fn="deleteApproval"
      :update-fn="updateApproval"
      :columns="tableColumns"
      @drag-start="isDragging = true"
      @drag-end="isDragging = false"
      :use-padding="false"
    >
      <template #add-controls="{ refreshList, create }">
        <MRow :gutter="0" class="mx-4 mb-2 !flex !items-stretch">
          <MCol :size="6" class="!flex !items-stretch">
            <MInput
              id="search-box"
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template #prefix>
                <MIcon name="search" />
              </template>
            </MInput>
            <AutomationFilterPicker
              class="!h-full"
              :model-value="filterType"
              @change="($event) => handleFilteTypeChange($event, refreshList)"
            />
          </MCol>
          <MCol :size="6" class="m-align-button !h-auto">
            <MButton
              v-if="!parentModule"
              variant="default"
              :shadow="false"
              class="mr-2 !h-full"
              @click="create"
            >
              <div class="flex items-center">
                <MIcon name="cog" size="lg" class="mx-1" />
                {{ t('approval_setting') }}
              </div>
            </MButton>
            <FlotoLink
              id="create-approval-workflow-btn"
              class="!h-full"
              as-button
              :to="
                addRoute ||
                getModuleRoute('approval', 'create', {
                  query: { moduleName: currentModule },
                })
              "
            >
              {{ t('create_approval_workflow') }}
            </FlotoLink>
          </MCol>
        </MRow>
        <FlotoModuleTabs
          v-if="!parentModule"
          v-model="currentModule"
          :available-modules="[
            Constants.REQUEST,
            Constants.PROBLEM,
            Constants.CHANGE,
            Constants.RELEASE,
            Constants.ASSET,
            Constants.CMDB,
            Constants.ASSET_UPDATE,
            Constants.ASSET_MOVEMENT,
            Constants.PURCHASE,
            Constants.KNOWLEDGE,
          ]"
          show-asset-update-module
          @change="refreshList"
          use-padding
        />
      </template>
      <template #name="{ item, index }">
        <td class="resource-link">
          <FlotoLink
            :to="
              getModuleRoute('approval', 'edit', {
                params: {
                  id: item.id,
                  moduleName: item.moduleName,
                },
                // parentId rides in the query, not params: the edit path has no :parentId
                // segment, so vue-router 4 would discard it and the container's
                // service-catalog permission branch would never match.
                query: { parentId: item.parentId },
              })
            "
          >
            {{ index + 1 }}. {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template #enabled="{ item, update }">
        <td align="center">
          <MSwitch
            :checked="item.enabled"
            size="small"
            class="mr-2"
            @change="update({ ...item, disabled: !$event })"
          />
        </td>
      </template>
      <template #actions="{ item, remove }">
        <td>
          <span class="flex items-center">
            <MTooltip v-if="!filterType">
              <template #trigger>
                <MButton variant="transparent" class="small-icon-button drag-handle cursor-move">
                  <MIcon name="arrows" size="lg" />
                </MButton>
              </template>
              {{ t('move') }}
            </MTooltip>
            <FlotoLink
              :to="
                getModuleRoute(
                  parentResourceId ? 'service-catalog' : 'approval',
                  parentResourceId ? 'create-approval' : 'create',
                  {
                    query: { cloningId: item.id, moduleName: item.moduleName },
                  }
                )
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" class="small-icon-button">
                    <MIcon name="copy" size="lg" />
                  </MButton>
                </template>
                {{ t('duplicate') }}
              </MTooltip>
            </FlotoLink>
            <FlotoLink
              :to="
                getModuleRoute('approval', 'edit', {
                  params: {
                    id: item.id,
                    moduleName: item.moduleName,
                  },
                  query: { parentId: item.parentId },
                })
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" class="small-icon-button" size="lg">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :class="{ invisible: !item.canDelete }"
              :message="
                t('confirm_delete_item', {
                  item: tc('approval_workflow'),
                })
              "
              @confirm="remove"
            />
          </span>
        </td>
      </template>

      <!-- approval setting form slots -->
      <template #form-header>
        {{ t('approval_setting') }}
      </template>
      <template #form-items="{ item: approvalSettings, resetForm }">
        <ApprovalSettingsForm :settings="approvalSettings" :reset-form="resetForm" />
      </template>
      <template #form-actions="{ submit, cancel, item, processing }">
        <MButton id="update-btn" :loading="processing" @click="submit">
          {{ t('update') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoCrudContainer>
  </component>
</template>

<script setup>
import { ref, nextTick } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useModules } from '@/composables/useModules'
import {
  getApprovalWorkflowsApi,
  deleteApprovalWorkflowApi,
  toggleEnableApi,
  updateApprovalSettingApi,
  getApprovalSettingApi,
  bulkUpdateApprovalApi,
} from '../approval-api'
import AutomationFilterPicker from '@components/automation-filter-picker.vue'
import ApprovalSettingsForm from '../components/approval-settings-form.vue'

defineOptions({ name: 'ApprovalList' })

const { t, tc } = useI18n()
const route = useRoute()
const { getModuleRoute } = useModules()

const props = defineProps({
  parentModule: { type: String, default: undefined },
  parentResourceId: { type: Number, default: undefined },
  addRoute: { type: Object, default: undefined },
})

const approvalWorkflowListRef = ref(null)
const filterType = ref(null)
const isDragging = ref(false)
const currentApprovalSettings = ref({})
// TFS_40618 — Redirects from create/edit pass moduleName via history.state
// (URL stays clean). route.query.moduleName is retained as a backward-compat
// fallback for any external entry points that still link via query.
const stateModuleName = typeof window !== 'undefined' ? window.history.state?.moduleName : undefined
const currentModule = ref(
  props.parentModule || stateModuleName || route.query.moduleName || Constants.REQUEST
)
const searchTerm = ref('')
const tableColumns = [
  { name: `${t('name')}`, key: 'name' },
  { name: `${t('enabled')}`, key: 'enabled', width: '80px' },
  {
    name: `${tc('action', 2)}`,
    key: 'actions',
    width: '120px',
  },
]

// created() equivalent
getApprovalSettings()

function handleFilteTypeChange(value, refreshListFn) {
  filterType.value = value
  refreshListFn()
}

function getApprovalSettings() {
  getApprovalSettingApi().then((data) => {
    currentApprovalSettings.value = data
    const setup = route.query._setup
    if (setup) {
      try {
        const decodedSetup = JSON.parse(atob(decodeURIComponent(setup)))
        if (
          decodedSetup.defaultData &&
          decodedSetup.defaultData.approvalSettings &&
          decodedSetup.defaultData.approvalSettings.open
        ) {
          nextTick(() => {
            approvalWorkflowListRef.value.showCreateForm(data)
          })
        }
      } catch (e) {}
    }
  })
}

function getApprovals(limit, offset) {
  return getApprovalWorkflowsApi(
    {
      moduleName: currentModule.value,
      name: searchTerm.value,
      parentId: props.parentResourceId,
      filterType: filterType.value,
    },
    limit,
    offset,
    {
      ...(currentModule.value === Constants.ASSET_UPDATE
        ? { workflowCategory: Constants.MAKER_CHECKER }
        : {}),
    }
  ).then((data) => {
    return data
  })
}

function deleteApproval({ id, moduleName }) {
  return deleteApprovalWorkflowApi(moduleName, id)
}

function updateApproval(item) {
  return toggleEnableApi(item.moduleName, item.id, {
    disabled: item.disabled,
  })
}

function updateApprovalSettings(data) {
  return updateApprovalSettingApi(data).then((data) => {
    currentApprovalSettings.value = data
  })
}

function bulkUpdateApproval(items) {
  return bulkUpdateApprovalApi(currentModule.value, items)
}
</script>
