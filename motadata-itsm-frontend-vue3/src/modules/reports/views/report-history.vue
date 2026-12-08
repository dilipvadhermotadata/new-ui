<template>
  <FlotoFixedView>
    <FlotoScrollView class="h-full">
      <ReportExecutionLogList :fetch-fn="getReportHistory">
        <template #add-controls="{ refreshList }">
          <FlotoPageHeader
            :back-link="modulesStore.getModuleRoute('reports', '', { selectedModule: moduleName })"
            :use-divider="false"
            :title="`${t('report_history')}`"
          >
          </FlotoPageHeader>
          <MRow>
            <MCol class="mx-2">
              <FlotoSearchBar
                ref="searchBar"
                :allow-keywords="false"
                :allow-save-search="false"
                :persist-criteria="true"
                :persist-key="searchKey"
                :module-name="constants.REPORT_HISTORY"
                @change="applyCriteria($event, refreshList)"
              />
            </MCol>
          </MRow>
        </template>
      </ReportExecutionLogList>
    </FlotoScrollView>
  </FlotoFixedView>
</template>

<script setup>
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { usePersistedSearch } from '@/composables/usePersistedSearch'
import { getReportHistoryApi } from '../reports-api'
import { buildRelationalQualificationStructure } from '@data/qualification'
import { useAuthComputed } from '@state/auth/helpers'
import { useModulesStore } from '@/state/modulesStore'
import ReportExecutionLogList from '../components/report-execution-log-list.vue'
import constants from '@constants'

defineOptions({ name: 'ReportHistory' })

const { t } = useI18n()
const route = useRoute()
const modulesStore = useModulesStore()
const { ...authComputed } = useAuthComputed()

const moduleName = ref(route.query.selectedModule)
const id = ref(route.query.id)
// One history page per module / report (?selectedModule=&id=), each with its own search.
const searchKey = `${constants.REPORT_HISTORY}_${route.query.selectedModule}_${route.query.id || 'all'}`
const searchCriterias = ref(usePersistedSearch(constants.REPORT_HISTORY, { key: searchKey }))

function applyCriteria(searchCriteria, refreshList) {
  searchCriterias.value = searchCriteria
  refreshList()
}

function getReportHistory(limit, offset) {
  if (id.value) {
    const reportId = +id.value
    searchCriterias.value.quals.push(
      buildRelationalQualificationStructure('refId', 'in', [reportId], 'long', 'db')
    )
  }
  return getReportHistoryApi(moduleName.value, searchCriterias.value, limit, offset)
}
</script>
