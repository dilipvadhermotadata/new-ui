<template>
  <FlotoCrudContainer
    ref="listRef"
    :as-table="!isCardView"
    :skeleton="isCardView ? 'card' : 'table'"
    :scrollable="scrollable"
    :immediate="immediate"
    :fetch-fn="fetchOsApplicationFn"
    :columns="tableColumns"
    :selectable="selectable"
    v-bind="attrs"
    @selection-change="emit('selection-change', $event)"
  >
    <template v-if="searchable" #add-controls="{ refreshList }">
      <MRow class="mb-4 items-center">
        <MCol :size="statusFilterable || cardView ? 8 : 12" class="flex items-center">
          <FlotoSearchBar
            ref="searchBarRef"
            :allow-keywords="false"
            :allow-save-search="false"
            :persist-criteria="false"
            prevent-supported-api
            :module-name="`command_${type}_${configType}`"
            @change="applyCriteria($event, refreshList)"
          />
        </MCol>
        <MCol
          v-if="statusFilterable || cardView"
          :size="4"
          class="!flex !justify-end items-center gap-2"
        >
          <AutomationFilterPicker
            v-if="statusFilterable"
            class="!h-full !mx-0"
            multiple
            :model-value="selectedStates"
            :options="executionStatusOptionsRef"
            :all-label="t('all')"
            @change="selectedStates = $event"
            @done="refreshList"
          />
          <ViewModeToggle v-if="cardView" v-model="viewMode" :storage-key="viewModeStorageKey" />
        </MCol>
      </MRow>
    </template>

    <template #form> <span /> </template>

    <template #endPointId="{ item }">
      <td class="text-ellipsis">
        <ResourceListTitle
          :name="item.endpointName"
          open-in-new-tab
          :link="
            modulesStore.getModuleRoute('computer', 'view', {
              params: { id: item.endpointId, configType: endpointConfigType },
            })
          "
          :internal-link="!disableRoute"
          v-bind="attrs"
        >
          <template #before-title>
            <EntityIconBadge
              :icon="osIconName(item.osName)"
              size="md"
              icon-size="sm"
              :status-color="activeColor(item.active)"
              :dot-size="8"
              class="mr-2"
            />
          </template>
        </ResourceListTitle>
      </td>
    </template>

    <template #hostName="{ item }">
      <td class="text-ellipsis">{{ item.hostName || '---' }}</td>
    </template>

    <template #ipAddress="{ item }">
      <td class="text-ellipsis">{{ item.ipAddress || '---' }}</td>
    </template>

    <template #lastStateChangeTime="{ item }">
      <td class="text-ellipsis">
        <span v-if="item.lastStateChangeTime">{{ datetime(item.lastStateChangeTime) }}</span>
        <span v-else>---</span>
      </td>
    </template>

    <template #result="{ item }">
      <td>
        <span v-if="!item.result">---</span>
        <!-- Results like SUCCESS_REBOOT_REQUIRED have no break points, so the
             text must truncate or it spills into the Actions column. -->
        <div v-else-if="item.result.length <= 25" class="text-ellipsis">{{ item.result }}</div>
        <div v-else class="flex items-center min-w-0">
          <span class="truncate min-w-0">{{ item.result.slice(0, 25) }}...</span>
          <a class="text-primary cursor-pointer ml-1 shrink-0" @click="openResultLog(item)">
            {{ t('read_more') }}
          </a>
        </div>
      </td>
    </template>

    <template #configName="{ item }">
      <td class="text-ellipsis">
        <ResourceListTitle
          v-if="item.configType === Constants.PATCH"
          :name="item.configName"
          open-in-new-tab
          :link="modulesStore.getModuleRoute('patch', 'view', { params: { id: item.configId } })"
          v-bind="attrs"
        />
        <a v-else :href="getCommandConfigViewLink(item)" target="_blank">
          {{ item.configName }}
        </a>
      </td>
    </template>

    <template #configTitle="{ item }">
      <td class="text-ellipsis">{{ item.configTitle || '---' }}</td>
    </template>

    <template #retryCount="{ item }">
      <td class="text-ellipsis">{{ item.retryCount }}</td>
    </template>

    <template #severity="{ item }">
      <td class="text-ellipsis">
        <PatchSeverityPicker
          :model-value="item.severity"
          :as-input="false"
          disabled
          placeholder="---"
        />
      </td>
    </template>

    <template #action="{ item }">
      <td class="text-ellipsis">
        <DeployActionPicker
          :model-value="item.action"
          :as-input="false"
          disabled
          placeholder="---"
        />
      </td>
    </template>

    <template #executionStatus="{ item }">
      <td class="text-ellipsis">
        <ExecutionStatusCell pill :status="item.executionStatus" />
      </td>
    </template>

    <template #origin="{ item }">
      <td class="text-ellipsis">
        {{ item.origin ? (originOptionsRef.find((o) => o.key === item.origin) || {}).text : '---' }}
      </td>
    </template>

    <template #createdAt="{ item }">
      <td class="text-ellipsis">{{ datetime(item.createdAt) }}</td>
    </template>

    <template #updatedAt="{ item }">
      <td class="text-ellipsis">{{ datetime(item.updatedAt) }}</td>
    </template>

    <template #actions="{ item }">
      <td
        :class="{
          'sticky-action': actionSticked.indexOf(item.id) >= 0,
          'hover-action-container': hoverableActions,
        }"
      >
        <slot
          name="action"
          :item="item"
          :stick-action="() => stickActionFor(item)"
          :unstick-action="() => unStickActionFor(item)"
        >
          <ResourceListTitle
            v-if="item.refId"
            :name="`${t('view_configuration')}`"
            open-in-new-tab
            :link="
              assetConfigurationViewLink
                ? assetConfigurationViewLink
                : modulesStore.getModuleRoute('remote-deployment', 'view', {
                    params: { id: item.refId, configType: configType },
                  })
            "
          />
        </slot>
      </td>
    </template>

    <template v-if="switchingView" #list-items>
      <FlotoCardSkeleton v-if="viewMode === 'card'" />
      <FlotoTableSkeleton v-else />
    </template>
    <template v-else-if="isCardView" #list-items="{ items }">
      <EntityCardGrid :items="items" #default="{ item }">
        <EntityCardItem
          class="command-card"
          :item="item"
          :columns="cardColumns"
          :display-id="isEndpointCard ? item.endpointName : configIdOf(item)"
          :title="cardTitle(item)"
          :link="cardLink(item)"
        >
          <template v-if="isEndpointCard" #icon>
            <EntityIconBadge
              :icon="osIconName(item.osName)"
              icon-size="md"
              :status-color="activeColor(item.active)"
            />
          </template>
          <template v-else #icon>
            <EntityIconBadge>
              <MIcon name="package" size="md" />
            </EntityIconBadge>
          </template>
          <!-- Deployment rows carry the deployed config too (patch/package id
               + name); the endpoint owns the header, so the config gets its
               own highlighted row underneath. -->
          <template v-if="type === 'remotedeployment' && item.configTitle" #before-fields>
            <!-- Patch/package rows lead with their id pill; registry templates
                 have no id, so the row carries a label instead, as the
                 reference does. -->
            <div
              class="flex min-w-0 rounded border border-line-subtle bg-subtle px-2.5 py-2"
              :class="configIdOf(item) ? 'items-center gap-2' : 'flex-col items-start gap-0.5'"
            >
              <span
                v-if="configIdOf(item)"
                class="resource-name-pill shrink-0 !mr-0 text-caption font-semibold"
              >
                {{ configIdOf(item) }}
              </span>
              <span v-else class="text-caption text-muted">{{ configTitleColumnName }}</span>
              <span
                class="min-w-0 max-w-full truncate text-sm text-detail"
                :title="item.configTitle"
              >
                {{ item.configTitle }}
              </span>
            </div>
          </template>
          <template #status>
            <!-- Capped so a long status ("Awaiting Endpoint Delivery") truncates
                 behind its tooltip instead of squeezing the endpoint id/name. -->
            <div class="flex min-w-0 max-w-28 justify-end">
              <ExecutionStatusCell pill :status="item.executionStatus" />
            </div>
          </template>
          <template #field-lastStateChangeTime="{ value }">
            <span v-if="value">{{ datetime(value) }}</span>
            <span v-else>---</span>
          </template>
          <template #field-action="{ value }">
            <DeployActionPicker :model-value="value" :as-input="false" disabled placeholder="---" />
          </template>
          <template #field-severity="{ value }">
            <PatchSeverityPicker
              show-dot
              :model-value="value"
              :as-input="false"
              disabled
              placeholder="---"
            />
          </template>
          <template #field-origin="{ value }">
            <span :title="value ? optionText(originOptionsRef, value) : undefined">
              {{ value ? optionText(originOptionsRef, value) : '---' }}
            </span>
          </template>
          <!-- Same gate and same #action slot as the table's actions column,
               so a parent that builds its own link (e.g. the computer tab
               mapping its tab key to the remote-deployment config type)
               drives both views, and registry rows hide it in both. -->
          <template v-if="hasActions && item.refId" #footer>
            <div class="command-card-config-link">
              <slot
                name="action"
                :item="item"
                :stick-action="() => stickActionFor(item)"
                :unstick-action="() => unStickActionFor(item)"
              >
                <ResourceListTitle
                  :name="`${t('view_configuration')}`"
                  open-in-new-tab
                  :link="configurationLink(item)"
                />
              </slot>
            </div>
          </template>
        </EntityCardItem>
      </EntityCardGrid>
    </template>

    <!-- Same illustrated empty state as every other detail tab, rather than
         the crud container's generic inline "No Data Found". -->
    <template #no-data>
      <slot name="no-data">
        <DetailEmptyState :icon="emptyIcon" :title="emptyTitleText" :subtitle="emptySubtitle" />
      </slot>
    </template>

    <template v-slot="slotData">
      <slot v-bind="slotData"></slot>
    </template>
  </FlotoCrudContainer>

  <ResultLogModal
    :open="resultLogOpen"
    :title="t('result')"
    :resource-name="resultLogResourceName"
    :text="resultLogText"
    @close="closeResultLog"
  />
