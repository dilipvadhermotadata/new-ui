<template>
  <tr
    :key="item.id"
    :data-index="index"
    :class="{
      'active-cursor': index === currentCursorPosition,
      'active-item': selectedItemIds.indexOf(item.id) >= 0 || (activeItem || {}).id === item.id,
    }"
    @click="onRowClick(item)"
  >
    <td class="checkbox" style="z-index: 0">
      <MCheckbox
        :checked="selectedItemIds.indexOf(item.id) >= 0"
        @click.stop="(e) => e"
        @change="() => toggleSelectItem(item)"
      />
    </td>
    <td
      v-for="(column, columnIndex) in columns"
      :key="column.key"
      class="text-ellipsis"
      :class="column.class"
      :align="column.align"
      :style="columnWidths[columnIndex] ? { width: `${columnWidths[columnIndex]}px` } : {}"
    >
      <ResourceListTitle
        v-if="column.key === 'name'"
        :name="item.name"
        external-link
        internal-link
        :link="
          modulesStore.getModuleRoute('computer', 'view', {
            params: { id: item.id, configType: moduleName },
          })
        "
      >
        <template #before-title>
          <FlotoDot
            :bg="item.active ? '#6bda7b' : '#ffe000'"
            class="cursor-pointer mr-2"
            :size="12"
          />
        </template>
      </ResourceListTitle>

      <template v-else-if="column.key === 'hostName'">
        {{ item.hostName || '---' }}
      </template>
      <template v-else-if="column.key === 'credentialProfileName'">
        {{ item.credentialProfileName || '---' }}
      </template>
      <template v-else-if="column.key === 'ipAddress'">
        {{ item.ipAddress || '---' }}
      </template>
      <template v-else-if="column.key === 'osName'">
        {{ item.osName || '---' }}
      </template>
      <template v-else-if="column.key === 'agentVersion'">
        {{ item.agentVersion || '---' }}
      </template>
      <template v-else-if="column.key === 'servicePack'">
        {{ item.servicePack || '---' }}
      </template>
      <template v-else-if="column.key === 'architecture'">
        {{
          ((architectureOptions || []).find((s) => s.key === item.architecture) || {}).text || '---'
        }}
      </template>
      <template v-else-if="column.key === 'healthType'">
        <SystemHealthPicker
          v-if="item.healthType"
          :model-value="item.healthType"
          disabled
          :as-input="false"
        />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'remoteOfficeId'">
        <MTag
          v-if="getRemoteOfficeName(item.remoteOfficeId)"
          variant="neutral-lighter"
          :closable="false"
        >
          {{ getRemoteOfficeName(item.remoteOfficeId) }}
        </MTag>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'pollerId'">
        {{ getPollerName(item.pollerId) }}
      </template>
      <template v-else-if="column.key === 'osVersion'">
        {{ item.osVersion || '---' }}
      </template>
      <template v-else-if="column.key === 'domainName'">
        {{ item.domainName || '---' }}
      </template>
      <template v-else-if="column.key === 'lastMonitorCallTime'">
        {{ datetime(item.lastMonitorCallTime) }}
      </template>
      <template v-else-if="column.key === 'loggedOnUser'">
        <FlotoUserDrawer v-if="item.loggedOnUser" :user-id="item.loggedOnUser" />
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'installedPatch'">
        {{ item.installedPatch || '---' }}
      </template>
      <template v-else-if="column.key === 'missingPatch'">
        {{ item.missingPatch || '---' }}
      </template>
      <template v-else-if="column.key === 'lastRefreshCallTime'">
        {{ datetime(item.lastPatchScanTime) }}
      </template>
      <template v-else-if="column.key === 'language'">
        {{ item.language || '---' }}
      </template>
      <template v-else-if="column.key === 'tags'">
        <span v-if="(item.tags || []).length" :title="(item.tags || []).join(', ')">
          {{ (item.tags || []).join(', ') }}
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'rebootRequired'">
        {{ item.rebootRequired ? tc('yes') : tc('no') }}
      </template>
      <template v-else-if="column.key === 'lastLoggedInUser'">
        <span v-if="item.lastLoggedInUser">{{ item.lastLoggedInUser }}</span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'assetId'">
        <span v-if="item.assetId || item.assetName">
          <a
            v-if="item.assetId"
            target="_blank"
            :href="
              router.resolve(
                modulesStore.getModuleRoute('asset', 'view', {
                  params: { id: item.assetId, assetType: Constants.ASSET_HARDWARE },
                })
              ).href
            "
            @click.stop
          >
            {{ item.assetName || item.assetId || '---' }}
          </a>
          <span v-else>{{ item.assetName || '---' }}</span>
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'ciId'">
        <span v-if="item.ciId || item.ciName">
          <a
            v-if="item.ciId"
            target="_blank"
            :href="
              router.resolve(
                modulesStore.getModuleRoute('cmdb', 'view', {
                  params: { id: item.ciId, ciType: Constants.CMDB },
                })
              ).href
            "
            @click.stop
          >
            {{ item.ciName || item.ciId || '---' }}
          </a>
          <span v-else>{{ item.ciName || '---' }}</span>
        </span>
        <span v-else>---</span>
      </template>
      <template v-else-if="column.key === 'totalVulnerabilities'">
        <span>{{ item.totalVulnerabilities || 0 }}</span>
      </template>
      <template v-else-if="column.key === 'swVulnerabilities'">
        <span>{{ item.swVulnerabilities || 0 }}</span>
      </template>
      <template v-else-if="column.key === 'osVulnerabilities'">
        <span>{{ item.osVulnerabilities || 0 }}</span>
      </template>
      <template v-else-if="column.key === 'lastVulnScanTime'">
        {{ datetime(item.lastVulnScanTime) }}
      </template>
      <template v-else-if="column.key === 'lastRebootTime'">
        {{ datetime(item.lastRebootTime) }}
      </template>
      <template v-else-if="column.key === 'lastLoginDate'">
        <span v-if="item.lastLoginDate">{{ datetime(item.lastLoginDate) }}</span>
        <span v-else>---</span>
      </template>
      <template v-else> Column Slot Missing! </template>
    </td>
  </tr>
