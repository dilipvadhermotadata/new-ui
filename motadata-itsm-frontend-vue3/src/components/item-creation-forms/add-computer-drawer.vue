<template>
  <a @click="trigger">
    <slot name="trigger">
      <MButton variant="primary">{{ t('add_value', { value: tc('endpoint', 2) }) }}</MButton>
    </slot>
    <FlotoDrawer width="55%" :open="isDrawerOpen" class="flex" @hide="hide">
      <template #title>
        {{ t('add_value', { value: tc('endpoint', 2) }) }}
      </template>
      <template #trigger>
        <span />
      </template>
      <ComputerList
        ref="computerListRef"
        searchable
        selectable
        scrollable
        :allow-bulk-action="allowBulkAction"
        :fetch-fn="fetchComputers"
        :disable-route="true"
        :hidden-columns="hiddenColumns"
        :show-agent-id="showAgentId"
        :show-last-sync-date="showLastSyncDate"
        :show-endpoint-group="showEndpointGroup"
        :exclude-search-params="excludeSearchParams"
        :import-filter-type="importFilterType"
        @selection-change="selectionChange"
      >
        <template v-if="allowBulkAction" #bulk-actions="slotData">
          <slot name="bulk-actions" v-bind="slotData">
            <BulkActionMenu :actions="bulkActions">
              <template #delete="{ hide }">
                <FlotoAnchorLink :aria-label="t('delete')" @click="triggerBulkDelete(hide)">
                  <MIcon name="trash-alt" class="text-secondary-red mr-2" />
                  <span class="ml-1 action-menu-text"> {{ t('delete') }} </span>
                </FlotoAnchorLink>
              </template>
            </BulkActionMenu>
            <FlotoConfirmModal
              :open="showDeleteModal"
              prevent-auto-close-on-confirm
              :processing="bulkDeleting"
              @cancel="showDeleteModal = false"
              @confirm="handleBulkDelete(slotData)"
            >
              <template #icon>
                <MIcon name="trash-alt" class="w-full text-secondary-red" size="2x" />
              </template>
              <template #message>
                <span>
                  {{
                    t('confirm_remove_item', {
                      item: tc('endpoint', 2),
                    })
                  }}
                </span>
              </template>
            </FlotoConfirmModal>
          </slot>
        </template>
      </ComputerList>
      <template #actions="{ hide: hideDrawer }">
        <MButton
          id="add-btn"
          :disabled="!selectedItems.length"
          variant="primary"
          :loading="processing"
          @click="handleAddSelectedItems"
        >
          {{ tc('add') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="hideDrawer">
          {{ tc('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </a>
</template>

<script setup>
import { ref, computed } from 'vue'
import CloneDeep from 'lodash/cloneDeep'
import { useI18n } from '@/composables/useI18n'
import ComputerList from '@components/item-selection-list/computer-list.vue'
import { updateComputerApi } from '@modules/patch-management/patch-management-api'
import {
  bulkDeleteEndpointScopeApi,
  getDiscoveryAgentsApi,
} from '@modules/asset-management/api/discovery-agents-api'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'
import Constants from '@constants'
import BulkActionMenu from '@/components/bulk-action-menu.vue'

defineOptions({ name: 'AddComputerDrawer' })

const props = defineProps({
  moduleName: { type: String, default: () => Constants.AGENT },
  hiddenColumns: { type: Array, default: () => [] },
  showAgentId: { type: Boolean, default: false },
  showLastSyncDate: { type: Boolean, default: false },
  showEndpointGroup: { type: Boolean, default: false },
  excludedIds: { type: Array, default: () => [] },
  excludeSearchParams: { type: Array, default: () => [] },
  hasUpdate: { type: Boolean, default: false },
  allowBulkAction: { type: Boolean, default: false },
  importFilterType: { type: String, default: undefined },
})

const emit = defineEmits(['computers-added', 'bulk-update-error', 'bulk-delete-success'])
const { t, tc } = useI18n()

const computerListRef = ref(null)
const isDrawerOpen = ref(false)
const selectedItems = ref([])
const processing = ref(false)
const showDeleteModal = ref(false)
const bulkDeleting = ref(false)

const bulkActions = ['delete']

const allExcludedIds = computed(() => props.excludedIds)

// A remote office may only hold endpoints that are in Endpoint Scope (TFS-47562).
function remoteOfficeQuals() {
  return [
    buildRelationalQualificationStructure('endPointEnabled', 'equal', true, 'boolean', 'db'),
    ...(props.excludedIds?.length
      ? [buildRelationalQualificationStructure('id', 'not_in', props.excludedIds, 'long', 'db')]
      : []),
  ]
}

function fetchComputers(filters, searchCriterias, limit, offset) {
  const criterias = CloneDeep(searchCriterias)
  const q = buildFlatQualificationStructure([
    buildRelationalQualificationStructure(
      'os_platform',
      'in',
      [
        'windows',
        'unix_ubuntu',
        'unix_mint',
        'unix_centos',
        'unix_red_hat',
        'unix_open_suse',
        'unix_suse',
        'mac',
        'unix_debian',
        'unix_pardus',
        'unix_oracle_linux',
        'unix_rocky_linux',
        'unix_alma_linux',
      ],
      'listEnum',
      'variable'
    ),
    // Scope membership must come from the server flag: a client-side id list only
    // covers loaded rows, so scopes with >1000 endpoints leaked into this list.
    ...(props.moduleName === Constants.REMOTE_OFFICE
      ? remoteOfficeQuals()
      : [
          buildRelationalQualificationStructure('endPointEnabled', 'equal', false, 'boolean', 'db'),
        ]),
  ])
  criterias.quals.push(q)
  return getDiscoveryAgentsApi(criterias, {}, limit, offset)
}

function trigger() {
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 400)
}

function hide() {
  isDrawerOpen.value = false
  selectedItems.value = []
}

function selectionChange(items) {
  selectedItems.value = items
}

function handleAddSelectedItems() {
  const selectedItemIds = selectedItems.value.map((i) => i.id)
  const computerIds = [
    ...selectedItemIds,
    ...(props.excludedIds &&
    [Constants.REMOTE_OFFICE, Constants.VULN_ENDPOINT_SCOPE].includes(props.moduleName)
      ? props.excludedIds
      : []),
  ]
  if (props.hasUpdate) {
    processing.value = true
    updateComputerApi({ endpointIds: computerIds })
      .then((response) => {
        if (response.failed && response.failed.length) {
          handleFailedResponse(response.failed)
        }
        emit('computers-added', computerIds)
        hide()
      })
      .finally(() => {
        processing.value = false
      })
  } else {
    emit('computers-added', computerIds)
    hide()
  }
}

function triggerBulkDelete(hideMenu) {
  hideMenu()
  setTimeout(() => {
    showDeleteModal.value = true
  }, 400)
}

function handleBulkDelete({ selectedItemIds, refreshList, toggleSelectAll }) {
  bulkDeleting.value = true
  bulkDeleteEndpointScopeApi(selectedItemIds)
    .then(() => {
      toggleSelectAll()
      refreshList()
      emit('bulk-delete-success')
    })
    .finally(() => {
      bulkDeleting.value = false
      showDeleteModal.value = false
    })
}

function handleFailedResponse(failed) {
  const items = failed
    .map((f) => {
      const i = selectedItems.value.find((x) => x.id === f.id)
      if (i) {
        return {
          ...f,
          subject: i.subject,
          name: i.name,
        }
      }
      return undefined
    })
    .filter(Boolean)
  emit('bulk-update-error', items)
}
</script>
