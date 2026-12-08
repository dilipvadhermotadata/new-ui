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
        @change="toggleSelectItem(item)"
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
      <!-- Patch ID -->
      <ResourceListTitle
        v-if="column.key === 'name'"
        :name="item.name"
        external-link
        internal-link
        :link="modulesStore.getModuleRoute('patch', 'view', { params: { id: item.id } })"
      />

      <!-- Patch Title -->
      <template v-else-if="column.key === 'title'">
        {{ item.displayName }}
      </template>

      <!-- Category -->
      <template v-else-if="column.key === 'category'">
        <PatchCategoryPicker
          disabled
          :as-input="false"
          :model-value="item.category"
          placeholder="---"
        />
      </template>

      <!-- Severity -->
      <template v-else-if="column.key === 'severity'">
        <PatchSeverityPicker
          disabled
          :as-input="false"
          :model-value="item.severity"
          placeholder="---"
        />
      </template>

      <!-- Status -->
      <template v-else-if="column.key === 'status'">
        <PatchStatusPicker
          disabled
          :as-input="false"
          :model-value="item.status"
          placeholder="---"
        />
      </template>

      <!-- Source -->
      <template v-else-if="column.key === 'source'">
        <PatchSourcePicker
          disabled
          :as-input="false"
          :model-value="item.source"
          placeholder="---"
        />
      </template>

      <!-- Upload Status -->
      <template v-else-if="column.key === 'uploadStatus'">
        <PatchUploadStatusPicker
          disabled
          :as-input="false"
          :model-value="item.uploadStatus"
          placeholder="---"
        />
      </template>

      <!-- UUID -->
      <template v-else-if="column.key === 'uuid'">
        <span v-if="item.uuid" :title="item.uuid">
          {{ item.uuid }}
        </span>
        <span v-else>---</span>
      </template>

      <!-- Release Date -->
      <template v-else-if="column.key === 'releaseDate'">
        <span v-if="item.releaseDate">
          {{ datetime(item.releaseDate) }}
        </span>
        <span v-else>---</span>
      </template>

      <!-- KB ID -->
      <template v-else-if="column.key === 'kbId'">
        {{ item.kbId || '---' }}
      </template>

      <!-- Approval Status -->
      <template v-else-if="column.key === 'patchApprovalStatus'">
        <PatchApprovalStatusPicker
          disabled
          :as-input="false"
          :model-value="item.approvalStatus"
          placeholder="---"
        />
      </template>

      <!-- Missing Endpoints -->
      <template v-else-if="column.key === 'missingSystems'">
        {{ item.missingSystems || '---' }}
      </template>

      <!-- Installed Endpoints -->
      <template v-else-if="column.key === 'installedSystems'">
        {{ item.installedSystems || '---' }}
      </template>

      <!-- Superseded -->
      <template v-else-if="column.key === 'superseded'">
        {{ item.superseded ? tc('yes') : tc('no') }}
      </template>

      <!-- Superseding By -->
      <template v-else-if="column.key === 'supersedingBy'">
        {{ item.supersedingBy || '---' }}
      </template>

      <!-- Download Status -->
      <template v-else-if="column.key === 'downloadStatus'">
        <PatchDownloadStatusPicker
          disabled
          :as-input="false"
          :model-value="item.downloadStatus"
          placeholder="---"
        />
      </template>

      <!-- Download Size -->
      <template v-else-if="column.key === 'downloadSize'">
        {{ bytes(item.downloadSize, undefined, true) }}
      </template>

      <!-- Approved On -->
      <template v-else-if="column.key === 'approvedOn'">
        <span v-if="item.approvedOn">
          {{ datetime(item.approvedOn) }}
        </span>
        <span v-else>---</span>
      </template>

      <!-- Reboot Behaviour -->
      <template v-else-if="column.key === 'rebootBehaviour'">
        {{ tc(item.rebootBehaviour) || '---' }}
      </template>

      <!-- Patch Uninstallation Supported -->
      <template v-else-if="column.key === 'patchUnInstallationSupported'">
        {{ item.patchUnInstallationSupported ? tc('yes') : tc('no') }}
      </template>

      <!-- Description -->
      <template v-else-if="column.key === 'description'">
        {{ item.description || '---' }}
      </template>

      <!-- Test Status -->
      <template v-else-if="column.key === 'testStatus'">
        <PatchTestStatusPicker
          disabled
          :as-input="false"
          :model-value="item.testStatus"
          placeholder="---"
        />
      </template>

      <!-- Tags -->
      <template v-else-if="column.key === 'tags'">
        <span v-if="(item.tags || []).length" :title="item.tags.join(', ')">
          {{ item.tags.join(', ') }}
        </span>
        <span v-else>---</span>
      </template>

      <!-- Patch Type -->
      <template v-else-if="column.key === 'patchType'">
        <span v-if="item.patchType">
          {{ tc(item.patchType) }}
        </span>
        <span v-else>---</span>
      </template>

      <!-- Created By -->
      <template v-else-if="column.key === 'createdById'">
        <FlotoUserDrawer :user-id="item.createdBy" />
      </template>

      <!-- Updated Date -->
      <template v-else-if="column.key === 'updatedTime'">
        {{ datetime(item.updatedAt) }}
      </template>

      <!-- Updated By -->
      <template v-else-if="column.key === 'updatedById'">
        <FlotoUserDrawer :user="item.lastUpdatedByData" />
      </template>

      <!-- Generic field -->
      <template v-else> Column Slot Missing! </template>
    </td>
  </tr>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@filters/datetime'
