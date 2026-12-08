<template>
  <FlotoFixedView>
    <!-- Page Header -->
    <FlotoPageHeader use-divider isAdditionalInfoExpanded>
      <template #before-title>
        <MButton
          variant="transparent"
          shape="square"
          class="mr-2 w-4 h-4 !flex items-center justify-center"
          @click="goBack"
        >
          <MIcon name="chevron-left" />
        </MButton>
      </template>
      <template #title>
        <div class="min-w-0">
          <h4 class="mb-0">{{ collectionTitle }}</h4>
          <MTooltip v-if="collectionDescription">
            <template #trigger>
              <p class="text-neutral-light font-normal text-sm mb-0">
                {{ truncatedDescription }}
              </p>
            </template>
            {{ collectionDescription }}
          </MTooltip>
        </div>
      </template>
      <template #after-title>
        <div class="flex items-center gap-2">
          <MButton variant="default" class="!flex items-center" @click="handleAddArticle">
            <MIcon name="knowledge-article" />
            {{ t('add_article') }}
          </MButton>
          <MButton variant="default" class="!flex items-center" @click="handleAddWebsite">
            <MIcon name="globe" />
            {{ t('add_website') }}
          </MButton>
          <MButton variant="default" class="!flex items-center" @click="handleAddFiles">
            <MIcon name="conversation-note" />
            {{ t('add_files') }}
          </MButton>
        </div>
      </template>
    </FlotoPageHeader>

    <!-- Main Content -->
    <div class="flex-1 min-h-0 overflow-hidden">
      <MRow :gutter="16" class="h-full px-4 pb-4">
        <MCol :span="17" class="h-full mt-4">
          <FlotoScrollView class="h-full">
            <!-- Loading State -->
            <div v-if="loading" class="flex items-center justify-center py-12">
              <MIcon name="spinner" class="fa-spin text-primary" size="2xl" />
            </div>

            <!-- Knowledge Source Accordions -->
            <MCollapse
              v-else-if="hasAnyData"
              v-model:activeKey="activeAccordionKey"
              :bordered="false"
              class="size-large bg-neutral-lightest collapse-menu grey-header collapse-item"
              accordion
            >
              <!-- Article Accordion -->
              <MCollapsePanel v-if="articles.length > 0" key="article">
                <template #header>
                  <div class="flex items-center justify-between w-full py-2">
                    <div class="flex items-center gap-3">
                      <div
                        class="h-10 w-10 rounded-lg flex items-center justify-center bg-ai-collection-article-bg"
                      >
                        <MIcon name="knowledge-article" class="!text-purple-600" size="lg" />
                      </div>
                      <div>
                        <h6 class="mb-0 font-medium">
                          {{ t('article') }}
                        </h6>
                        <p class="text-neutral-light text-sm mb-0">
                          {{ t('knowledge_base_articles') }}
                        </p>
                      </div>
                    </div>
                  </div>
                </template>
                <ArticleTable
                  :articles="articles"
                  :show-actions="true"
                  @delete="handleDeleteArticle"
                />
              </MCollapsePanel>

              <!-- Files Accordion -->
              <MCollapsePanel v-if="files.length > 0" key="files">
                <template #header>
                  <div class="flex items-center justify-between w-full py-2">
                    <div class="flex items-center gap-3">
                      <div
                        class="h-10 w-10 rounded-lg flex items-center justify-center bg-ai-collection-files-bg"
                      >
                        <MIcon name="conversation-note" class="!text-secondary-red" size="lg" />
                      </div>
                      <div>
                        <h6 class="mb-0 font-medium">
                          {{ t('files') }}
                        </h6>
                        <p class="text-neutral-light text-sm mb-0">
                          {{ t('uploaded_documents_and_files') }}
                        </p>
                      </div>
                    </div>
                  </div>
                </template>
                <WebsiteTable
                  :pages="transformedFiles"
                  :show-actions="true"
                  :hide-status="false"
                  :hide-retry="true"
                  @edit="handleEditWebsitePage"
                  @delete="handleDeleteFile"
                />
              </MCollapsePanel>

              <!-- Website Accordions -->
              <template v-for="section in websiteSections" :key="section.key">
                <MCollapsePanel v-if="websites.length > 0" :key="section.key">
                  <template #header>
                    <div class="flex items-center justify-between w-full py-2">
                      <div class="flex items-center gap-3">
                        <div
                          class="h-10 w-10 rounded-lg flex items-center justify-center"
                          :class="[section.bgColor]"
                        >
                          <MIcon :name="section.icon" :class="[section.iconColor]" size="lg" />
                        </div>
                        <div>
                          <h6 class="mb-0 font-medium">
                            {{ t(section.label) }}
                          </h6>
                          <p class="text-neutral-light text-sm mb-0">
                            <a
                              v-if="isUrl(section.subtitle)"
                              :href="section.subtitle"
                              target="_blank"
                              rel="noopener noreferrer"
                              class="hover:underline"
                              @click.stop
                            >
                              {{ section.subtitle }}
                            </a>
                            <template v-else>
                              {{ section.subtitle }}
                            </template>
                          </p>
                        </div>
                      </div>
                      <div class="flex items-center gap-2" @click.stop>
                        <!-- Schedule info -->
                        <div
                          v-if="section.schedule"
                          class="cursor-pointer text-neutral-light hover:text-primary transition-colors mr-2"
                          @click.stop="handleScheduler(section)"
                          :title="section.schedule"
                        >
                          <MIcon name="calendar" />
                        </div>
                        <!-- Status tag -->
                        <MTooltip v-if="section.statusLabel">
                          <template #trigger>
                            <MTag
                              v-if="section.statusLabel"
                              :closable="false"
                              :variant="getStatusVariant(section.statusLabel)"
                              class="!py-1"
                            >
                              <span class="flex items-center gap-1.5">
                                {{ t(section.statusLabel) }}
                              </span>
                            </MTag>
                          </template>
                          {{ t(getStatusTooltip(section.statusLabel)) }}
                        </MTooltip>
                        <!-- Eye icon button for crawled status -->
                        <MTooltip v-if="section.statusLabel?.toLowerCase() === 'crawled'">
                          <template #trigger>
                            <MButton
                              variant="ghost"
                              class="!p-0"
                              @click.stop="handlePreviewCrawling(section, true)"
                            >
                              <MIcon name="eye" size="lg" />
                            </MButton>
                          </template>
                          {{ t('view_crawled_items') || 'View crawled items' }}
                        </MTooltip>
                        <!-- Retry button -->
                        <MButton
                          v-if="section.statusLabel?.toLowerCase() === 'failed'"
                          variant="ghost"
                          size="small"
                          @click.stop="handleRetry(section)"
                          class="small-icon-button"
                        >
                          <MIcon name="redo" size="sm" />
                        </MButton>
                        <!-- Action menu -->
                        <WebsiteActionMenu
                          v-if="section.hasActions"
                          :show-sync-now="section.statusLabel?.toLowerCase() === 'completed'"
                          @scheduler="handleScheduler(section)"
                          @sync="handleSyncNow(section)"
                          @preview="handlePreviewChunks(section)"
                          @delete="handleDeleteSource(section)"
                        />
                      </div>
                    </div>
                  </template>
                  <component
                    :is="section.component"
                    v-if="section.component"
                    v-bind="section.componentProps"
                  />
                </MCollapsePanel>
              </template>
            </MCollapse>

            <!-- No Data State -->
            <FlotoNoData v-else-if="!loading && !hasAnyData" />
          </FlotoScrollView>
        </MCol>

        <MCol :span="7" class="h-full border-l !pl-0 !pr-0 border-neutral-lightest">
          <FlotoScrollView class="h-full">
            <TestCollectionsPanel :dataset-id="route.params.id" class="h-full" />
          </FlotoScrollView>
        </MCol>
      </MRow>
    </div>
  </FlotoFixedView>

  <AddArticleDrawer
    v-model:visible="showAddArticleDrawer"
    :collection-id="route.params.id"
    :existing-articles="articles"
    source-type="kb"
    @refresh="loadCollectionData('kb')"
  />

  <WebsiteCrawlingModal
    v-model:visible="showWebsiteModal"
    :ai-knowledge-set-id="route.params.id"
    :ai-knowledge-source-id="selectedWebsiteId"
    :url="selectedWebsiteUrl"
    :initial-step="modalInitialStep"
    :hide-statistics="hideStatisticsModal"
    :refreshList="() => loadCollectionData('website')"
    @staged="handleWebsiteStaged"
    @finish="handleWebsiteAdded"
  />

  <AddFileModal
    v-model:visible="showFileModal"
    :collection-id="route.params.id"
    @refresh="loadCollectionData('floto_file')"
    @add="handleFilesAdded"
  />

  <ChunkPreviewDrawer
    v-model:visible="showChunkPreviewDrawer"
    :page-data="selectedPageForPreview"
  />

  <FlotoConfirmModal
    :open="showDeleteModal"
    :processing="isDeleting"
    prevent-auto-close-on-confirm
    @cancel="showDeleteModal = false"
    @confirm="confirmDeleteSource"
  >
    <template #icon>
      <MIcon name="trash-alt" class="w-full text-secondary-red" size="2xl" />
    </template>
    <template #message>
      {{
        t('confirm_delete', {
          resource: t('website'),
        })
      }}
    </template>
  </FlotoConfirmModal>

  <WebsiteCrawlingScheduleModal
    v-model:open="showSchedulerModal"
    v-model="scheduleData"
    :ai-knowledge-id="selectedWebsiteForSchedule?.id"
    :refreshList="refreshWebsiteSchedule"
    @save="handleScheduleSave"
  />
