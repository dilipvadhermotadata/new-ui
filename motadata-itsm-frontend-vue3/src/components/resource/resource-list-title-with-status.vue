<template>
  <div
    class="flex flex-col overflow-visible"
    :class="{
      'bordered-title': bordered,
      'bg-gradient': useBg,
    }"
  >
    <ResourceLinkWrapper :link="useLink && link" :open-in-new-tab="true" class="cursor-pointer">
      <div class="flex items-center">
        <span class="resource-name-pill">{{ resource.name }}</span>
        <small class="text-neutral text-ellipsis">{{ resource.subject }}</small>
      </div>
    </ResourceLinkWrapper>
    <ResourceListTitle
      class="!mt-2"
      :created-at="resource.createdAt"
      :requester-name="resource.requesterData.name"
      :requester-email="resource.requesterData.email"
      :owner-id="resource.requesterId || resource.technicianId"
      open-in-new-tab
      :link="useLink && link"
      :user-id="resource.technicianId"
    >
      <template v-slot:below-title>
        <div class="!mt-1 flex items-center">
          <FlotoDotSeparator class="!mx-2" />
          <small class="text-neutral-light mr-2">
            {{ t('status') }}
          </small>
          <ProjectStatusPicker
            v-if="moduleName === Constants.PROJECT"
            disabled
            :model-value="resource.projectStatus"
          />
          <FlotoStatusPicker
            v-else
            :module-name="statusModuleName"
            :model-value="statusValue"
            disabled
          />
          <FlotoDotSeparator class="!mx-2" />
          <template v-if="isAssetOrCiModule">
            <small class="text-neutral-light !mx-2">
              {{ t('impact') }}
            </small>
            <FlotoImpactPicker :model-value="resource.impactId" disabled placeholder="---" />
          </template>
          <template v-else>
            <small class="text-neutral-light !mx-2">
              {{ t('priority') }}
            </small>
            <FlotoPriorityPicker :model-value="resource.priorityId" disabled placeholder="---" />
          </template>
        </div>
      </template>
    </ResourceListTitle>
  </div>
</template>

<script setup>
import ProjectStatusPicker from '@/components/data-picker/project-status-picker.vue'
import ResourceListTitle from './resource-list-title.vue'
import ResourceLinkWrapper from './resource-link-wrapper.vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { computed, onMounted } from 'vue'
import { useStatusMethods } from '@/state/status/helpers'

const statusMethods = useStatusMethods()
const { t } = useI18n()

defineOptions({
  name: 'ResourceListTitleWithStatus',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  resource: { type: Object, required: true },
  useLink: { type: Boolean, default: false },
  link: { type: [String, Object], default: undefined },
  bordered: { type: Boolean, default: false },
  useBg: { type: Boolean, default: false },
})

// Hardware/Non-IT/Consumable Asset statuses live under the shared "asset" classification
// (FlotoManagedModels.ASSET), not their own sub-type — same as how asset permissions bucket
// Hardware+Software together. CI/CMDB has its own distinct status classification, and its
// status value comes from ciStatusId (ITAsset), not the base statusId used by plain assets.
const ASSET_SUBTYPE_MODULES = [
  Constants.ASSET_HARDWARE,
  Constants.ASSET_SOFTWARE,
  Constants.ASSET_NON_IT,
  Constants.ASSET_CONSUMABLE,
]

const isAssetOrCiModule = computed(
  () => ASSET_SUBTYPE_MODULES.indexOf(props.moduleName) >= 0 || props.moduleName === Constants.CMDB
)

const statusModuleName = computed(() =>
  ASSET_SUBTYPE_MODULES.indexOf(props.moduleName) >= 0 ? Constants.ASSET : props.moduleName
)

const statusValue = computed(() =>
  props.moduleName === Constants.CMDB ? props.resource.ciStatusId : props.resource.statusId
)

onMounted(() => {
  statusMethods.fetch(statusModuleName.value)
})
</script>

<style lang="less" scoped>
.bordered-title {
  padding: 12px;
  border-radius: 8px;
  border: 1px solid var(--border-color-light);
}
</style>
