<template>
  <MPopover
    ref="popoverRef"
    v-model:open="isOpen"
    placement="bottomRight"
    :overlay-style="{ width: '350px' }"
  >
    <template v-slot:trigger>
      <slot name="trigger">
        <MButton variant="primary" class="mr-2" @click.stop="isOpen = true">
          <MIcon name="download" class="mr-2"></MIcon>
          {{ t('download_history') }}
        </MButton>
      </slot>
    </template>
    <template v-slot:content>
      <h5 class="text-primary">
        {{ t('download_history') }}
      </h5>
      <FlotoForm>
        <FlotoFormItem :label="tc('format', 2)">
          <MRadioGroup
            v-model="downloadFormat"
            as-button
            :options="downloadFormatOptions"
            :default-value="false"
          />
        </FlotoFormItem>

        <MDivider />
        <div class="flex justify-end">
          <FlotoDownloadLink
            v-if="downloadDetails"
            :file-name="downloadDetails.fileName"
            :url="downloadDetails.url"
          >
            <template v-slot:trigger="{ downloading }">
              <MButton :loading="downloading">
                {{ t('download') }}
              </MButton>
            </template>
          </FlotoDownloadLink>
          <MButton class="mx-1" variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
        </div>
        <template v-slot:submit> <span /></template>
      </FlotoForm>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'HistoryDownloadButton' })

const { t, tc } = useI18n()

const props = defineProps({
  attachments: {
    type: Array,
    default() {
      return []
    },
  },
  discoveryProcessDataId: {
    type: Number,
    default: undefined,
  },
})

const popoverRef = ref(null)
const isOpen = ref(false)

const downloadFormatOptions = [
  { text: t('excel'), value: 'excel' },
  { text: t('pdf'), value: 'pdf' },
]

const extension = {
  pdf: 'pdf',
  excel: 'xlsx',
}

const downloadFormat = ref('excel')

const downloadDetails = computed(() => {
  const file = (props.attachments || []).find((f) => {
    const ext = f.realName.split('.').pop()
    return ext === extension[downloadFormat.value]
  })
  if (file) {
    return {
      url: `/download/file/${file.refFileName}`,
      fileName: file.realName,
    }
  }

  if (props.discoveryProcessDataId) {
    return {
      url: `/analytics/discoveryreport?discoveryprocessdataid=${props.discoveryProcessDataId}&exporttype=${downloadFormat.value}`,
      fileName: `${t('discovery_report')}.${extension[downloadFormat.value]}`,
    }
  }

  return undefined
})

watch(isOpen, (opened) => {
  if (opened) {
    downloadFormat.value = 'excel'
  }
})

function hide() {
  isOpen.value = false
  if (popoverRef.value && popoverRef.value.hide) {
    popoverRef.value.hide()
  }
}
</script>