</template>

<script setup>
import { ref, computed, onMounted, markRaw } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import ArticleTable from './components/article-table.vue'
import WebsiteTable from './components/website-table.vue'
import WebsiteActionMenu from './components/website-action-menu.vue'
import TestCollectionsPanel from './components/test-collections-panel.vue'
import AddArticleDrawer from './components/add-article-drawer.vue'
import WebsiteCrawlingModal from './components/website-crawling/WebsiteCrawlingModal.vue'
import WebsiteCrawlingScheduleModal from './components/website-crawling/WebsiteCrawlingScheduleModal.vue'
import AddFileModal from './components/add-file-modal.vue'
import ChunkPreviewDrawer from './components/chunk-preview-drawer.vue'
import {
  getAiKnowledgeSetApi,
  getAiKnowledgeSourcesApi,
  recrawlAiKnowledgeApi,
  retryAiKnowledgeApi,
  deleteAiKnowledgeApi,
  bulkDeleteAiKnowledgeApi,
  getAiKnowledgeScheduleApi,
  removeKbArticlesFromAiKnowledgeApi,
} from '@/modules/ai-management/ai-management-api'
import {
  AI_KNOWLEDGE_STATUS_LABELS,
  getStatusVariant,
  getFormattedSchedule,
  isUrl,
  getStatusTooltip,
} from '@/modules/ai-management/utils'
import { formatDateTime } from '@/utils/date'
import { useRagCrawling } from './components/website-crawling/useRagCrawling'
import { transformFlotoSchedule } from '@/data/report'
import { searchKnowledgeApi } from '@/modules/knowledge/knowledge-api'
import { buildRelationalQualificationStructure } from '@/data/qualification'

