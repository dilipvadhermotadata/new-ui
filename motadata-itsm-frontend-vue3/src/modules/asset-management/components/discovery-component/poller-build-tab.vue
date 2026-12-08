<template>
  <FlotoCrudContainer
    ref="list"
    as-table
    prepend-new-item
    :fetch-fn="getPollerBuild"
    :columns="tableColumns"
    :per-page="1000"
  >
    <template v-slot:platform="{ item }">
      <td>
        {{
          item.platform
            ? (agentOsPlatformOptionsList.find((o) => o.key === item.platform) || {}).text
            : '---'
        }}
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
          :only-file-without-extension="['mac', 'unix'].indexOf(item.platform) >= 0"
          :allowed-extensions="
            item.platform === 'windows'
              ? ['msi']
              : ['unix'].indexOf(item.platform) >= 0
                ? []
                : undefined
          "
          :max-files="1"
          @change="(files) => uploadDoneSuccess({ files, ...item })"
          @upload-error="($event) => emit('upload-error', $event, item)"
        />
      </td>
    </template>
  </FlotoCrudContainer>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { getPollerBuildApi, updatePollerBuild } from '../../api/discovery-agents-api'
import { agentOsPlatformOptions } from '../../helpers/option-map'

defineOptions({ name: 'PollerBuildTab' })

const { tc } = useI18n()

const emit = defineEmits(['upload-error'])

const list = ref(null)
const agentOsPlatformOptionsList = agentOsPlatformOptions()

const tableColumns = [
  { name: `${tc('platform')}`, key: 'platform' },
  { name: tc('build'), key: 'build' },
  { name: `${tc('action', 2)}`, key: 'actions', width: '230px' },
]

const uploadDoneSuccess = (data) => {
  return updatePollerBuild(data).then(() => {
    list.value?.refresh()
  })
}

const getPollerBuild = (limit, offset) => {
  return getPollerBuildApi({}, limit, offset).then((data) => ({
    items: data.items || [],
    total: data.total,
  }))
}
</script>
