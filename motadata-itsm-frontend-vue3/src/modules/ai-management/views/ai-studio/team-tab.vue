<template>
  <div class="flex flex-col flex-1 min-h-0">
    <FlotoCrudContainer
      ref="crudContainerRef"
      :restore-through-refresh="false"
      :fetch-fn="fetchTeams"
      :update-fn="updateTeam"
      :delete-fn="deleteTeam"
      :create-fn="createTeam"
      :show-no-data="false"
      :immediate="true"
      :module-name="moduleName"
      :resource-name="tc(resourceTranslationKey, 2)"
      :page="currentPage"
      :skeleton="renderedMode === 'grid' ? 'card' : 'table'"
      class="h-100 resource-list-table-layout"
      @select-item="handleItemSelected"
      @pageChange="bulkUpdateErrors = null"
      @items-received="handleNewItemsReceived"
    >
      <template #add-controls="{ refreshList }">
        {{ storeRefreshList(refreshList) }}
        <div class="flex w-full gap-10 px-4">
          <div class="flex-1 flex gap-1 items-center">
            <div class="flex-1">
              <MInput
                v-model="searchTerm"
                class="search-box"
                :placeholder="t('search')"
                @enterKey="refreshList"
              >
                <template #prefix>
                  <MIcon name="search" />
                </template>
              </MInput>
            </div>

            <MTooltip>
              <template #trigger>
                <MButton
                  variant="default"
                  :shadow="false"
                  shape="square"
                  class="!flex items-center"
                  @click="viewMode = viewMode === 'grid' ? 'list' : 'grid'"
                >
                  <MIcon :name="viewMode === 'grid' ? 'listView' : 'card-view'" size="md" />
                </MButton>
              </template>
              {{ viewMode === 'grid' ? t('list_view') : t('card_view') }}
            </MTooltip>
          </div>

          <!-- Create Team button hidden per requirement
          <div class="flex items-center">
            <MButton variant="primary" @click="createTeam">
              {{ t('create_type', { type: tc(resourceTranslationKey) }) }}
            </MButton>
          </div>
          -->
        </div>
      </template>

      <template #form>
        <span />
      </template>

      <template #before-list>
        <MRow v-if="bulkUpdateErrors?.length" class="!px-4">
          <MCol>
            <MAlert type="error" banner>
              <b class="text-secondary-red text-underline mr-1" style="text-decoration: underline">
                {{ bulkUpdateErrors.length }}
              </b>
              {{
                t('bulk_update_error', {
                  resource: tc(resourceTranslationKey, bulkUpdateErrors.length),
                })
              }}
              <template #close-btn>
                <MIcon
                  class="opacity-75 md-text-regular"
                  name="times"
                  @click="bulkUpdateErrors = null"
                />
              </template>
            </MAlert>
          </MCol>
        </MRow>
      </template>

      <template #list-items="listSlotData">
        <div class="w-full flex flex-col flex-1 min-h-0">
          <template v-if="switchingView">
            <FlotoCardSkeleton v-if="viewMode === 'grid'" />
            <FlotoTableSkeleton v-else />
          </template>
          <FlotoScrollView v-else-if="renderedMode === 'grid'" class="flex-1">
            <MRow :gutter="[16, 16]" class="px-6 mt-6 !mx-0">
              <MCol v-for="team in listSlotData.items" :key="team.id" :span="8">
                <AgentCard
                  :module-name="moduleName"
                  is-team
                  :agent="team"
                  @edit="handleEditTeam($event, listSlotData.activateItem)"
                  @archive="handleArchiveTeam"
                  @restore="handleRestoreTeam"
                  @delete="handleDeleteTeam($event, listSlotData.remove)"
                />
              </MCol>
            </MRow>
          </FlotoScrollView>

          <div v-else class="w-full flex flex-col flex-1">
            <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
              <MCol v-bind="{ size: 0 }" class="flex flex-col overflow-hidden">
                <FlotoFixedView :no-height="listSlotData.items.length !== 0">
                  <FlotoScrollView>
                    <div
                      class="flex flex-col min-w-0"
                      :class="{ 'flex-1': listSlotData.items.length === 0 }"
                    >
                      <ListTable
                        v-if="listSlotData.items.length >= 0"
                        :key="`${columns.length}`"
                        :shrink-table="true"
                        :resource-name="tc(resourceTranslationKey, 2)"
                        :columns="columns"
                        view="list"
                        show-no-data
                        v-bind="listSlotData"
                        @update="listSlotData.update"
                        @item-click="listSlotData.activateItem"
                      >
                        <template #row="rowSlotData">
                          <TableRow
                            v-bind="rowSlotData"
                            :module-name="moduleName"
                            :remove="rowSlotData.remove"
                            @archive="handleArchiveTeam"
                            @restore="handleRestoreTeam"
                          />
                        </template>
                      </ListTable>
                    </div>
                  </FlotoScrollView>
                </FlotoFixedView>
              </MCol>
            </MRow>
          </div>

          <div
            v-if="listSlotData.items.length === 0"
            class="flex items-center justify-center flex-1 px-4"
          >
            <FlotoNoData :size="listSlotData.messageSize" />
          </div>
        </div>
      </template>
    </FlotoCrudContainer>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useDeferredViewMode } from '@/composables/useDeferredViewMode'