</template>

<script setup>
import { ref, computed, useAttrs } from 'vue'
import { useDeferredViewMode } from '@/composables/useDeferredViewMode'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@constants'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import PatchSeverityPicker from '@components/data-picker/patch-severity-picker.vue'
import DeployActionPicker from '@components/data-picker/deploy-action-picker.vue'
import EntityCardGrid from '@components/entity-card-grid.vue'
import EntityCardItem from '@components/entity-card-item.vue'
import EntityIconBadge from '@components/entity-icon-badge.vue'
import ViewModeToggle from '@/components/view-mode-toggle.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import AutomationFilterPicker from '@components/automation-filter-picker.vue'
import { searchInstallationCommnadApi } from '@modules/patch/patch-api'
import { osIconName } from '@components/os-icon'
import { originOptions } from '@modules/remote-deployment/helpers/options-map'
import { executionStatusOptions } from '@/data/execution-status'
import { buildRelationalQualificationStructure } from '@data/qualification'
import datetime from '@/filters/datetime'
import ResultLogModal from '@components/result-log-modal.vue'
import ExecutionStatusCell from '@components/item-selection-list/execution-status-cell.vue'

defineOptions({ name: 'InstallationCommandList' })

const props = defineProps({
  type: { type: String, required: true },
  configType: { type: String, default: undefined },
  resourceId: { type: Number, required: true },
  // Called as (limit, offset, criterias) — criterias already has selectedStates
  // merged into its quals, see fetchOsApplicationFn below.
  fetchFn: { type: Function, default: undefined },
  hasActions: { type: Boolean, default: true },
  immediate: { type: Boolean, default: true },
  searchable: { type: Boolean, default: false },
  scrollable: { type: Boolean, default: false },
  selectable: { type: Boolean, default: false },
  hiddenColumns: { type: Array, default: () => [] },
  hoverableActions: { type: Boolean, default: false },
  excludeItemsById: { type: Array, default: () => [] },
  assetConfigurationViewLink: { type: Object, default: undefined },
  disableRoute: { type: Boolean, default: false },
  // Opt in to the card/list switch; `viewModeStorageKey` remembers the choice per list.
  cardView: { type: Boolean, default: false },
  viewModeStorageKey: { type: String, default: '' },
  statusFilterable: { type: Boolean, default: false },
  emptyIcon: { type: String, default: 'info-circle' },
  emptyTitle: { type: String, default: undefined },
  emptySubtitle: { type: String, default: undefined },
})

