<template>
  <MRow>
    <MCol :size="8">
      <MRow>
        <MCol :size="6">
          <FlotoFormItem id="co-related-module-picker" :label="`${t('co_related_module')}`">
            <FlotoDropdownPicker
              v-model="report.coRelatedModuleName"
              :options="[
                ...([constants.ASSET_HARDWARE, constants.ASSET_SOFTWARE, constants.ASSET].indexOf(
                  report.moduleName
                ) >= 0
                  ? [{ text: tc(constants.ASSET), key: constants.ASSET }]
                  : []),
                ...(report.moduleName === constants.CMDB
                  ? [{ text: tc(constants.CMDB), key: constants.CMDB }]
                  : []),
                ...(report.moduleName === constants.PATCH
                  ? report.patchType === constants.PATCH_REMOTE_DEPLOYMENT
                    ? [
                        {
                          text: tc(constants.PATCH_REMOTE_DEPLOYMENT),
                          key: constants.PATCH_REMOTE_DEPLOYMENT,
                        },
                      ]
                    : [{ text: tc(constants.PATCH), key: constants.PATCH }]
                  : []),
                ...(report.moduleName === constants.VULN
                  ? [{ text: tc(constants.VULN), key: constants.VULN }]
                  : []),
              ]"
              allow-clear
              :disabled="Boolean(report.id) || disabled"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol
          v-if="[constants.ASSET, constants.CMDB].indexOf(report.coRelatedModuleName) >= 0"
          :size="6"
        >
          <FlotoFormItem
            id="co-related-asset-type-picker"
            v-model="report.coRelatedAssetTypeId"
            :label="`${t('co_related_asset_type')}`"
            rules="required|nonzero"
          >
            <FlotoAssetTypePicker
              v-model="report.coRelatedAssetTypeId"
              :available-asset-type="availableAssetType"
              :disabled="Boolean(report.id)"
              allow-clear
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol
          v-if="
            [constants.PATCH, constants.PATCH_REMOTE_DEPLOYMENT].indexOf(
              report.coRelatedModuleName
            ) >= 0
          "
          :size="6"
        >
          <FlotoFormItem
            id="co-related-view-type-picker"
            v-model="report.coRelatedPatchType"
            :label="`${t('co_related_view_type')}`"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="report.coRelatedPatchType"
              :options="filteredPatchViewTypeOptions"
              :disabled="Boolean(report.id)"
              as-input
            />
          </FlotoFormItem>
        </MCol>
        <MCol v-if="report.coRelatedModuleName === constants.VULN" :size="6">
          <FlotoFormItem
            id="co-related-view-type-picker"
            v-model="report.coRelatedVulnType"
            :label="`${t('co_related_view_type')}`"
            rules="required"
          >
            <FlotoDropdownPicker
              v-model="report.coRelatedVulnType"
              :options="
                report.vulnType === 'vuln_patch_cve_view'
                  ? vulnViewTypeOptionsValue.filter((i) => i.key === 'cve_view')
                  : vulnViewTypeOptionsValue.filter(
                      (i) => i.key !== report.vulnType && i.key !== 'vuln_patch_cve_view'
                    )
              "
              :disabled="Boolean(report.id)"
              as-input
            />
          </FlotoFormItem>
        </MCol>
      </MRow>
    </MCol>
    <MCol
      v-if="
        (report.coRelatedAssetTypeId || report.coRelatedPatchType || report.coRelatedVulnType) &&
        (!disabled || coRelatedQualifications.groups.length)
      "
      :size="12"
    >
      <FlotoFormItem
        id="co-related-condition"
        v-model="coRelatedQualifications"
        :label="`${tc('co_related_condition', 2)}`"
      >
        <QualificationList
          key="corelation-qualification-list"
          v-model="coRelatedQualifications"
          :condition-size="4"
          :operator-size="3"
          :value-size="5"
          :disabled="disabled"
          :module-name="
            [
              constants.ASSET_HARDWARE,
              constants.ASSET_SOFTWARE,
              constants.ASSET_NON_IT,
              constants.ASSET_CONSUMABLE,
              constants.CMDB,
            ].indexOf(report.moduleName) >= 0
              ? constants.ASSET
              : report.moduleName
          "
          :qualification-options="availableOptions"
          asset-qualification-picker-with-filter
          allow-filter-with-automation-statuses
        />
      </FlotoFormItem>
    </MCol>
  </MRow>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import QualificationList from '@components/qualification/qualification-list.vue'
import { getAssetTypeSystemName } from '@modules/asset/helpers/asset-type'
import { getAvailableQualificationsApi } from '../../reports-api'
import { patchViewTypeOptions } from '../../helpers/patch-view-type'
import { vulnViewTypeOptions } from '../../helpers/vuln-view-type'
import constants from '@constants'

defineOptions({ name: 'CoRelationFilters' })

const { t, tc } = useI18n()

const props = defineProps({
  modelValue: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  assetTypeSystemName: { type: String, default: undefined },
  qualificationOptions: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['update:model-value'])

const availableQualifications = ref([])

const patchViewTypeOptionsValue = computed(() => patchViewTypeOptions() || [])

const filteredPatchViewTypeOptions = computed(() => {
  const filtered = patchViewTypeOptionsValue.value.filter((i) => i.key !== report.value.patchType)

  // Add "installation" option when patchType is patch_remote_deployment
  if (report.value.patchType === constants.PATCH_REMOTE_DEPLOYMENT) {
    return [...filtered, { text: tc('installation'), key: constants.COMMAND_VIEW }]
  }

  return filtered
})
const vulnViewTypeOptionsValue = computed(() => vulnViewTypeOptions())

const report = computed({
  get() {
    return props.modelValue
  },
  set(v) {
    return emit('update:model-value', v)
  },
})

const coRelatedQualifications = computed({
  get() {
    return (props.modelValue || {}).coRelatedQualifications
  },
  set(coRelatedQualifications) {
    return emit('update:model-value', {
      ...(props.modelValue || {}),
      coRelatedQualifications,
    })
  },
})

const availableAssetType = computed(() => {
  if (report.value.coRelatedModuleName === constants.CMDB) {
    return getAssetTypeSystemName.software
  }
  if (props.assetTypeSystemName === getAssetTypeSystemName.software) {
    return getAssetTypeSystemName.computer
  }
  if (props.assetTypeSystemName === getAssetTypeSystemName.computer) {
    return getAssetTypeSystemName.software
  }
  return undefined
})

const availableOptions = computed(() => {
  if ((props.qualificationOptions || []).length) {
    return props.qualificationOptions
  }
  return availableQualifications.value
})

// Watchers
watch(
  () => report.value.coRelatedAssetTypeId,
  (newValue) => {
    getSupportData(newValue)
  },
  { immediate: true }
)

watch(
  () => report.value.coRelatedPatchType,
  (newValue) => {
    getSupportData(newValue)
  },
  { immediate: true }
)

watch(
  () => report.value.coRelatedVulnType,
  (newValue) => {
    getSupportData(newValue)
  },
  { immediate: true }
)

// Methods
function getSupportData(newValue) {
  if (!newValue) {
    return
  }
  if ((props.qualificationOptions || []).length) {
    return
  }
  getAvailableQualificationsApi(report.value.moduleName, {
    assetType: report.value.coRelatedAssetTypeId,
    patchType: report.value.coRelatedPatchType,
    vulnType: report.value.coRelatedVulnType,
  }).then((qualifications) => {
    availableQualifications.value = (qualifications || {})[report.value.reportType] || []
  })
}
</script>