defineOptions({
  name: 'CollectionElementView',
})

const route = useRoute()
const router = useRouter()
const { t } = useI18n()
const modules = useModules()
const { ragStateMap, startListening, subscribe } = useRagCrawling()

subscribe().catch((e) => {
  console.error('[CollectionElementView] rag subscribe failed:', e)
})

// State
const loading = ref(true)
const collectionTitle = ref('')
const collectionDescription = ref('')

const truncatedDescription = computed(() => {
  const d = collectionDescription.value || ''
  const limit = 150
  return d.length > limit ? d.slice(0, limit) + '...' : d
})
const activeAccordionKey = ref('')
const showAddArticleDrawer = ref(false)
const showWebsiteModal = ref(false)
const showFileModal = ref(false)
const showChunkPreviewDrawer = ref(false)
const selectedPageForPreview = ref({})
const modalInitialStep = ref(1)
const selectedWebsiteId = ref(null)
const selectedWebsiteUrl = ref('')
const showDeleteModal = ref(false)
const isDeleting = ref(false)
const selectedSectionToDelete = ref(null)
const hideStatisticsModal = ref(false)
const showSchedulerModal = ref(false)
const selectedWebsiteForSchedule = ref(null)
const scheduleData = ref({})

const websites = ref([])
const files = ref([])
const articles = ref([])

