<template>
  <AdminPage remove-scroll>
    <FlotoCrudContainer
      :sortable="false"
      as-table
      descending-sorting
      scrollable
      :bulk-update-fn="bulkUpdateWorkflowDefinition"
      :fetch-fn="getWorkflowDefinations"
      :delete-fn="deleteWorkflowDefinition"
      :update-fn="updateWorkflow"
      :columns="tableColumns"
      :per-page="1000"
      :use-padding="false"
      @drag-start="isDragging = true"
      @drag-end="isDragging = false"
    >
      <template v-slot:add-controls="{ refreshList }">
        <MRow :gutter="0" class="px-4 mb-2 !flex !items-stretch">
          <MCol :size="6" class="!flex !items-stretch">
            <MInput
              id="search-box"
              v-model="searchTerm"
              class="search-box"
              :placeholder="t('search')"
              @enterKey="refreshList"
            >
              <template v-slot:prefix>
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
            <MCol v-if="hasCmdbModule" class="m-align-button flex justify-end ml-auto gap-x-1">
              <ConfigureDiscoveryDrawer />
            </MCol>
            <FlotoLink
              id="create-discovery-pattern-btn"
              class="!h-full"
              as-button
              :to="addRoute || getModuleRoute('workflow-definition', 'create')"
            >
              {{ t('create_discovery_pattern') }}
            </FlotoLink>
          </MCol>
        </MRow>
        <MAffix class="mb-4 px-4">
          <MTab v-model:activeKey="currentTab" class="affixed-tab" @change="refreshList">
            <MTabPane key="classification" :tab="tc('classification')" class="flex" />
            <MTabPane key="discovery" :tab="tc('discovery')" class="flex" />
          </MTab>
        </MAffix>
      </template>
      <template v-slot:form>
        <span />
      </template>
      <template v-slot:name="{ item, index }">
        <td class="resource-link">
          <FlotoLink
            :to="
              getModuleRoute('workflow-definition', 'edit', {
                params: {
                  id: item.id,
                  moduleName:
                    currentModule === Constants.DISCOVERY ? currentModule : item.moduleName,
                },
              })
            "
          >
            {{ index + 1 }}. {{ item.name }}
          </FlotoLink>
        </td>
      </template>
      <template v-slot:description="{ item }">
        <td class="text-ellipsis">
          {{ item.description }}
        </td>
      </template>
      <template v-slot:discoveryPatternType="{ item }">
        <td class="text-ellipsis">
          {{ tc(item.discoveryPatternType) || '---' }}
        </td>
      </template>
      <template v-slot:updatedAt="{ item }">
        <MTooltip placement="topLeft">
          <template v-slot:trigger>
            <td class="text-ellipsis">
              {{ datetime(item.updatedAt) }}
            </td>
          </template>
          {{ datetime(item.updatedAt) }}
        </MTooltip>
      </template>
      <template v-slot:enabled="{ item, update }">
        <td align="center">
          <MSwitch
            :checked="item.enabled"
            size="small"
            class="mr-2"
            @change="update({ ...item, disabled: !$event })"
          />
        </td>
      </template>
      <template v-slot:actions="{ item, remove }">
        <td>
          <span class="flex items-center">
            <FlotoLink
              :to="
                getModuleRoute('workflow-definition', 'create', {
                  query: {
                    cloningId: item.id,
                    moduleName:
                      currentModule === Constants.DISCOVERY ? currentModule : item.moduleName,
                  },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" :shadow="false" class="small-icon-button">
                    <MIcon name="copy" size="lg" />
                  </MButton>
                </template>
                {{ t('duplicate') }}
              </MTooltip>
            </FlotoLink>
            <FlotoLink
              v-if="item.canEdit"
              :to="
                getModuleRoute('workflow-definition', 'edit', {
                  params: {
                    id: item.id,
                    moduleName:
                      currentModule === Constants.DISCOVERY ? currentModule : item.moduleName,
                  },
                })
              "
            >
              <MTooltip>
                <template v-slot:trigger>
                  <MButton variant="transparent" :shadow="false" class="small-icon-button">
                    <MIcon name="pencil" size="lg" />
                  </MButton>
                </template>
                {{ t('edit') }}
              </MTooltip>
            </FlotoLink>
            <FlotoDeleteBtn
              v-if="item.canDelete"
              only-icon
              size="lg"
              :message="t('confirm_delete_item', { item: t('discovery_pattern') })"
              @confirm="remove"
            />
          </span>
        </td>
      </template>
    </FlotoCrudContainer>
  </AdminPage>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useLicenseComputed } from '@/state/license/helpers'
import Constants from '@constants'
import ConfigureDiscoveryDrawer from '../components/configure-discovery.vue'
import AutomationFilterPicker from '@/components/automation-filter-picker.vue'
import {
  getWorkflowDefinitionsApi,
  deleteWorkflowDefinitionApi,
  toggleEnableApi,
  bulkUpdateWorkflowDefinitionApi,
} from '../workflow-definition-api'
import datetime from '@/filters/datetime'

defineOptions({ name: 'WorkflowList' })

const props = defineProps({
  parentResourceId: { type: Number, default: undefined },
  addRoute: { type: Object, default: undefined },
})

const { t, tc } = useI18n()
const { getModuleRoute } = useModules()
const route = useRoute()
const router = useRouter()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const filterType = ref(null)
const isDragging = ref(false)
const currentModule = ref(route.params.moduleName || Constants.DISCOVERY)
const searchTerm = ref('')
const currentTab = ref('classification')

const hasCmdbModule = computed(() => {
  return availableModulesInLicense.value.indexOf(Constants.CMDB) >= 0
})

const tableColumns = computed(() => {
  return [
    { name: t('name'), key: 'name' },
    ...(currentTab.value === 'discovery'
      ? [
          {
            name: t('discovery_type'),
            key: 'discoveryPatternType',
          },
        ]
      : []),
    { name: t('description'), key: 'description' },
    {
      name: t('updated_time'),
      key: 'updatedAt',
      width: '250px',
    },
    { name: t('enabled'), key: 'enabled', width: '80px' },
    {
      name: tc('action', 2),
      key: 'actions',
      width: '120px',
    },
  ]
})

function handleFilteTypeChange(value, refreshListFn) {
  filterType.value = value
  refreshListFn()
}

function getWorkflowDefinations(limit, offset) {
  return getWorkflowDefinitionsApi(
    {
      name: searchTerm.value,
      filterType: filterType.value,
      type: currentTab.value,
    },
    limit,
    offset
  ).then((data) => {
    const setup = route.query._setup
    if (setup) {
      try {
        router.replace(
          getModuleRoute('workflow-definition', 'create', {
            query: route.query,
          })
        )
      } catch (e) {
        // ignore
      }
    }
    return data
  })
}

function deleteWorkflowDefinition(item) {
  return deleteWorkflowDefinitionApi(item.id)
}

function updateWorkflow(item) {
  return toggleEnableApi(item.id, {
    disabled: item.disabled,
  })
}

function bulkUpdateWorkflowDefinition(items) {
  return bulkUpdateWorkflowDefinitionApi(items)
}
</script>
