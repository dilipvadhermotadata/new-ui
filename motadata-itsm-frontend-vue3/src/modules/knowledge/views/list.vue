<template>
  <FlotoFixedView class="mobile-tab-panel">
    <FlotoPageHeader :title="t('knowledge')" class="px-2" />
    <MRow class="mb-4 px-2" :gutter="8" type="flex" align="middle">
      <MCol class="flex-1 min-w-0">
        <FlotoSearchBar
          ref="searchBarRef"
          :module-name="constants.KNOWLEDGE"
          :allow-save-search="false"
          :persist-criteria="true"
          :search-bar-placeholder="t('search_bar_placeholder')"
          :exclude-search-params="excludeSearchParams"
        />
      </MCol>
      <MCol v-if="!isPortalLogin" class="flex-none!">
        <MDropdown :options="filterStatusOptions" @change="setFilterStatus">
          <template #trigger>
            <MButton id="kb-status-filter" variant="default" class="inline-flex items-center">
              {{ selectedStatusText }}
              <MIcon name="chevron-down" size="sm" />
            </MButton>
          </template>
        </MDropdown>
      </MCol>
      <MCol v-if="!isPortalLogin" class="flex-none!">
        <FlotoLink
          id="create-btn"
          as-button
          variant="primary"
          :to="{
            name: 'knowledge.create',
            state: {
              selectedFolder: currentFolder && currentFolder.isTrash ? undefined : currentFolder,
            },
          }"
        >
          {{ t('create') }}
        </FlotoLink>
      </MCol>
    </MRow>
    <MRow class="flex-1 min-h-0 master-in-box" :gutter="0">
      <MCol :size="12" :sm="3">
        <FolderSelector
          ref="folderSelectorRef"
          :value="currentFolder"
          :disabled="isPortalLogin"
          :hide-count="Boolean(effectiveSearchCriteria.length)"
          @change="setSelectedFolder"
        />
      </MCol>
      <MCol class="border-left flex flex-col h-100 px-4 min-h-0" :sm="9" :size="12">
        <FlotoScrollView class="flex-1 min-h-full w-full h-full">
          <Analytics v-if="showAnalytics" @keyword-selected="addKeyword" />
          <template v-else>
            <div class="flex flex-col h-full min-h-0">
              <FolderDetail
                v-if="(currentFolder || {}).id"
                :folder="currentFolder"
                @edit="editCurrentFolder"
              />
              <KBList
                :folder="currentFolder"
                :hidden-columns="hiddenColumns"
                :search-criteria="effectiveSearchCriteria"
              />
            </div>
          </template>
        </FlotoScrollView>
      </MCol>
    </MRow>
  </FlotoFixedView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { usePageComputed, usePageMethods } from '@/state/page/helpers'
import { transformSearchCriteriasForServer } from '@/data/search'
import { buildRelationalQualificationStructure } from '@/data/qualification'
import FolderSelector from '../components/folder/folder-selector.vue'
import Analytics from '../components/analytics.vue'
import FolderDetail from '../components/folder/folder-detail.vue'
import KBList from '../components/kb-list.vue'
import constants from '@/constants'
import { knowledgeGuestExcludeSearchParams } from '@/components/search/sources'

defineOptions({ name: 'KnowledgeList' })

const props = defineProps({
  preDefinedKeyword: { type: String, default: undefined },
  hiddenColumns: {
    type: Array,
    default() {
      return []
    },
  },
})

const { t, tc } = useI18n()
const { isPortalLogin, loggedIn } = useAuthComputed()
const { knowledgePageData, knowledgeSearchCriterias } = usePageComputed()
const { knowledgeSetPageData } = usePageMethods()

// Template refs
const searchBarRef = ref(null)
const folderSelectorRef = ref(null)

// Computed properties
const excludeSearchParams = computed(() =>
  isPortalLogin.value && !loggedIn.value ? knowledgeGuestExcludeSearchParams : []
)

const pageData = computed(() =>
  typeof knowledgePageData === 'function' ? knowledgePageData() : knowledgePageData.value
)

const currentFolder = computed(() => pageData.value?.selectedFolder)

const currentSearchCriteria = computed(() => {
  const c =
    typeof knowledgeSearchCriterias === 'function'
      ? knowledgeSearchCriterias()
      : knowledgeSearchCriterias.value
  if (c && c.length) {
    return transformSearchCriteriasForServer(constants.KNOWLEDGE, c).quals
  }
  return []
})

const filterStatus = computed(() => pageData.value?.filterStatus || 'all')
const filterStatusOptions = computed(() => [
  { key: 'all', text: t('all') },
  { key: 'published', text: tc('published') },
  { key: 'draft', text: tc('draft') },
])

const selectedStatusText = computed(
  () => filterStatusOptions.value.find((o) => o.key === filterStatus.value)?.text
)

const setFilterStatus = (option) => {
  knowledgeSetPageData({ ...pageData.value, filterStatus: option.key })
}

const effectiveSearchCriteria = computed(() => {
  if (filterStatus.value && filterStatus.value !== 'all') {
    return [
      ...currentSearchCriteria.value,
      buildRelationalQualificationStructure(
        'knowledge.kbStatus',
        'equal',
        filterStatus.value,
        'enum'
      ),
    ]
  }
  return currentSearchCriteria.value
})

const showAnalytics = computed(() => {
  if (
    !currentFolder.value &&
    (currentSearchCriteria.value || []).length === 0 &&
    filterStatus.value === 'all'
  ) {
    return true
  }
  return false
})

// Methods
const setSelectedFolder = (folder) => {
  const isSameFolder = currentFolder.value && currentFolder.value.id === folder.id
  knowledgeSetPageData({ ...pageData.value, selectedFolder: isSameFolder ? null : folder })
}

const editCurrentFolder = () => {
  folderSelectorRef.value?.editFolder(currentFolder.value)
}

const addKeyword = (k) => {
  searchBarRef.value?.addKeyword(k)
}

// Lifecycle
onMounted(() => {
  if (props.preDefinedKeyword) {
    addKeyword(props.preDefinedKeyword)
  }
})
</script>