// Computed: Website sections
const websiteSections = computed(() => {
  const sections = []

  websites.value.forEach((site) => {
    const ragState = ragStateMap.value[site.id] || {}
    const socketStatus = ragState.crawledData?.status
    const normalizedSocketStatus =
      typeof socketStatus === 'string' ? socketStatus.toLowerCase() : null

    const isSocketRunning =
      normalizedSocketStatus &&
      ['crawling', 'chunking', 'embedding'].includes(normalizedSocketStatus)

    let statusLabel = site.lastAiKnowledgeProcessingStatus

    if (normalizedSocketStatus) {
      statusLabel = AI_KNOWLEDGE_STATUS_LABELS[normalizedSocketStatus] || statusLabel
    }

    let displayPages = site.pages || []
    if (isSocketRunning && ragState.pages?.length > 0) {
      displayPages = ragState.pages.map((url) => ({
        url,
        lastAiKnowledgeProcessingStatus: 'Crawling',
        lastSync: t('just_now'),
      }))
    }

    sections.push({
      key: site.key,
      id: site.id,
      icon: 'globe',
      label: site.label,
      subtitle: site.subtitle,
      iconColor: '!text-primary',
      bgColor: 'bg-ai-collection-website-bg',
      hasActions: true,
      schedule: getFormattedSchedule(site.schedule, t),
      component: markRaw(WebsiteTable),
      componentProps: {
        pages: displayPages,
        showActions: false,
        hideStatus: true,
      },
      statusLabel,
    })
  })

  return sections
})

// Computed: Check if any data is available
const hasAnyData = computed(() => {
  return articles.value.length > 0 || files.value.length > 0 || websites.value.length > 0
})

// Computed: Transformed files for display
const transformedFiles = computed(() => {
  return files.value.map((f) => {
    const ragState = ragStateMap.value[f.id] || {}
    const socketStatus = ragState.crawledData?.status
    const normalizedSocketStatus =
      typeof socketStatus === 'string' ? socketStatus.toLowerCase() : null

    // Determine status label (prioritize socket status)
    let statusLabel = f.lastAiKnowledgeProcessingStatus

    if (normalizedSocketStatus) {
      statusLabel = AI_KNOWLEDGE_STATUS_LABELS[normalizedSocketStatus] || statusLabel
    }

    return {
      ...f,
      url: f.realName || f.name,
      lastAiKnowledgeProcessingStatus: statusLabel,
      lastSync: formatDateTime(f.updatedTime, 'DD/MM/YYYY HH:mm'),
    }
  })
})

// Methods
const goBack = () => {
  router.back()
}

const handleAddArticle = () => {
  showAddArticleDrawer.value = true
}

const handleAddWebsite = () => {
  selectedWebsiteId.value = null
  selectedWebsiteUrl.value = ''
  modalInitialStep.value = 1
  showWebsiteModal.value = true
}

