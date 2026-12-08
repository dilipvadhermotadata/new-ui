<template>
  <FlotoAnchorLink :aria-label="title" @click="handleDownload">
    <slot name="trigger" :downloading="downloading">
      <MIcon v-if="downloading" name="spinner-third" class="fa-spin" />
      <slot :downloading="downloading">
        {{ title }}
      </slot>
    </slot>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import { attachmentDownloadApi, attachmentFileGenerationApi } from '@/data/attachment'

defineOptions({
  name: 'FlotoDownloadLink',
})

// Props
const props = defineProps({
  url: { type: String, required: true },
  fileName: { type: String, required: true },
  title: { type: String, default: undefined },
  allowBackgroundDownload: { type: Boolean, default: false },
})

// Reactive data
const downloading = ref(false)

// Methods
const handleDownload = async () => {
  if (downloading.value) {
    return
  }

  downloading.value = true

  try {
    if (props.allowBackgroundDownload) {
      await attachmentFileGenerationApi(props.url)
    } else {
      await attachmentDownloadApi(props.url, props.fileName)
    }
  } catch (error) {
    console.error('Download failed:', error)
  } finally {
    downloading.value = false
  }
}
</script>
