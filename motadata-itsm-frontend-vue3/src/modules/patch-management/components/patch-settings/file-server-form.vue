<template>
  <MRow :gutter="0">
    <MCol :lg="12" :sm="12" auto-size>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="name-input"
            v-model="props.formData.name"
            :placeholder="t('name')"
            rules="required|short_text"
            :label="t('name')"
          />
        </MCol>
      </MRow>
      <MRow>
        <MCol :size="12">
          <FlotoFormItem
            id="server-url-input"
            v-model="props.formData.serverUrl"
            :placeholder="t('server_url')"
            rules="required|url"
            :label="t('server_url')"
            :addon-after="fileserverHostSuffix"
          />
        </MCol>
      </MRow>
    </MCol>
  </MRow>
</template>
<script setup>
import { useI18n } from '@/composables/useI18n'
import { FILESERVER_HOST_SUFFIX } from '@modules/patch-management/helpers/utils'

defineOptions({ name: 'FileServerForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const { t } = useI18n()
const fileserverHostSuffix = FILESERVER_HOST_SUFFIX
</script>