const handleWebsiteStaged = (source) => {
  const newWebsiteKey = `website_${source.id}`
  const config = source.aiKnowledgeSourceConfig || {}
  websites.value.unshift({
    id: source.id,
    key: newWebsiteKey,
    label: config.url ? config.url.replace(/^https?:\/\//, '').split('/')[0] : source.name,
    subtitle: config.url || source.url,
    isStaged: true,
    pages: [],
  })

  // Start listening for WebSocket status updates for this website
  startListening(source.id)

  // Open the new website accordion
  activeAccordionKey.value = newWebsiteKey
}

const handlePreviewCrawling = (section, fromStatus = false) => {
  selectedWebsiteId.value = section.id
  selectedWebsiteUrl.value = section.subtitle
  modalInitialStep.value = 2 // Open at Step 2
  hideStatisticsModal.value = fromStatus
  showWebsiteModal.value = true
}

const handleWebsiteAdded = ({ config, pages, sourceId }) => {
  const newWebsiteKey = `website_${sourceId || Date.now()}`
  loadCollectionData('website')

  // Open the new website accordion
  activeAccordionKey.value = newWebsiteKey
}

const handleAddFiles = () => {
  showFileModal.value = true
}

const handleFilesAdded = async (uploadedFiles) => {
  await loadCollectionData('floto_file')

  const newFiles = files.value.slice(-uploadedFiles.length)
  newFiles.forEach((file) => {
    if (file.id) {
      startListening(file.id)
    }
  })

  // Expand the files accordion
  activeAccordionKey.value = 'files'
}

const handleDeleteSource = (section) => {
  selectedSectionToDelete.value = section
  showDeleteModal.value = true
}

const confirmDeleteSource = async () => {
  if (!selectedSectionToDelete.value) return

  isDeleting.value = true
  try {
    await deleteAiKnowledgeApi(selectedSectionToDelete.value.id, true)
    // Refresh the specific list after deletion
    await loadCollectionData('website')
    showDeleteModal.value = false
  } catch (error) {
    console.error('Failed to delete source:', error)
  } finally {
    isDeleting.value = false
  }
}

const handleSyncNow = async (section) => {
  try {
    // Wait for SUBSCRIBED ack before firing the backend trigger so the
    // first crawling MESSAGE isn't dropped by an unregistered consumer.
    await startListening(section.id)

    // Optimistic update to show "Processing" immediately
    if (ragStateMap.value[section.id]) {
      ragStateMap.value[section.id].isCrawling = true
      ragStateMap.value[section.id].crawlingFinished = false
    } else {
      ragStateMap.value[section.id] = {
        isCrawling: true,
        crawlingFinished: false,
        pages: [],
        crawledData: {},
      }
    }

    await recrawlAiKnowledgeApi(section.id)
  } catch (error) {
    console.error('Failed to sync:', error)
    if (ragStateMap.value[section.id]) {
      ragStateMap.value[section.id].isCrawling = false
    }
  }
}

const handleRetry = async (section) => {
  try {
    await startListening(section.id)

    if (ragStateMap.value[section.id]) {
      ragStateMap.value[section.id].isCrawling = true
      ragStateMap.value[section.id].crawlingFinished = false
    } else {
      // Initialize if not exists
      ragStateMap.value[section.id] = {
        isCrawling: true,
        crawlingFinished: false,
        pages: [],
        crawledData: {},
      }
    }

    await retryAiKnowledgeApi(section.id)
  } catch (error) {
    console.error('Failed to retry:', error)
    // Revert optimistic update on failure
    if (ragStateMap.value[section.id]) {
      ragStateMap.value[section.id].isCrawling = false
    }
  }
}

const refreshWebsiteSchedule = async (websiteId) => {
  if (!websiteId) return
  try {
    const schedule = await getAiKnowledgeScheduleApi(websiteId)
    const index = websites.value.findIndex((site) => site.id === websiteId)
    if (index !== -1) {
      if (schedule && schedule.flotoSchedule) {
        websites.value[index].schedule = {
          ...transformFlotoSchedule(schedule),
          id: schedule.id,
        }
      } else {
        websites.value[index].schedule = null
      }
    }
  } catch (error) {
    console.error('Failed to refresh website schedule:', error)
  }
}

const handleScheduler = async (section) => {
  // Open the scheduler modal directly for existing website
  selectedWebsiteForSchedule.value = section

  // Try to fetch existing schedule data
  try {
    const existingSchedule = await getAiKnowledgeScheduleApi(section.id)
    if (existingSchedule && existingSchedule.flotoSchedule) {
      scheduleData.value = {
        ...transformFlotoSchedule(existingSchedule),
        id: existingSchedule.id,
      }
    } else {
      scheduleData.value = {}
    }
  } catch (error) {
    // No existing schedule, start with empty data
    scheduleData.value = {}
  }

  showSchedulerModal.value = true
}

const handleScheduleSave = async (schedule) => {
  showSchedulerModal.value = false
}

const handlePreviewChunks = (section) => {
  selectedWebsiteId.value = section.id
  selectedPageForPreview.value = { id: section.id, type: 'website' }
  showChunkPreviewDrawer.value = true
}

const handleDeleteFile = async (file) => {
  try {
    await bulkDeleteAiKnowledgeApi([file.id], true)
    await loadCollectionData('floto_file')
  } catch (error) {
    console.error('Failed to delete file:', error)
  }
}

const handleDeleteArticle = async (article) => {
  try {
    // Find the AI knowledge source that contains this article's kbId
    const kbRes = await getAiKnowledgeSourcesApi(route.params.id, 'kb')
    const sourceWithArticle = kbRes.items.find((item) => {
      const kbIds = item.aiKnowledgeSourceConfig?.kbIds || []
      return kbIds.includes(article.id)
    })

    if (sourceWithArticle) {
      // Use the bulk API to remove the KB article (sends array)
      await removeKbArticlesFromAiKnowledgeApi(sourceWithArticle.id, [article.id])
      await loadCollectionData('kb')
    }
  } catch (error) {
    console.error('Failed to delete article:', error)
  }
}

const handleEditWebsitePage = (page) => {
  selectedPageForPreview.value = {
    ...page,
    id: page.id || selectedWebsiteId.value,
  }
  showChunkPreviewDrawer.value = true
}

// Fetch articles based on kbIds from collection elements
const fetchArticlesForKbIds = async () => {
  // Extract all kbIds from articles.value (collection elements)
  const allKbIds = articles.value.reduce((acc, item) => {
    const kbIds = item.aiKnowledgeSourceConfig?.kbIds || []
    return [...acc, ...kbIds]
  }, [])

  if (allKbIds.length === 0) {
    articles.value = []
    return
  }

  try {
    // Build qualification for kbIds
    const qualification = [
      buildRelationalQualificationStructure('knowledge.id', 'in', allKbIds, 'long'),
    ]

    // Call the API to fetch knowledge articles
    const res = await searchKnowledgeApi({}, qualification, 1000, 0)

    // Transform the data to match the expected format
    articles.value = (res.items || []).map((article) => ({
      ...article,
      createdAt: article.createdTime,
    }))
  } catch (error) {
    console.error('Failed to fetch articles:', error)
    articles.value = []
  }
}

// Load collection data
const loadCollectionData = async (type = null) => {
  loading.value = true
  const collectionId = route.params.id

  try {
    if (!type) {
      const data = await getAiKnowledgeSetApi(collectionId)
      collectionTitle.value = data.name
      collectionDescription.value = data.description

      // Fetch All Knowledge Sources
      const [kbRes, fileRes, websiteRes] = await Promise.all([
        getAiKnowledgeSourcesApi(collectionId, 'kb'),
        getAiKnowledgeSourcesApi(collectionId, 'floto_file'),
        getAiKnowledgeSourcesApi(collectionId, 'website'),
      ])

      // Store collection elements temporarily
      const kbCollectionElements = kbRes.items
      articles.value = kbCollectionElements

      // Fetch actual knowledge articles based on kbIds
      await fetchArticlesForKbIds()

      files.value = fileRes.items
      websites.value = websiteRes.items
        .map((site) => {
          const config = site.aiKnowledgeSourceConfig || {}
          const pages = config.selectedPages || []
          return {
            key: `website_${site.id}`,
            id: site.id,
            label: config.url ? config.url.replace(/^https?:\/\//, '').split('/')[0] : site.name,
            subtitle: config.url || site.url,
            lastAiKnowledgeProcessingStatus: site.lastAiKnowledgeProcessingStatus,
            pages: pages.map((p) => ({
              url: p,
              lastAiKnowledgeProcessingStatus: 'Indexed',
              lastSync: formatDateTime(site.updatedTime),
            })),
            schedule: null, // Initial null, fetched later
            isStaged: site.inActive === true,
          }
        })
        .sort((a, b) => b.id - a.id) // Sort by id descending (newest first)

      // Fetch schedules for all websites
      await Promise.all(
        websites.value.map(async (site) => {
          try {
            const schedule = await getAiKnowledgeScheduleApi(site.id)
            if (schedule && schedule.flotoSchedule) {
              site.schedule = transformFlotoSchedule(schedule)
              // Also add id for update operations
              site.schedule.id = schedule.id
            } else {
              site.schedule = null
            }
          } catch (error) {
            site.schedule = null
          }
        })
      )
    } else if (type === 'kb') {
      const kbRes = await getAiKnowledgeSourcesApi(collectionId, 'kb')
      articles.value = kbRes.items
      // Fetch actual knowledge articles based on kbIds
      await fetchArticlesForKbIds()
    } else if (type === 'floto_file') {
      const fileRes = await getAiKnowledgeSourcesApi(collectionId, 'floto_file')
      files.value = fileRes.items
    } else if (type === 'website') {
      const websiteRes = await getAiKnowledgeSourcesApi(collectionId, 'website')
      websites.value = websiteRes.items
        .map((site) => {
          const config = site.aiKnowledgeSourceConfig || {}
          const pages = config.selectedPages || []
          return {
            key: `website_${site.id}`,
            id: site.id,
            label: config.url ? config.url.replace(/^https?:\/\//, '').split('/')[0] : site.name,
            subtitle: config.url || site.url,
            lastAiKnowledgeProcessingStatus: site.lastAiKnowledgeProcessingStatus,
            pages: pages.map((p) => ({
              url: p,
              lastAiKnowledgeProcessingStatus: 'Indexed',
              lastSync: formatDateTime(site.updatedTime, 'DD/MM/YYYY HH:mm'),
            })),
            schedule: config.schedulerEnabled ? 'every_day' : null,
            isStaged: site.inActive === true,
          }
        })
        .sort((a, b) => b.id - a.id) // Sort by id descending (newest first)
    }
  } catch (error) {
    console.error('Failed to load collection data:', error)
  } finally {
    loading.value = false
  }
}

// Lifecycle
onMounted(async () => {
  await loadCollectionData()
})
</script>
