<template>
  <div>
    <FlotoAnchorLink
      :aria-label="title"
      class="inline-flex items-center mb-4"
      @click="handleShowDrawer"
    >
      <MTooltip>
        <template #trigger>
          <span class="inline-flex items-center leading-none">
            <MIcon name="cog" size="lg" class="mr-1"></MIcon>
            <span>{{ title }}</span>
          </span>
        </template>
        {{ title }}
      </MTooltip>
    </FlotoAnchorLink>
    <FlotoDrawer :open="showDrawer" :scrolled-content="false" @hide="showDrawer = false">
      <template #title>
        <div class="flex items-center">
          {{ title }}
        </div>
      </template>
      <FlotoContentLoader :loading="loading">
        <div class="flex flex-col" style="height: calc(100vh - 200px)">
          <MRow
            class="border-b border-t-0 border-l-0 border-r-0 border-solid border-neutral-lighter p-1"
          >
            <MCol :size="4">
              <div class="font-semibold">
                {{
                  t('value_status', { value: tc(moduleName === Constants.ASSET ? 'asset' : 'ci') })
                }}
              </div>
            </MCol>
            <MCol :size="4">
              <div class="font-semibold">
                {{
                  t('value_status', { value: tc(moduleName === Constants.ASSET ? 'ci' : 'asset') })
                }}
              </div>
            </MCol>
            <MCol :size="4">
              <div class="font-semibold">
                {{ tc('action') }}
              </div>
            </MCol>
          </MRow>
          <FlotoScrollView class="flex-1">
            <div class="w-full overflow-hidden flex-1 flex flex-col scrolled-drawer-content">
              <FlotoFormItem
                v-model="statusMappings"
                :validation-label="t('status_mapping')"
                rules="required"
              >
                <MultipleFormItem v-model="statusMappings" :add-btn-text="t('add_status_mapping')">
                  <template #default="{ item, remove, add, isLastItem, isFirstItem, update }">
                    <StatusMappingRow
                      type="status_mapping"
                      :module-name="moduleName"
                      :item="item"
                      :update="update"
                      :remove="remove"
                      :submit-fn="handleSubmit"
                      :delete-fn="handleDelete"
                      :add="add"
                    />
                  </template>
                </MultipleFormItem>
              </FlotoFormItem>
            </div>
          </FlotoScrollView>
        </div>
      </FlotoContentLoader>
      <template #actions="{ hide }">
        <div class="flex flex-1 justify-between items-center ml-4">
          <span>
            {{ tc('status_mapping_note') }}
          </span>
          <MButton variant="default" @click="hide">{{ t('done') }}</MButton>
        </div>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import { useStatusMethods } from '@/state/status/helpers'
import MultipleFormItem from '@/components/multiple-form-item.vue'
import StatusMappingRow from './status-mapping-row.vue'
import {
  getAssetCiStatusMappingApi,
  createAssetCiStatusMappingApi,
  updateAssetCiStatusMappingApi,
  removeAssetCiStatusMappingApi,
} from '../status-mapping-api'

defineOptions({
  name: 'AssetCIStatusMappingDrawer',
})

const props = defineProps({
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()
const statusMethods = useStatusMethods()

const showDrawer = ref(false)
const statusMappings = ref([])
const loading = ref(true)

const title = computed(() => {
  if (props.moduleName === Constants.ASSET) {
    return t('asset_ci_status_mapping')
  }
  return t('ci_asset_status_mapping')
})

function handleShowDrawer() {
  statusMethods.fetchAssetStatus()
  statusMethods.fetchCmdbStatus()
  getStatusMapping().then(() => {
    showDrawer.value = true
  })
}

function getStatusMapping() {
  return getAssetCiStatusMappingApi(props.moduleName).then((data) => {
    statusMappings.value = data.items
    loading.value = false
    return data
  })
}

function handleSubmit(data) {
  if (data.id) {
    return updateAssetCiStatusMappingApi(props.moduleName, data)
  }
  return createAssetCiStatusMappingApi(props.moduleName, data).then(() => {
    getStatusMapping()
  })
}

function handleDelete(data) {
  return removeAssetCiStatusMappingApi(data)
}
</script>
