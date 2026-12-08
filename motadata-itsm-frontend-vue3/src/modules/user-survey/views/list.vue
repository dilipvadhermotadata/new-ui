<template>
  <div class="flex h-100 flex-col flex-1">
    <FlotoCrudContainer
      as-table
      :columns="columns"
      :default-item="defaultItem"
      :immediate="false"
      prepend-new-item
      :fetch-fn="getUserSurveys"
      :create-fn="createUserSurvey"
      :update-fn="updateUserSurvey"
      :show-no-data="false"
      class="h-100 resource-list-table-layout"
      form-width="50%"
      @items-received="handleNewItemsReceived"
    >
      <template v-slot:add-controls="{ create, refreshList }">
        <FlotoPageHeader :use-padding="false" class="px-2">
          <template v-slot:after-title>
            <MTooltip>
              <template v-slot:trigger>
                <MButton
                  variant="neutral-lighter"
                  shape="circle"
                  :shadow="false"
                  :aria-label="t('refresh')"
                  @click="refreshList"
                >
                  <MIcon name="sync" />
                </MButton>
              </template>
              {{ t('refresh') }}
            </MTooltip>
            <ColumnSelector
              :value="columns"
              class="mx-1"
              :column-order="orderedColumns"
              :available-columns="allAvailableColumns"
              @change="($event) => updateColumnPreferences($event, refreshList)"
            />
            <MButton v-if="canCreate" id="create-user-survey-btn" variant="primary" @click="create">
              {{ t('create_user_survey') }}
            </MButton>
          </template>
        </FlotoPageHeader>
        <MRow :gutter="0">
          <MCol class="!px-4 !flex !items-stretch">
            <slot name="search-selector" :refresh-list="refreshList">
              <FlotoSearchSelector
                :module-name="moduleName"
                allow-pin
                persist-search
                icon-name="list"
                trigger-class="dropdown-button mr-2 py-1.5!"
                @change="refreshList"
              />
            </slot>
            <div
              class="flex-1"
              :class="{
                invisible:
                  isSpamQualExist(currentSelectedSearch?.qualifications) ||
                  isArchivedQualExist(currentSelectedSearch?.qualifications),
              }"
            >
              <slot name="search" :refresh-list="refreshList">
                <FlotoSearchBar
                  :module-name="moduleName"
                  :persist-criteria="true"
                  :default-value="currentSelectedSearch?.qualifications"
                  @change="refreshList"
                />
              </slot>
            </div>
          </MCol>
        </MRow>
      </template>
      <template v-slot:form-header>
        {{ t('create_user_survey') }}
      </template>
      <template v-slot:form-items="{ item: userSurvey }">
        <UserSurveyForm :form-data="userSurvey" />
      </template>
      <template v-slot:form-actions="{ submit, cancel, item, processing }">
        <MButton id="create-btn" :loading="processing" @click="submit">
          {{ t('create') }}
        </MButton>
        <MButton id="cancel-btn" variant="default" @click="cancel">
          {{ t('cancel') }}
        </MButton>
      </template>
      <template v-slot:list-items="listSlotData">
        <div class="w-full flex flex-col flex-1 mt-2">
          <MRow class="min-h-0 flex-no-wrap flex-1" :gutter="0">
            <MCol v-bind="{ size: 0 }" class="flex flex-col overflow-hidden">
              <FlotoFixedView :no-height="listSlotData.items.length !== 0">
                <FlotoScrollView class="h-full">
                  <div
                    class="flex flex-col min-w-0 h-full"
                    :class="{
                      'flex-1 h-full': listSlotData.items.length === 0,
                    }"
                  >
                    <ActiveTechniciansProvider>
                      <ListTable
                        v-if="listSlotData.items.length >= 0"
                        :key="`${columns.length}`"
                        :shrink-table="false"
                        :selectable="false"
                        :resource-name="tc(moduleName)"
                        :columns="columns"
                        view="list"
                        show-no-data
                        v-bind="listSlotData"
                        @update="listSlotData.update"
                        @item-click="listSlotData.activateItem"
                      >
                        <template v-slot:row="rowSlotData">
                          <TableRow
                            :vendor-list="vendorList"
                            v-bind="rowSlotData"
                            :module-name="moduleName"
                          />
                        </template>
                      </ListTable>
                    </ActiveTechniciansProvider>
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
import { ref, computed, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import Constants from '@constants'
import Pick from 'lodash/pick'
import {
  transformSearchCriteriasForServer,
  isArchivedQualExist,
  isSpamQualExist,
} from '@/data/search'
import { usePageComputed, usePageMethods } from '@/state/page/helpers'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { useMspConfigComputed } from '@/state/msp-config/helpers'
import ColumnSelector from '@/components/crud/column-selector.vue'
import UserSurveyForm from '../components/user-survey-form.vue'
import ListTable from '@/components/table/list-table.vue'
import TableRow from '../components/list-table-row.vue'
import { getAvailableColumnsForTable } from '../helpers/table-columns'
import { searchUserSurveysApi, createApi, updateApi } from '../user-survey-api'
import ActiveTechniciansProvider from '@/components/providers/active-technicians-provider.vue'

defineOptions({ name: 'UserSurveyList' })

const { t, tc } = useI18n()
const router = useRouter()
const { getModuleRoute } = useModules()

const moduleName = Constants.USER_SURVEY
// Result unused: this page reads its search from the page store (its selector writes there too).
usePersistedSearch(moduleName, { savedSearches: true })
const defaultItem = { excludeTechnicians: true }

const pageComputed = usePageComputed()
const pageMethods = usePageMethods()
const { updateModulePreference } = usePreferenceMethods()
const { defaultListingColumns, defaultLayout, userPreferences, myAllowedModules } =
  usePreferenceComputed()
const { enableMsp } = useMspConfigComputed()

const columns = ref([])
const orderedColumns = ref([])
const allAvailableColumns = ref([])
const vendorList = ref([])

const canCreate = computed(() => {
  return myAllowedModules.value.indexOf('admin.user_survey_management') >= 0
})

const searchCriterias = computed(() => pageComputed[`${moduleName}SearchCriterias`]?.())

const currentSelectedSearch = computed(() => {
  const getter = pageComputed[`${moduleName}SelectedSearch`]
  return getter ? getter() : {}
})

function prepareAvailableColumns() {
  const availableColumns = Object.freeze(getAvailableColumnsForTable())
  if (enableMsp.value === false) {
    allAvailableColumns.value = availableColumns.filter((column) => column.key !== 'companyId')
  } else {
    allAvailableColumns.value = availableColumns
  }
}

function changeOrderedColumns() {
  orderedColumns.value = Object.freeze(defaultListingColumns.value(moduleName))
  columns.value = orderedColumns.value
    .map((key) => allAvailableColumns.value.find((c) => c.key === key))
    .filter(Boolean)
}

function getUserSurveys(...args) {
  return searchUserSurveysApi(
    transformSearchCriteriasForServer(moduleName, searchCriterias.value),
    ...args
  )
}

function createUserSurvey(data) {
  return createApi(data).then((response) => {
    router.push(
      getModuleRoute('user-survey', 'view', {
        params: { id: response.id },
      })
    )
  })
}

function updateUserSurvey(data) {
  return updateApi(data)
}

function updateColumnPreferences(value, refreshFn) {
  const cols = value.map((v) => v.key)
  updateModulePreference({
    moduleName,
    columns: cols,
  }).then(() => refreshFn())
}

function handleNewItemsReceived(items) {
  const setListIds = pageMethods[`${moduleName}SetListIds`]
  if (setListIds) {
    setListIds(items.map(({ id }) => id))
  }
}

watch(
  defaultListingColumns,
  () => {
    prepareAvailableColumns()
  },
  { immediate: true }
)

watch(
  userPreferences,
  () => {
    changeOrderedColumns()
  },
  { immediate: true }
)

prepareAvailableColumns()
</script>
