<template>
  <component
    :is="parentModule ? 'div' : 'AdminPage'"
    :remove-scroll="true"
    :class="{ 'flex-1 min-w-0': parentModule }"
  >
    <FlotoCrudContainer
      sortable
      as-table
      descending-sorting
      :scrollable="parentModule ? false : true"
      :bulk-update-fn="bulkUpdateWorkflow"
      :fetch-fn="getWorkflows"
      :delete-fn="deleteWorkflow"
      :update-fn="updateWorkflow"
      :columns="tableColumns"
      :per-page="1000"
      :use-padding="false"
      @drag-start="isDragging = true"
      @drag-end="isDragging = false"
    >
      <template #add-controls="{ refreshList }">
        <MRow :gutter="0" class="!px-2 !flex !items-stretch mb-2">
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
            <FlotoLink
              id="create-workflow-btn"
              class="!h-full"
              as-button
              :to="
                addRoute ||
                getModuleRoute('advanced-workflow', 'create', {
                  state: { moduleName: currentModule },
                })
              "
            >
              {{ t('create_workflow') }}
            </FlotoLink>
          </MCol>
        </MRow>
        <FlotoModuleTabs
          class="!mx-2"
          v-if="!parentModule"
          :model-value="currentModule"
          :available-modules="[
            constants.REQUEST,
            constants.PROBLEM,
            constants.CHANGE,
            constants.RELEASE,
            constants.ASSET,
            constants.CMDB,
            constants.USER,
            constants.USER_LEAVE,
            constants.TASK,
            constants.ADMIN,
            constants.ASSET_MOVEMENT,
          ]"
          :excluded-modules="[]"
          @change="handleModuleTabChange($event, refreshList)"
        />
      </template>
      <template #form>
        <span />
      </template>
      <template #name="{ item, index }">
        <td class="resource-link">
          <FlotoLink
            :to="
              getModuleRoute('advanced-workflow', 'edit', {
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
      <template #type="{ item }">
        <td class="text-ellipsis">
          {{ t(`workflowModule.${item.type}`) }}
        </td>
      </template>
      <template #createdAt="{ item }">
        <MTooltip placement="topLeft">
          <template #trigger>
            <td class="text-ellipsis">
              {{ formatDateTime(item.createdAt) }}
            </td>
          </template>
          {{ formatDateTime(item.createdAt) }}
        </MTooltip>
      </template>
      <template #version="{ item }">
        <td class="text-ellipsis">
          {{ item.version }}
        </td>
      </template>
      <template #workflowVersionStatus="{ item }">
        <td class="text-ellipsis">
          {{ t(item.workflowVersionStatus) }}
        </td>
      </template>
      <template #trigger="{ item }">
        <MTooltip
          v-if="item.description && typeof item.description === 'string'"
          class="tooltip-content"
        >
          <template #trigger>
            <td class="text-ellipsis">
              {{ item.description || '---' }}
            </td>
          </template>
          <div style="word-break: break-word; white-space: pre-line">
            {{ item.description }}
          </div>
        </MTooltip>
        <td v-else class="text-ellipsis">---</td>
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
      <template #moduleName="{ item }">
        <td>
          {{ tc(item.moduleName) }}
        </td>
      </template>
      <template #actions="{ item, remove }">
        <td>
          <span class="flex items-center">
            <MButton
              v-if="!filterType"
              variant="transparent"
              :shadow="false"
              class="small-icon-button cursor-move drag-handle"
            >
              <MIcon name="arrows" size="lg" />
            </MButton>
            <FlotoLink
              :to="
                getModuleRoute(
                  parentResourceId ? 'service-catalog' : 'advanced-workflow',
                  parentResourceId ? 'create-workflow' : 'create',
                  {
                    state: {
                      cloningId: item.id,
                      moduleName:
                        currentModule === constants.ASSET ? currentModule : item.moduleName,
                    },
                  }
                )
              "
            >
              <MTooltip>
                <template #trigger>
                  <MButton variant="transparent" :shadow="false" class="small-icon-button">
                    <MIcon name="copy" size="lg" />
                  </MButton>
                </template>
                {{ t('duplicate') }}
              </MTooltip>
            </FlotoLink>
            <FlotoLink
              :to="
                getModuleRoute('advanced-workflow', 'edit', {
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
                  <MButton variant="transparent" :shadow="false" class="small-icon-button">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              only-icon
              size="lg"
              :message="t('confirm_delete_item', { item: t('workflow') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </component>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useNotifications } from '@/composables/useNotifications'
import constants from '@/constants'
import { useModules } from '@/composables/useModules'
import { formatDateTime } from '@utils/date'
import AutomationFilterPicker from '@components/automation-filter-picker.vue'
import {
  getWorkflowsApi,
  deleteWorkflowApi,
  toggleEnableApi,
  bulkUpdateWorkflowApi,
} from '../advanced-workflow-api'

defineOptions({ name: 'WorkflowList' })

const props = defineProps({
  parentModule: { type: String, default: undefined },
  parentResourceId: { type: Number, default: undefined },
  addRoute: { type: Object, default: undefined },
})

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const { errorNotification } = useNotifications()
const { getModuleRoute } = useModules()

const filterType = ref(null)
const isDragging = ref(false)
const listHistoryState = window.history.state || {}
const currentModule = ref(props.parentModule || listHistoryState.moduleName || constants.REQUEST)
const searchTerm = ref('')

const tableColumns = computed(() => [
  { name: t('name'), key: 'name' },
  ...(currentModule.value === constants.ASSET
    ? [
        {
          name: tc('asset_type'),
          key: 'moduleName',
        },
      ]
    : []),
  { name: t('type'), key: 'type', width: '100px' },
  { name: t('workflowModule.trigger'), key: 'trigger' },
  {
    name: t('created_time'),
    key: 'createdAt',
    width: '250px',
  },
  {
    name: t('version'),
    key: 'version',
    width: '100px',
  },
  {
    name: t('status'),
    key: 'workflowVersionStatus',
    width: '100px',
  },
  { name: t('enabled'), key: 'enabled', width: '80px' },
  {
    name: tc('action', 2),
    key: 'actions',
    width: '160px',
  },
])

function handleFilteTypeChange(value, refreshListFn) {
  filterType.value = value
  refreshListFn()
}

function handleModuleTabChange(value, refreshListFn) {
  if (value === currentModule.value) return
  currentModule.value = value
  refreshListFn()
}

function getWorkflows(limit, offset) {
  return getWorkflowsApi(
    {
      moduleName: currentModule.value,
      name: searchTerm.value,
      parentId: props.parentResourceId,
      filterType: filterType.value,
    },
    limit,
    offset
  ).then((data) => {
    const setup = route.query._setup
    if (setup) {
      // router.replace resolves the target synchronously, so an unroutable
      // location throws before there is a promise to .catch -- and this runs
      // inside the list's own .then, where an escape would fail the whole list.
      const notifyRedirectFailed = () =>
        errorNotification({ message: t('error'), description: t('error_occurred') })
      try {
        router
          .replace(
            getModuleRoute('advanced-workflow', 'create', {
              query: { ...route.query, moduleName: currentModule.value },
            })
          )
          .catch(notifyRedirectFailed)
      } catch {
        notifyRedirectFailed()
      }
    }
    return data
  })
}

function deleteWorkflow(item) {
  const moduleName = currentModule.value === constants.ASSET ? item.moduleName : currentModule.value
  return deleteWorkflowApi(moduleName, item.id)
}

function updateWorkflow(item) {
  return toggleEnableApi(currentModule.value, item.id, {
    disabled: item.disabled,
  })
}

function bulkUpdateWorkflow(items) {
  return bulkUpdateWorkflowApi(currentModule.value, items)
}
</script>

<style lang="less" scoped>
.tooltip-content {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