</template>

<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModulesStore } from '@/state/modulesStore'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import SystemHealthPicker from '@components/data-picker/system-health-picker.vue'
import * as OPTIONS from '../helpers/options-map.js'
import datetime from '@/filters/datetime'
import Constants from '@constants'

defineOptions({ name: 'TableListRow' })

const props = defineProps({
  index: { type: Number, required: true },
  columnWidths: { type: Array, required: true },
  moduleName: { type: String, required: true },
  item: { type: Object, required: true },
  currentCursorPosition: { type: Number, required: true },
  selectedItemIds: { type: Array, required: true },
  activeItem: { type: Object, default: undefined },
  onRowClick: { type: Function, required: true },
  toggleSelectItem: { type: Function, required: true },
  update: { type: Function, required: true },
  view: { type: String, default: 'list' },
  columns: { type: Array, required: true },
  remoteOfficeList: { type: Array, default: () => [] },
  pollerList: { type: Array, default: () => [] },
})

const { t, tc } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()

const systemHealthSettingOptions = ref(OPTIONS.systemHealthSettingOptions())
const architectureOptions = ref(OPTIONS.architectureOptions())

// Returns undefined (not '---') on miss so the caller can skip rendering an empty MTag.
function getRemoteOfficeName(id) {
  const data = (props.remoteOfficeList || []).find((i) => i.id === id)
  return (data || {}).name
}

function getPollerName(id) {
  const data = (props.pollerList || []).find((i) => i.id === id)
  return (data || {}).name ? (data || {}).name : '---'
}
</script>