const emit = defineEmits(['selection-change'])
const attrs = useAttrs()
const modulesStore = useModulesStore()
const { t, tc } = useI18n()

const listRef = ref(null)
const searchBarRef = ref(null)

const actionSticked = ref([])
const searchCriterias = ref({ quals: [] })
const selectedStates = ref([])
const viewMode = ref('card')

const originOptionsRef = ref(originOptions())
const executionStatusOptionsRef = ref(executionStatusOptions())

const { renderedMode, switchingView } = useDeferredViewMode(viewMode)
const isCardView = computed(() => props.cardView && renderedMode.value === 'card')

// Card headers lead with the endpoint for both patch installs and remote
// deployments; only computer-context lists lead with the config itself.
const isEndpointCard = computed(() => ['patch', 'remotedeployment'].indexOf(props.type) >= 0)

const emptyTitleText = computed(() => props.emptyTitle || t('no_data_message'))

// Compact field set for the card view — a subset of tableColumns; status
// (state) and the endpoint/name pill move into the card header instead.
const optionText = (options, value) => (options.find((o) => o.key === value) || {}).text || '---'

// Registry rows carry no install/uninstall action, so the card skips the
// Configuration Type slot rather than showing a dash for every row.
const hasConfigurationType = computed(
  () =>
    (isEndpointCard.value || props.type === 'computer') &&
    props.configType !== Constants.REGISTRY_REMOTE_DEPLOYMENT
)

