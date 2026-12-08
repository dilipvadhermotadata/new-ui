<template>
  <div class="flex flex-col flex-1">
    <Component
      :is="stickySearch ? 'MAffix' : 'div'"
      :offset-top="offsetTop"
      @change="searchAffixed = $event"
    >
      <!-- mb-4 here, not on the columns: same 16px the asset tab gets from its
           list toolbar, and a column margin is swallowed by the row's height. -->
      <div class="mb-4" :class="{ 'pt-2': searchAffixed }">
        <MRow>
          <MCol class="flex items-center">
            <h6 class="px-1 font-semibold text-primary mb-0">{{ t('user_allocation') }}</h6>
          </MCol>
          <MCol class="flex items-center justify-end">
            <DetailTabDownloadButton
              v-if="hasRows"
              class="mr-2"
              :parent-model="constants.SOFTWARE_LICENSE"
              :detail-tab="DETAIL_TAB_DOWNLOAD.LICENSE_USER_ALLOCATION"
              :resource="resource"
              :tab-label="t('user_allocation')"
            />
            <MButton variant="primary" @click="openAddDrawer">{{
              t('allocate_license_user')
            }}</MButton>
          </MCol>
        </MRow>
      </div>
    </Component>

    <UserSelectionList
      :key="rendorCount"
      ref="list"
      :disabled="disabled"
      :fetch-fn="fetchAllocatedUserFn"
      type="requester"
      searchable
      :scrollable="false"
      :show-no-data="true"
      :has-actions="!disabled"
    >
      <template #no-data>
        <DetailEmptyState
          icon="lucide-users"
          :title="t('no_user_allocations_found')"
          :subtitle="t('no_user_allocations_found_subtitle')"
        />
      </template>
      <template v-if="!disabled" #action="{ item, stickAction, unstickAction }">
        <FlotoDeleteBtn
          :message="t('confirm_deallocate_item', { item: tc('user') })"
          @trigger="stickAction"
          @cancel="unstickAction"
          @confirm="handleDeallocate(item)"
        >
          <MTooltip>
            <template #trigger>
              <MIcon name="unlink" size="lg" />
            </template>
            {{ t('deallocate') }}
          </MTooltip>
        </FlotoDeleteBtn>
      </template>
    </UserSelectionList>

    <FlotoDrawer width="55%" :open="isAddDrawerOpen" class="flex" @hide="handleAddDrawerHide">
      <template #title>{{ t('allocate_license_user') }}</template>
      <template #trigger><span /></template>
      <UserSelectionList
        :key="addListKey"
        type="requester"
        selectable
        searchable
        hide-search-selector
        :fetch-fn="fetchDeallocatedUserFn"
        :has-actions="false"
        :exclude-items-by-id="resource.userIds || []"
        @selection-change="selectionChange"
      />
      <template #actions="{ hide }">
        <MButton
          :loading="processing"
          :disabled="!selectedItems.length"
          variant="primary"
          class="mr-2"
          @click="handleAddAction"
          >{{ t('add') }}</MButton
        >
        <MButton variant="default" @click="hide">{{ t('cancel') }}</MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import UserSelectionList from '@/components/item-selection-list/user-list.vue'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import DetailTabDownloadButton from '@/components/export/detail-tab-download-button.vue'
import { DETAIL_TAB_DOWNLOAD } from '@/components/export/detail-tab-download-types'
import constants from '@/constants'
import { getUsersApi } from '@/modules/users/users-api'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'

defineOptions({ name: 'AllocatedUserTab' })

const props = defineProps({
  resource: { type: Object, required: true },
  updateApi: { type: Function, required: true },
  resourceId: { type: Number, required: true },
  disabled: { type: Boolean, default: false },
  stickySearch: { type: Boolean, default: false },
  offsetTop: { type: Number, default: 0 },
})

const { t, tc } = useI18n()

const list = ref(null)
const selectedItems = ref([])
const isAddDrawerOpen = ref(false)

// The detail header's Allocate button opens this drawer through the tab ref.
defineExpose({ openAllocate: () => (isAddDrawerOpen.value = true) })
const processing = ref(false)
const searchAffixed = ref(false)
const rendorCount = ref(1)
const addListKey = ref(1)

// This tab lists exactly the license's allocated users, so the roster is the source of truth —
// unlike a fetch-tracked flag it also drops the button as soon as the last user is deallocated.
const hasRows = computed(() => (props.resource.userIds || []).length > 0)

function fetchAllocatedUserFn(type, searchCriterias, limit, offset) {
  const searchQuals = searchCriterias
  const quals = buildFlatQualificationStructure([
    buildRelationalQualificationStructure('user.id', 'in', props.resource.userIds || [], 'long'),
    buildRelationalQualificationStructure('cxoUser', 'equal', true, 'boolean', 'db'),
    buildRelationalQualificationStructure('cxoUser', 'equal', false, 'boolean', 'db'),
  ])
  searchQuals.quals.push(quals)
  return getUsersApi(type, {}, searchQuals, limit, offset, { archived: true })
}

function fetchDeallocatedUserFn(type, searchCriterias, limit, offset) {
  const searchQuals = searchCriterias
  const quals = buildFlatQualificationStructure([
    buildRelationalQualificationStructure(
      'user.id',
      'not_in',
      props.resource.userIds || [],
      'long'
    ),
    buildRelationalQualificationStructure('cxoUser', 'equal', true, 'boolean', 'db'),
    buildRelationalQualificationStructure('cxoUser', 'equal', false, 'boolean', 'db'),
  ])
  searchQuals.quals.push(quals)
  return getUsersApi(type, {}, searchQuals, limit, offset)
}

function handleDeallocate(item) {
  const reqestData = { userIds: (props.resource.userIds || []).filter((i) => i !== item.id) }
  props.updateApi(reqestData).then(() => {
    rendorCount.value = rendorCount.value + 1
  })
}

function selectionChange(items) {
  selectedItems.value = items
}

// FlotoDrawer keeps its content mounted after close, so the picker must be remounted to drop old checks
function openAddDrawer() {
  selectedItems.value = []
  addListKey.value = addListKey.value + 1
  isAddDrawerOpen.value = true
}

function handleAddDrawerHide() {
  selectedItems.value = []
  setTimeout(() => {
    isAddDrawerOpen.value = false
  }, 400)
}

function handleAddAction() {
  if (processing.value) return Promise.resolve({})
  processing.value = true
  const selectedItemIds = selectedItems.value.map((i) => i.id)
  const reqestData = { userIds: [...(props.resource.userIds || []), ...(selectedItemIds || [])] }
  return props
    .updateApi(reqestData)
    .then(() => {
      handleAddDrawerHide()
      rendorCount.value = rendorCount.value + 1
    })
    .finally(() => {
      setTimeout(() => {
        processing.value = false
      }, 450)
    })
}
</script>
