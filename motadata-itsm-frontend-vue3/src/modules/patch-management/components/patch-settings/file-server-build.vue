<template>
  <FlotoCrudContainer
    ref="listRef"
    as-table
    prepend-new-item
    :fetch-fn="getFileServerBuild"
    :columns="tableColumns"
  >
    <template v-slot:add-controls>
      <MRow :gutter="0" class="mb-2">
        <div class="flex ml-auto">
          <FileServerBuildHistory class="flex justify-end" />
        </div>
      </MRow>
    </template>
    <template v-slot:platform="{ item }">
      <td>
        {{ tc(item.platform) }}
      </td>
    </template>
    <template v-slot:build="{ item }">
      <td class="text-ellipsis">
        <template v-if="item.build && item.build.length">
          <MIcon name="check" class="text-secondary-green mx-1" />
          {{ item.version || '' }}
        </template>
        <template v-else>
          <MIcon name="times" class="text-secondary-red" />
        </template>
      </td>
    </template>
    <template v-slot:actions="{ item }">
      <td class="text-ellipsis">
        <FlotoAttachment
          :show-upload-list="true"
          :model-value="item.build"
          ignore-preference-validation
          upload-api="/api/upload/bigdeliverable"
          :only-file-without-extension="['unix'].indexOf(item.platform) >= 0"
          :allowed-extensions="
            item.platform === 'windows'
              ? ['msi']
              : ['unix'].indexOf(item.platform) >= 0
                ? []
                : undefined
          "
          :max-files="1"
          @upload-start="setUploading(item.id, true)"
          @upload-end="setUploading(item.id, false)"
          @upload-done="setUploading(item.id, false)"
          @change="(files) => uploadDoneSuccess({ files, ...item })"
          @upload-error="($event) => emit('upload-error', $event, item)"
        >
          <MButton :loading="uploading[item.id]" class="flex items-center" variant="neutral">
            <MIcon name="upload" />
            <span class="mx-2">{{ tc('attach_file', 2) }}</span>
          </MButton>
        </FlotoAttachment>
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getFileServerBuildApi, updateFileServerBuildApi } from '../../patch-management-api'
import FileServerBuildHistory from './file-server-build-history.vue'

defineOptions({ name: 'FileServerBuildTab' })

const emit = defineEmits(['upload-error'])
const { tc } = useI18n()

const listRef = ref(null)
const uploading = reactive({})
const tableColumns = [
  { name: tc('platform'), key: 'platform' },
  { name: tc('build'), key: 'build' },
  { name: tc('action', 2), key: 'actions', width: '230px' },
]

function uploadDoneSuccess(data) {
  return updateFileServerBuildApi(data).then(() => {
    listRef.value.refresh()
  })
}

function getFileServerBuild(limit, offset) {
  return getFileServerBuildApi({}, limit, offset).then((data) => ({
    items: data.items || [],
    total: data.total,
  }))
}

function setUploading(id, value) {
  uploading[id] = value
}
</script>