// Registry rows come back with a literal '---' identifier rather than none.
function configIdOf(item) {
  return item.configName && item.configName !== '---' ? item.configName : ''
}

const configTitleColumnName = computed(() =>
  props.configType === Constants.REGISTRY_REMOTE_DEPLOYMENT ? tc('registry_template') : tc('name')
)

const cardColumns = computed(() => {
  return [
    ...(isEndpointCard.value ? [{ name: `${tc('ip_address')}`, key: 'ipAddress' }] : []),
    ...(props.type === 'computer' && props.configType === Constants.PATCH
      ? [{ name: `${tc('severity')}`, key: 'severity' }]
      : []),
    ...(hasConfigurationType.value ? [{ name: `${t('configuration_type')}`, key: 'action' }] : []),
    { name: `${tc('deployment_date')}`, key: 'lastStateChangeTime' },
    { name: `${t('retry_status')}`, key: 'retryCount' },
    ...(props.hiddenColumns.indexOf('origin') < 0
      ? [{ name: `${tc('task_type')}`, key: 'origin' }]
      : []),
    ...(props.hiddenColumns.indexOf('result') < 0
      ? [{ name: `${t('result')}`, key: 'result' }]
      : []),
  ]
})

function cardTitle(item) {
  return isEndpointCard.value ? item.hostName || '---' : item.configTitle || '---'
}

// Same reachability colours the list view's endpoint dot uses.
function activeColor(active) {
  return active ? 'var(--secondary-green)' : 'var(--secondary-yellow)'
}

// Which computer list an endpoint belongs to — package/registry deployments
// keep their own, everything else is a patch computer.
const endpointConfigType = computed(() =>
  [Constants.PACKAGES_REMOTE_DEPLOYMENT, Constants.REGISRTY_REMOTE_DEPLOYMENT].indexOf(
    props.configType
  ) >= 0
    ? Constants.PACKAGES_COMPUTERS
    : Constants.PATCH_COMPUTERS
)

// Endpoint cards link their title where the list's host cell links; computer
// cards link their id pill where the list's config id cell links.
function cardLink(item) {
  if (props.disableRoute) return undefined
  if (!isEndpointCard.value) return item.configId ? configViewLink(item) : undefined
  if (!item.endpointId) return undefined
  return modulesStore.getModuleRoute('computer', 'view', {
    params: { id: item.endpointId, configType: endpointConfigType.value },
  })
}

function configViewLink(item) {
  return item.configType === Constants.PATCH
    ? modulesStore.getModuleRoute('patch', 'view', { params: { id: item.configId } })
    : getCommandConfigViewLink(item)
}

function configurationLink(item) {
  return (
    props.assetConfigurationViewLink ||
    modulesStore.getModuleRoute('remote-deployment', 'view', {
      params: { id: item.refId, configType: props.configType },
    })
  )
}

const resultLogOpen = ref(false)
const resultLogText = ref('')
const resultLogResourceName = ref('')

function openResultLog(item) {
  resultLogText.value = item?.result || ''
  resultLogResourceName.value = item?.hostName || item?.configTitle || ''
  resultLogOpen.value = true
}

function closeResultLog() {
  resultLogOpen.value = false
  resultLogResourceName.value = ''
}

