<template>
  <div>
    <MRow v-if="(folders || []).length > 0" class="mt-3">
      <MCol :size="3" class="h-100">
        <h6>{{ tc('folder', 2) }}</h6>
        <div
          v-for="folder in folders"
          :key="folder.folderName"
          :class="{
            'text-neutral': activeFolder !== folder.folderName,
            'text-primary': activeFolder === folder.folderName,
          }"
          class="flex flex-1 cursor-pointer min-w-0 my-2 px-2 pb-2 border border-neutral-light border-l-0 border-t-0 border-r-0 border-solid"
          @click="handleFolderSelect(folder)"
        >
          <div class="text-ellipsis">
            <MIcon
              :name="activeFolder === folder.folderName ? 'folder-open' : 'folder'"
              class="mr-2"
            />
            {{ folder.folderName }} ({{ folder.numberOfFile }})
          </div>
        </div>
      </MCol>
      <MCol
        :size="9"
        class="border border-neutral-light border-r-0 border-t-0 border-b-0 border-solid"
      >
        <h6>{{ tc('recorded_rdp_sessions') }}</h6>
        <RDPRecordingTab
          v-if="activeFolder"
          :key="activeFolder"
          :resource="{ name: activeFolder }"
        />
      </MCol>
    </MRow>
    <MRow v-else>
      <MCol><FlotoNoData /></MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref } from 'vue'

import { useI18n } from '@/composables/useI18n'
import RDPRecordingTab from '@/modules/asset/components/rdp-recording-tab.vue'
import { getRdpRecordingFoldersApi } from '../../api/rdp-configuration-api'

defineOptions({ name: 'RecordedRdpSession' })

const { tc } = useI18n()

const folders = ref([])
const activeFolder = ref(null)

function getFolders() {
  getRdpRecordingFoldersApi().then((data) => {
    folders.value = data
  })
}

function handleFolderSelect(folder) {
  activeFolder.value = folder.folderName
}

getFolders()
</script>
