<template>
  <MPopover
    :open="isOpen"
    placement="bottomRight"
    overlay-class-name="popover-overlay"
    :overlay-style="{ width: '350px' }"
    @openChange="handleOpenChange"
  >
    <template v-slot:trigger>
      <slot name="trigger"> </slot>
    </template>
    <template v-slot:content>
      <div class="p-3">
        <h5 class="text-primary">
          {{ t('download_survey_summary') }}
        </h5>
        <FlotoFormItem :label="tc('format', 2)">
          <MRadioGroup
            v-model="data.downloadFormat"
            as-button
            :options="downloadFormatOptions"
            :default-value="false"
          />
        </FlotoFormItem>

        <MDivider />
        <div class="flex justify-end">
          <FlotoDownloadLink
            :file-name="`${resource.name}.${extension[data.downloadFormat]}`"
            :url="downloadUrl"
            allow-background-download
          >
            <template v-slot:trigger="{ downloading }">
              <MButton :loading="downloading">
                {{ buttonText }}
              </MButton>
            </template>
          </FlotoDownloadLink>
          <MButton class="mx-1" variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
        </div>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'

defineOptions({ name: 'DownloadButton' })

const props = defineProps({
  buttonText: { type: String, required: true },
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()
const { accessToken } = useAuthComputed()

const extension = {
  pdf: 'pdf',
  excel: 'xlsx',
  csv: 'csv',
  word: 'docx',
}

const downloadFormatOptions = [
  { text: t('excel'), value: 'excel' },
  { text: t('csv'), value: 'csv' },
]

const isOpen = ref(false)

const data = ref({
  downloadFormat: 'excel',
  isExportDone: false,
})

const downloadUrl = computed(() => {
  if (accessToken.value) {
    return `/analytics/download/print/${props.moduleName}/${[
      props.resourceId,
    ]}?exporttype=${data.value.downloadFormat}`
  }
  return undefined
})

function handleOpenChange(val) {
  isOpen.value = val
  if (val) {
    data.value = {
      downloadFormat: 'excel',
    }
  }
}

function hide() {
  isOpen.value = false
}
</script>
