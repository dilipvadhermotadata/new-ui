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
    <td v-if="selectable" class="checkbox" style="z-index: 0">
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
      <ResourceListTitle
        v-if="column.key === 'name'"
        :name="item.name"
        external-link
        internal-link
        :link="
          item.archived === false
            ? modules.getModuleRoute('remote-deployment', 'view', {
                params: { id: item.id, configType: moduleName },
              })
            : undefined
        "
      />

      <template v-else-if="column.key === 'displayName'">{{ item.displayName || '---' }}</template>

      <template v-else-if="column.key === 'remoteDeployStage'">
        <DeploymentStagePicker
          :model-value="item.remoteDeployStage"
          disabled
          placeholder="---"
          @update:model-value="(v) => update({ id: item.id, remoteDeployStage: v || null })"
        />
      </template>

      <template v-else-if="column.key === 'action'">
        <ConfigurationTypePicker
          :model-value="item.action"
          disabled
          placeholder="---"
          @update:model-value="(v) => update({ id: item.id, action: v || null })"
        />
      </template>

      <template v-else-if="column.key === 'deploymentPolicyId'">
        <DeploymentPolicyPicker
          disabled
          :model-value="item.deploymentPolicyId"
          placeholder="---"
          @update:model-value="(v) => update({ id: item.id, deploymentPolicyId: v || null })"
        />
      </template>

      <template v-else-if="column.key === 'createdById'">
        <FlotoUserDrawer :user-id="item.createdById" />
      </template>

      <template v-else-if="column.key === 'updatedById'">
        <FlotoUserDrawer :user="item.lastUpdatedByData" />
      </template>

      <template v-else-if="column.key === 'totalInstallations'">{{
        item.totalInstallations || '---'
      }}</template>
      <template v-else-if="column.key === 'installAfterTime'">{{
        item.installAfterTime === 0 ? '---' : datetime(item.installAfterTime)
      }}</template>
      <template v-else-if="column.key === 'expireTime'">{{
        item.expireTime === 0 ? '---' : datetime(item.expireTime)
      }}</template>

      <template v-else-if="column.key === 'origin'">
        {{ item.origin ? (originOptions().find((o) => o.key === item.origin) || {}).text : '---' }}
      </template>

      <template v-else-if="column.key === 'createdTime'">
        <div class="text-ellipsis">{{ datetime(item.createdAt) }}</div>
      </template>

      <template v-else-if="column.key === 'updatedTime'">{{ datetime(item.updatedAt) }}</template>

      <template v-else> Column Slot Missing! </template>
    </td>
  </tr>
</template>

<script setup>
import modules from '@/modules'
import ResourceListTitle from '@/components/resource/resource-list-title.vue'
import DeploymentStagePicker from '@/components/data-picker/deployment-stage-picker.vue'
import ConfigurationTypePicker from '@/components/data-picker/configuration-type-picker.vue'
import DeploymentPolicyPicker from '@/components/data-picker/deployment-policy-picker.vue'
import { originOptions } from '@/modules/remote-deployment/helpers/options-map'
import datetime from '@/filters/datetime'

defineOptions({ name: 'RemoteDeploymentTableListRow', inheritAttrs: false })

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
  selectable: { type: Boolean, default: true },
})
</script>
