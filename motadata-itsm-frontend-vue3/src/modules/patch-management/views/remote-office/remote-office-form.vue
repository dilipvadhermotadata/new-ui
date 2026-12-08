<template>
  <div class="flex flex-col flex-1 px-2">
    <MRow>
      <MCol :size="6">
        <FlotoFormItem
          id="name-input"
          v-model="formData.name"
          :placeholder="t('name')"
          rules="required|short_text"
          :label="t('name')"
        />
      </MCol>
      <MCol :size="6">
        <FlotoFormItem id="proxy-server-picker" :label="t('proxy_server')">
          <ProxyServerPicker
            v-model="formData.proxyConfigId"
            as-input
            searchable
            :placeholder="t('proxy_server')"
            :types="['configure_manually', 'dmz']"
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="6">
        <FlotoFormItem id="file-server-picker" :label="tc('file_server')">
          <FlotoDropdownPicker
            v-model="formData.fileServerId"
            as-input
            :options="fileServerOptions"
            searchable
          />
        </FlotoFormItem>
      </MCol>
      <MCol :size="12">
        <FlotoFormItem
          id="description-input"
          v-model="formData.description"
          :placeholder="t('description')"
          rules="max:4000"
          :label="t('description')"
          type="textarea"
          :rows="4"
        />
      </MCol>
      <MCol :size="12">
        <div :style="{ position: 'relative' }">
          <AddComputerDrawer
            :hidden-columns="['architecture', 'loggedOnUser', 'patchEnabled', 'healthType']"
            :excluded-ids="formData.computerIds"
            :module-name="Constants.REMOTE_OFFICE"
            import-filter-type="endpoint"
            show-last-sync-date
            show-endpoint-group
            @computers-added="handleComputerUpdate"
          >
            <template v-slot:trigger>
              <MRow :gutter="0"
                ><MCol class="text-right relative">
                  <a
                    class="flex items-center"
                    :style="
                      isRtl
                        ? { position: 'absolute', top: '5px', left: '2px' }
                        : { position: 'absolute', top: '5px', right: '2px' }
                    "
                    @click="isAddDrawerOpen = true"
                  >
                    <MIcon name="plus-circle" class="mx-1" />
                    {{ t('add_value', { value: tc('endpoint', 2) }) }}
                  </a>
                </MCol>
              </MRow>
            </template>
          </AddComputerDrawer>
          <h4>{{ tc('managed_endpoint', 2) }}</h4>
          <ComputerList
            :key="renderCount"
            :ids="formData.computerIds"
            searchable
            selectable
            allow-bulk-action
            show-agent-id
            show-last-sync-date
            show-endpoint-group
            has-actions
            item-label="endpoint"
            :delete-fn="handleDelete"
            :fetch-fn="getSelectedComputers"
            :hidden-columns="['architecture', 'loggedOnUser', 'patchEnabled', 'healthType']"
            @remove="handleComputerIdUpdate"
          >
            <template #bulk-actions="{ selectedItemIds }">
              <BulkActionMenu :actions="['delete']">
                <template #delete="{ hide }">
                  <Delete
                    :bulk-delete-items="() => handleBulkRemove(selectedItemIds)"
                    @trigger="hide"
                  />
                </template>
              </BulkActionMenu>
            </template>
          </ComputerList>
        </div>
      </MCol>
    </MRow>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Constants from '@/constants'
import { useAuthComputed } from '@/state/auth/helpers'
import AddComputerDrawer from '@/components/item-creation-forms/add-computer-drawer.vue'
import ComputerList from '@/components/item-selection-list/computer-list.vue'
import BulkActionMenu from '@/components/bulk-action-menu.vue'
import Delete from '@/modules/asset-management/components/endpoint-scope/delete.vue'
import { getDiscoveryAgentsApi } from '@/modules/asset-management/api/discovery-agents-api'
import CloneDeep from 'lodash/cloneDeep'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@/data/qualification'
import ProxyServerPicker from '@/components/data-picker/proxy-server-picker.vue'
import { getFileServerListApi } from '@/modules/patch-management/patch-management-api'

defineOptions({ name: 'RemoteOfficeForm' })

const props = defineProps({
  formData: { type: Object, required: true },
  resetForm: { type: Function, required: true },
})

const { t, tc } = useI18n()
const { isRtl } = useAuthComputed()

const renderCount = ref(1)
const fileServerList = ref([])
const isAddDrawerOpen = ref(false)

const fileServerOptions = computed(() => fileServerList.value)

function getSelectedComputers(filters, searchCriterias, limit, offset) {
  const criterias = CloneDeep(searchCriterias)
  const q = buildFlatQualificationStructure([
    buildRelationalQualificationStructure(
      'os_platform',
      'in',
      [
        'mac',
        'windows',
        'unix_ubuntu',
        'unix_mint',
        'unix_red_hat',
        'unix_open_suse',
        'unix_suse',
        'unix_centos',
        'unix_debian',
        'unix_pardus',
        'unix_oracle_linux',
        'unix_rocky_linux',
        'unix_alma_linux',
      ],
      'listEnum',
      'variable'
    ),
    buildRelationalQualificationStructure('id', 'in', props.formData.computerIds, 'long', 'db'),
  ])
  criterias.quals.push(q)
  return getDiscoveryAgentsApi(criterias, {}, limit, offset)
}

function handleDelete({ id }) {
  const ids =
    props.formData &&
    props.formData.computerIds &&
    props.formData.computerIds.filter((i) => i !== id)
  props.formData.computerIds = ids
  return Promise.resolve({})
}

function handleBulkRemove(selectedItemIds) {
  props.formData.computerIds = (props.formData.computerIds || []).filter(
    (id) => !selectedItemIds.includes(id)
  )
  // Remount so the list refetches and drops the stale selection.
  renderCount.value++
  return Promise.resolve()
}

function handleComputerIdUpdate(computerIds) {
  props.resetForm({
    ...props.formData,
    computerIds,
  })
}

function handleComputerUpdate(ids) {
  props.formData.computerIds = ids
  renderCount.value++
}

// created
getFileServerListApi().then(({ items }) => {
  fileServerList.value = items.map((item) => ({
    ...item,
    text: item.name,
    value: item.id,
  }))
})
</script>
