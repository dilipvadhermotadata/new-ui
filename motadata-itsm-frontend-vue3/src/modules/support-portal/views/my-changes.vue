<template>
  <div class="flex h-100 flex-col flex-1">
    <FlotoCrudContainer
      :fetch-fn="getMyChanges"
      as-table
      :columns="columns"
      :show-no-data="false"
      allow-keyboard-navigation
      @select-item="handleViewDetail"
    >
      <template #add-controls="{ refreshList, items }">
        <FlotoPageHeader>
          <template #title>
            {{ tc('my_changes') }}
          </template>
          <template #title-append>
            <FlotoScrollDropdown
              v-model="selectedSearch"
              avoid-keyboard-navigation
              class="header-selector search-selector !flex"
              :options="changeSearchOptions"
              @update:model-value="refreshList"
            >
              <template #trigger="{ toggle }">
                <div
                  class="inline-block ml-4 text-neutral cursor-pointer md-text-base font-normal"
                  @click="toggle"
                >
                  {{ __t((changeSearchOptions.find((o) => o.key === selectedSearch) || {}).text) }}
                  <MIcon name="chevron-down" size="md" class="ms-1" />
                </div>
              </template>
              <template #menu-item="{ item, selectItem }">
                <a href="javascript:;" class="item-link flex-1" @click.stop="selectItem(item)">
                  {{ __t(item.text) }}
                </a>
              </template>
            </FlotoScrollDropdown>
          </template>
          <template #after-title>
            <MTooltip>
              <template #trigger>
                <MButton
                  class="mx-1"
                  variant="neutral-lighter"
                  shape="circle"
                  :shadow="false"
                  :aria-label="t('refresh')"
                  @click="refreshList"
                >
                  <MIcon name="sync" size="md" />
                </MButton>
              </template>
              {{ t('refresh') }}
            </MTooltip>
          </template>
        </FlotoPageHeader>
      </template>
      <template #form>
        <span />
      </template>
      <template #list-items="listSlotData">
        <div class="w-full flex flex-col flex-1">
          <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
            <MCol v-bind="{ size: 24 }" class="flex flex-col overflow-hidden">
              <FlotoFixedView :no-height="listSlotData.items.length !== 0">
                <FlotoScrollView class="h-full">
                  <div
                    class="flex flex-col min-w-0"
                    :class="{
                      'flex-1 h-full': listSlotData.items.length === 0,
                    }"
                  >
                    <ResizableTable
                      v-if="listSlotData.items.length >= 0"
                      :disabled="false"
                      sticky-headers
                      :use-scroll="false"
                      :min-height="0"
                      :class="{ 'flex-1': !listSlotData.items.length }"
                    >
                      <table class="w-full item-list-table">
                        <thead>
                          <tr>
                            <td
                              v-for="(column, index) in columns"
                              :key="column.key"
                              class="sticky"
                              :class="column.class"
                              :align="column.align"
                            >
                              <div class="flex items-center">
                                <span class="min-w-0 flex-1 text-ellipsis">
                                  {{ column.name }}
                                </span>
                              </div>
                            </td>
                          </tr>
                        </thead>
                        <tbody>
                          <tr
                            v-for="(item, index) in listSlotData.items"
                            :key="item.id"
                            :data-index="index"
                            class="cursor-pointer"
                            @click="listSlotData.activateItem(item)"
                          >
                            <td
                              v-for="column in columns"
                              :key="column.key"
                              class="text-ellipsis"
                              :class="column.class"
                              :align="column.align"
                            >
                              <ResourceListTitle
                                v-if="column.key === 'subject'"
                                :name="item.name"
                                :subject="item.subject"
                                external-link
                                :link="
                                  modulesStore.getModuleRoute('support-portal', 'view-change', {
                                    params: { id: item.id },
                                  })
                                "
                              />
                              <template v-else-if="column.key === 'createdAt'">
                                {{ !item.createdAt ? '---' : datetime(item.createdAt) }}
                              </template>
                              <template v-else-if="column.key === 'assignee'">
                                <FlotoTechnicianPicker
                                  show-load-indicator
                                  :model-value="item.assignee"
                                  disabled
                                />
                              </template>
                              <template v-else-if="column.key === 'statusId'">
                                <FlotoStatusPicker
                                  :module-name="Constants.CHANGE"
                                  placeholder="---"
                                  :model-value="item.statusId"
                                  disabled
                                />
                              </template>
                              <template v-else-if="column.key === 'priorityId'">
                                <FlotoPriorityPicker
                                  :model-value="item.priorityId"
                                  placeholder="---"
                                  disabled
                                />
                              </template>
                              <template v-else-if="column.key === 'changeTypeId'">
                                <FlotoChangeTypePicker
                                  :model-value="item.changeTypeId"
                                  placeholder="---"
                                  disabled
                                />
                              </template>
                              <template v-else-if="column.key === 'riskTypeId'">
                                <FlotoRiskTypePicker
                                  :model-value="item.riskTypeId"
                                  placeholder="---"
                                  disabled
                                />
                              </template>
                              <template v-else-if="column.key === 'approvalStatus'">
                                <span v-if="item.approvalStatus">{{
                                  tc(item.approvalStatus)
                                }}</span>
                                <span v-else>---</span>
                              </template>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                      <FlotoNoData v-if="!listSlotData.items.length" />
                    </ResizableTable>
                  </div>
                </FlotoScrollView>
              </FlotoFixedView>
            </MCol>
          </MRow>
        </div>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import ResourceListTitle from '@components/resource/resource-list-title.vue'