const tableColumns = computed(() => {
  return [
    ...(props.type === 'patch'
      ? [
          { name: `${t('endpoint_id')}`, key: 'endPointId' },
          { name: `${tc('host_name')}`, key: 'hostName' },
          { name: `${tc('ip_address')}`, key: 'ipAddress' },
        ]
      : []),
    ...(props.type === 'computer'
      ? [
          ...(props.configType !== Constants.REGISTRY
            ? [
                {
                  name: `${t('config_type_id', { configType: tc(props.configType) })}`,
                  key: 'configName',
                },
              ]
            : []),
          { name: `${tc('name')}`, key: 'configTitle' },
          ...(props.configType === Constants.PATCH
            ? [{ name: `${tc('severity')}`, key: 'severity' }]
            : []),
        ]
      : []),
    ...(props.type === 'remotedeployment'
      ? [
          { name: `${t('endpoint_id')}`, key: 'endPointId' },
          { name: `${tc('host_name')}`, key: 'hostName' },
          ...(props.configType === Constants.PATCH_REMOTE_DEPLOYMENT
            ? [{ name: `${t('patch_id')}`, key: 'configName' }]
            : []),
          ...(props.configType === Constants.PACKAGES_REMOTE_DEPLOYMENT
            ? [{ name: `${t('package_id')}`, key: 'configName' }]
            : []),
          {
            name: `${props.configType === Constants.REGISTRY_REMOTE_DEPLOYMENT ? tc('registry_template') : tc('name')}`,
            key: 'configTitle',
          },
          ...(props.configType !== Constants.PACKAGES_REMOTE_DEPLOYMENT &&
          props.configType !== Constants.REGISTRY_REMOTE_DEPLOYMENT &&
          props.configType !== Constants.ASSET_CONFIGURATION
            ? [{ name: `${tc('severity')}`, key: 'severity' }]
            : []),
        ]
      : []),
    ...(['patch', 'computer'].indexOf(props.type) >= 0
      ? [{ name: `${t('configuration_type')}`, key: 'action' }]
      : []),
    { name: `${tc('deployment_date')}`, key: 'lastStateChangeTime' },
    { name: `${t('execution_status')}`, key: 'executionStatus' },
    { name: `${t('retry_status')}`, key: 'retryCount' },
    ...(props.hiddenColumns.indexOf('origin') < 0
      ? [{ name: `${tc('task_type')}`, key: 'origin' }]
      : []),
    ...(props.type === 'computer' && props.configType === Constants.PACKAGES
      ? [
          { name: `${tc('created_time')}`, key: 'createdAt' },
          { name: `${tc('updated_time')}`, key: 'updatedAt' },
        ]
      : []),
    ...(props.hiddenColumns.indexOf('result') < 0
      ? [{ name: `${t('result')}`, key: 'result' }]
      : []),
    ...(props.hasActions ? [{ name: `${tc('action', 2)}`, key: 'actions', width: '175px' }] : []),
  ]
})

// Use a static admin path and href in FloatLink because the admin route needs to be accessed from Vue 2.
function getCommandConfigViewLink(item) {
  const configType = item.configType === Constants.PACKAGES ? 'packages' : 'registry-template'
  return `admin/${configType}/${item.configId}?disabled=true`
}

function applyCriteria(searchCriteria, refreshList) {
  searchCriterias.value = searchCriteria
  refreshList()
}

// selectedStates is kept separate from searchCriterias (not folded into its
// quals) because applyCriteria fully replaces searchCriterias.value on every
// search-bar change — merging them there would wipe the status filter the
// next time the user touches the search bar. Both are merged here instead,
// at fetch time.
function fetchOsApplicationFn(limit, offset) {
  const quals = [...(searchCriterias.value.quals || [])]
  if (selectedStates.value.length) {
    quals.push(
      buildRelationalQualificationStructure(
        'executionStatus',
        'in',
        selectedStates.value,
        'enum',
        'db'
      )
    )
  }
  const criterias = { ...searchCriterias.value, quals }
  if (props.fetchFn) {
    return props.fetchFn(limit, offset, criterias)
  }
  return searchInstallationCommnadApi(props.resourceId, props.type, criterias, limit, offset, {
    ...(props.configType ? { configType: props.configType } : {}),
  })
}

function refresh() {
  listRef.value && listRef.value.refresh && listRef.value.refresh()
}

function stickActionFor(item) {
  actionSticked.value = Array.from(new Set([...(actionSticked.value || []), item.id]))
}

function unStickActionFor(item) {
  actionSticked.value = (actionSticked.value || []).filter((id) => id !== item.id)
}

defineExpose({ refresh })
</script>

<style lang="less" scoped>
// ResourceListTitle lays out pill + title + action columns; the footer only
// uses the pill, so collapse the empty columns and let it fill the card as
// the reference's tinted "View Configuration" button.
.command-card-config-link {
  :deep(> * > *:not(:first-child)) {
    display: none;
  }

  :deep(> * > div:first-child) {
    flex: 1;
    min-width: 0;
  }

  :deep(.resource-name-pill) {
    width: 100%;
    margin-right: 0;
    padding: 6px 12px;
    justify-content: center;
    font-size: var(--text-sm);
    color: var(--primary);
    background-color: color-mix(in srgb, var(--primary) 10%, transparent);
    transition: background-color 0.15s;

    &:hover {
      background-color: color-mix(in srgb, var(--primary) 18%, transparent);
    }
  }
}
</style>
