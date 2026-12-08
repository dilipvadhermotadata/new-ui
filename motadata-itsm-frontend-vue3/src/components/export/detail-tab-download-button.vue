<template>
  <span data-testid="detail-tab-download" class="inline-flex">
    <ExportButton
      :button-text="t('download')"
      :header="t('download')"
      :options="formatOptions"
      :default-data="{ exportFormat: 'csv' }"
      :download-fn="handleDownload"
    >
      <template #trigger>
        <MTooltip>
          <template #trigger>
            <MButton
              shape="circle"
              variant="neutral-lighter"
              :shadow="false"
              :aria-label="tc('download')"
            >
              <MIcon name="download" size="md" />
            </MButton>
          </template>
          {{ tc('download') }}
        </MTooltip>
      </template>
    </ExportButton>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import ExportButton from '@modules/reports/components/export-button.vue'
import { downloadDetailTabApi } from '@modules/reports/reports-api'
import { usePreferenceComputed } from '@/state/preference/helpers'
import { getEncryptedPassword } from '@utils/password'
import { transformSearchCriteriasForServer } from '@data/search'
import { DETAIL_TAB_DOWNLOAD_REQUEST_TYPE } from './detail-tab-download-types'

// The span root is deliberate: MPopover renders no element of its own, so the test hook and any
// caller class would have nothing to land on.
defineOptions({ name: 'DetailTabDownloadButton' })

const props = defineProps({
  // Model of the PARENT record, not of the rows the tab lists — the endpoint requires
  // the URL model and body.model to be the same parent model.
  parentModel: { type: String, required: true },
  detailTab: { type: String, required: true },
  resource: { type: Object, required: true },
  tabLabel: { type: String, required: true },
})

// Mirrors the formats ExportButton shows the password toggle for.
const PASSWORD_FORMATS = ['pdf', 'excel', 'word']

const { t, tc } = useI18n()
const { attachmentPassword } = usePreferenceComputed()

const formatOptions = computed(() => [
  { text: t('csv'), value: 'csv' },
  { text: t('excel'), value: 'excel' },
])

// ExportButton hides the password toggle for CSV but keeps its value, so a switch from
// protected Excel to CSV would otherwise still send it.
function isPasswordProtected(data) {
  return Boolean(data.enabled) && PASSWORD_FORMATS.includes(data.exportFormat)
}

function getAvailableAttachmentPassword(data) {
  if (!isPasswordProtected(data)) {
    return ''
  }
  return data.protectedPassword
    ? getEncryptedPassword(data.protectedPassword)
    : getEncryptedPassword(attachmentPassword.value)
}

function buildQualification() {
  return transformSearchCriteriasForServer(props.parentModel, [
    {
      operator: { value: 'in' },
      paramName: 'id',
      value: [props.resource.id],
      valueType: 'long',
    },
    ...(props.resource.archived
      ? [
          { operator: { value: 'equal' }, paramName: 'removed', value: true, valueType: 'boolean' },
          {
            operator: { value: 'equal' },
            paramName: 'removed',
            value: false,
            valueType: 'boolean',
          },
        ]
      : []),
  ])
}

function handleDownload(data) {
  return downloadDetailTabApi(props.parentModel, {
    type: DETAIL_TAB_DOWNLOAD_REQUEST_TYPE,
    model: props.parentModel,
    detailTab: props.detailTab,
    exportFormat: data.exportFormat,
    enabled: isPasswordProtected(data),
    attachmentPassword: getAvailableAttachmentPassword(data),
    exportDisplayName: `${props.tabLabel} - ${props.resource.displayName || props.resource.name}`,
    qualification: buildQualification(),
    columns: [],
  })
}
</script>