import ResizableTable from '@components/table/resizable-table.vue'
import {
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@data/qualification'
import { getMyChangesApi } from '../support-portal-api'
import { useStatusComputed } from '@state/status/helpers'
import { useChangeTypeComputed, useChangeTypeMethods } from '@state/change-type/helpers'
import { useSupportPortalConfigComputed } from '@state/support-portal-config/helpers'
import { useI18n } from '@/composables/useI18n'
import Constants from '@constants'
import datetime from '@/filters/datetime'
import { useInitTicketModule } from '@modules/ticket/composables/useInitTicketModule'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'MyChanges',
})

// Router and composables
const router = useRouter()
const { t, tc, __t, __tc } = useI18n()
const modulesStore = useModulesStore()
// Store composables
const { changeFindStatus } = useStatusComputed()
const { changeTypeOptions } = useChangeTypeComputed()
const { fetchChangeTypes } = useChangeTypeMethods()
const { allowReqToAccessMyChanges } = useSupportPortalConfigComputed()
const initTicketModule = useInitTicketModule()

// Static data
const changeSearchOptions = [
  { text: 'all_open_changes', key: 'all_open_changes' },
  { text: 'all_emergency_changes', key: 'all_emergency_changes' },
  { text: 'all_changes', key: 'all_changes' },
]

// Reactive data
const selectedSearch = ref('all_changes')

// Computed properties
const closedStatusId = computed(() => {
  return changeFindStatus.value('closed').id
})

const columns = computed(() => {
  return [
    { name: `${tc('subject')}`, key: 'subject' },
    { name: `${tc('created_date')}`, key: 'createdAt' },
    { name: `${tc('assigned_to')}`, key: 'assignee' },
    { name: `${tc('status')}`, key: 'statusId' },
    { name: `${tc('priority')}`, key: 'priorityId' },
    { name: `${tc('change_type')}`, key: 'changeTypeId' },
    { name: `${tc('change_risk')}`, key: 'riskTypeId' },
    {
      name: `${t('approval_status')}`,
      key: 'approvalStatus',
    },
  ]
})

// Methods
const handleViewDetail = (item) => {
  router.push(
    modulesStore.getModuleRoute('support-portal', 'view-change', { params: { id: item.id } })
  )
}

const buildSearchQualification = () => {
  const changeTypeId = (changeTypeOptions.value.find((t) => t.text === 'Emergency') || {}).id
  switch (selectedSearch.value) {
    case 'all_changes':
      return []
    case 'all_open_changes':
      return [
        buildRelationalQualificationStructure(
          'statusId',
          'not_in',
          [closedStatusId.value],
          'long',
          'db'
        ),
      ]
    case 'all_emergency_changes':
      return [
        buildRelationalQualificationStructure('changeTypeId', 'in', [changeTypeId], 'long', 'db'),
      ]
    default:
      return []
  }
}

const getMyChanges = (limit, offset) => {
  let criterias
  criterias = buildFlatQualificationStructure(buildSearchQualification())
  return getMyChangesApi(criterias, limit, offset)
}

// Lifecycle
onMounted(async () => {
  fetchChangeTypes()
  // /cportal/asset/category is gated on asset/CI access and would reject this init (Bug 51015)
  await initTicketModule(Constants.CHANGE, true, { skipAssetLookups: true })
  if (!allowReqToAccessMyChanges.value) {
    router.replace({ name: '404' })
  }
})
</script>