import { restoredPageFrom } from '@utils/restored-page'
import { useModules } from '@/composables/useModules'
import { usePageComputed, usePageMethods } from '@/state/page/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { buildFlatQualificationStructure, buildNameFilterQuery } from '@/data/qualification'
import Constants from '@/constants'
import { getAgentsListApi, updateAiModelApi, deleteAiModelApi } from '../../ai-management-api'
import { getAvailableColumnsForTable } from '../../helpers/table-columns'
import ListTable from '@/components/table/list-table.vue'
import TableRow from '../../components/list-table-row.vue'
import AgentCard from '../../components/agent-card.vue'

defineOptions({
  name: 'AiStudioTeamTab',
})

const props = defineProps({
  searchTitle: { type: String, default: null },
  dashboardModuleName: { type: String, default: null },
  defaultQualifications: { type: Object, default: null },
  backLink: { type: Object, default: undefined },
})

const router = useRouter()
const { t, tc } = useI18n()
const modules = useModules()

const pageComputed = usePageComputed()
const pageMethods = usePageMethods()
const prefComputed = usePreferenceComputed()
const prefMethods = usePreferenceMethods()

const viewMode = ref('grid')
const { renderedMode, switchingView } = useDeferredViewMode(viewMode)
const currentPage = ref(1)
const bulkUpdateErrors = ref(null)
const crudContainerRef = ref(null)
const refreshListFn = ref(null)
const columns = ref([])
const orderedColumns = ref([])
const allAvailableColumns = ref([])
const searchTerm = ref('')

const resourceTranslationKey = 'teams'

const moduleName = computed(() => Constants.AI_TEAM)
const exactModuleName = computed(() => moduleName.value)

const aiModelPageData = computed(() => {
  const key = `${exactModuleName.value}PageData`
  const getter = pageComputed[key]
  return getter ? getter() || {} : {}
})

currentPage.value = restoredPageFrom(aiModelPageData.value)

const fetchTeams = (limit, offset) => {
  const term = (searchTerm.value || '').trim()
  const qualDetails = term ? buildFlatQualificationStructure([buildNameFilterQuery(term)]) : {}

  return getAgentsListApi(Constants.AI_TEAM, qualDetails, limit, offset).then((data) => {
    const current = offset / limit + 1
    const setterKey = `${exactModuleName.value}SetPageData`
    const setter = pageMethods[setterKey]
    if (setter) {
      setter({ current })
    }
    return data
  })
}

const createTeam = () => {
  router.push(
    modules.getModuleRoute('ai-studio', 'create-team', {
      query: { moduleName: Constants.AI_TEAM },
    })
  )
}

const updateTeam = (data) => {
  return updateAiModelApi(data.id, data, {
    moduleName: Constants.AI_TEAM,
    resourceKey: resourceTranslationKey,
  })
}

const deleteTeam = ({ id }) => {
  return deleteAiModelApi(Constants.AI_TEAM, [id])
}

const handleItemSelected = () => {}

const handleNewItemsReceived = (items) => {
  setItemIds(items.map(({ id }) => id))
}

const setItemIds = (ids) => {
  const key = `${exactModuleName.value}SetListIds`
  const setter = pageMethods[key]
  if (setter) setter(ids)
}

const handleEditTeam = (team, activateItem) => {
  if (activateItem) {
    activateItem(team)
  }
  router.push(
    modules.getModuleRoute('ai-studio', 'edit-team', {
      params: { id: team.id },
      query: { moduleName: Constants.AI_TEAM },
    })
  )
}

const handleDeleteTeam = () => {
  if (refreshListFn.value) {
    refreshListFn.value()
  }
}

const storeRefreshList = (refreshList) => {
  refreshListFn.value = refreshList
  return ''
}

const handleArchiveTeam = () => {
  // Archive is handled in agent-action-menu, just refresh the list
  if (refreshListFn.value) {
    refreshListFn.value()
  }
}

const handleRestoreTeam = () => {
  // Restore is handled in agent-action-menu, just refresh the list
  if (refreshListFn.value) {
    refreshListFn.value()
  }
}

const prepareAvailableColumns = () => {
  allAvailableColumns.value = Object.freeze(getAvailableColumnsForTable())
}

const changeOrderedColumns = () => {
  const defaultListingColumns = prefComputed.defaultListingColumns
  const listing =
    typeof defaultListingColumns === 'function'
      ? defaultListingColumns(moduleName.value)
      : defaultListingColumns.value(moduleName.value)

  if (!listing || listing.length === 0) {
    const defaultColumns = allAvailableColumns.value
      .filter((c) => c.default === true)
      .sort((a, b) => (a.order || 0) - (b.order || 0))
    orderedColumns.value = Object.freeze(defaultColumns.map((c) => c.key))
    columns.value = Object.freeze(defaultColumns)
  } else {
    orderedColumns.value = Object.freeze(listing)
    columns.value = orderedColumns.value
      .map((key) => allAvailableColumns.value.find((c) => c.key === key))
      .filter(Boolean)
  }
}

onMounted(async () => {
  const nameForFetch = exactModuleName.value
  const fetchKey = `fetch${nameForFetch.charAt(0).toUpperCase() + nameForFetch.slice(1)}Page`
  const fetchFn = pageMethods[fetchKey]

  if (fetchFn) {
    await fetchFn()
  }

  prepareAvailableColumns()
  changeOrderedColumns()
})

watch(
  () => prefComputed.preferences.value,
  () => {
    changeOrderedColumns()
  },
  { immediate: true }
)
</script>

<style scoped>
.agent-card {
  min-height: 280px;
}

.agent-list-item {
  min-height: 100px;
}
</style>