import bytes from '@filters/bytes'
// Component imports
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import PatchCategoryPicker from '@components/data-picker/patch-category-picker.vue'
import PatchSeverityPicker from '@components/data-picker/patch-severity-picker.vue'
import PatchApprovalStatusPicker from '@components/data-picker/patch-approval-status-picker.vue'
import PatchDownloadStatusPicker from '@components/data-picker/patch-download-status-picker.vue'
import PatchTestStatusPicker from '@components/data-picker/patch-test-status-picker.vue'
import PatchStatusPicker from '@components/data-picker/patch-status-picker.vue'
import PatchSourcePicker from '@components/data-picker/patch-source-picker.vue'
import PatchUploadStatusPicker from '@components/data-picker/patch-upload-status-picker.vue'
import { useModulesStore } from '@state/modulesStore'

defineOptions({ name: 'PatchTableRow' })

// i18n
const { t, tc } = useI18n()

const modulesStore = useModulesStore()

// Props
const props = defineProps({
  item: { type: Object, required: true },
  index: { type: Number, required: true },
  columns: { type: Array, required: true },
  selectedItemIds: { type: Array, default: () => [] },
  activeItem: { type: Object, default: null },
  currentCursorPosition: { type: Number, default: -1 },
  columnWidths: { type: Array, default: () => [] },
  moduleName: { type: String, required: true },
  onRowClick: { type: Function, required: true },
  toggleSelectItem: { type: Function, required: true },
})
</script>

<style scoped>
/* .severity-critical {
  color: #dc2626;
  font-weight: 600;
  color: var(--red-600);
  font-weight: 600;
}

.severity-important {
  color: #ea580c;
  font-weight: 600;
  color: var(--orange-600);
  font-weight: 600;
}

.severity-moderate {
  color: #ca8a04;
  font-weight: 600;
  color: var(--yellow-600);
  font-weight: 600;
}

.severity-low {
  color: #4b5563;
  color: var(--gray-600);
  font-weight: 600;
    }

.approval-approved {
  color: #16a34a;
  color: var(--green-600);
  font-weight: 600;
}

.approval-pending {
  color: #ca8a04;
  color: var(--yellow-600);
  font-weight: 600;
}

.approval-declined {
  color: #dc2626;
  color: var(--red-600);
  font-weight: 600;
}

.download-completed {
  color: #16a34a;
  color: var(--green-600);
  font-weight: 600;
}

.download-failed {
  color: #dc2626;
  color: var(--red-600);
  font-weight: 600;
}

.download-downloading {
  color: #2563eb;
  color: var(--blue-600);
  font-weight: 600;
} */
</style>
