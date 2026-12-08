<template>
  <MDrawer v-model:visible="drawerVisible" width="50%" :closable="true" @close="handleClose">
    <template v-slot:title>
      <span class="text-neutral font-semibold">
        {{ drawerTitle }}
      </span>
    </template>
    <template #trigger><span></span> </template>
    <FlotoFixedView>
      <!-- Fixed Configuration Section -->
      <div class="border rounded border-neutral-lighter mb-4 mx-4 mt-4">
        <h6 class="text-neutral bg-neutral-lightest-fade px-4 py-4 rounded-t">
          {{ t('current_configuration') }}
        </h6>
        <MRow :gutter="16" class="p-4">
          <MCol :span="12">
            <div class="mb-3">
              <label class="text-sm text-neutral-light mb-1 flex items-center gap-1">
                {{ t('max_chunk_length') }}
                <MTooltip>
                  <template #trigger>
                    <MIcon name="info-circle" class="text-primary" />
                  </template>
                  {{ t('max_chunk_length_help') }}
                </MTooltip>
              </label>
              <MInputNumber
                v-model:value="config.maxChunkLength"
                :min="1"
                :max="10000"
                :precision="0"
                class="w-full"
              />
            </div>
          </MCol>
          <MCol :span="12">
            <div class="mb-3">
              <label class="text-sm text-neutral-light mb-1 flex items-center gap-1">
                {{ t('max_chunk_overlap') }}
                <MTooltip>
                  <template #trigger>
                    <MIcon name="info-circle" class="text-primary" />
                  </template>
                  {{ t('max_chunk_overlap_help') }}
                </MTooltip>
              </label>
              <MInputNumber
                v-model:value="config.maxChunkOverlap"
                :min="0"
                :max="1000"
                :precision="0"
                class="w-full"
              />
            </div>
          </MCol>
        </MRow>
      </div>

      <!-- Scrollable Chunks Section -->
      <FlotoScrollView class="flex-1">
        <div v-if="!loading" class="space-y-4 px-4 pb-4">
          <div
            v-for="(chunk, index) in chunks"
            :key="index"
            class="border border-neutral-lighter bg-neutral-lightest-fade rounded-lg p-4"
          >
            <!-- Chunk Header -->
            <div class="flex items-center justify-between mb-3">
              <div class="flex items-center gap-2">
                <MIcon name="chunk" class="text-neutral-light" />
                <h6 class="mb-0 font-medium">{{ t('chunk') }} #{{ chunk.displayIndex }}</h6>
                <MTag :closable="false" variant="default" class="!py-0">
                  {{ t('chunk_length_info', { length: chunk.length }) }}
                </MTag>
              </div>
            </div>

            <!-- Chunk Content -->
            <div class="bg-neutral-lightest-fade rounded p-3 text-sm text-neutral">
              <p class="mb-0 whitespace-pre-wrap">{{ chunk.content }}</p>
            </div>

            <div class="border-t border-neutral-lighter mt-3 pt-2">
              <p class="text-xs text-neutral-light mb-0">---</p>
            </div>
          </div>
        </div>

        <!-- Initial Loading State -->
        <FlotoContentLoader v-if="loading" :loading="true"> </FlotoContentLoader>

        <!-- Empty State -->
        <div
          v-else-if="!loading && chunks.length === 0"
          class="flex flex-col items-center justify-center py-12"
        >
          <MIcon name="file-text" size="3x" class="text-neutral-light mb-3" />
          <p class="text-neutral-light">{{ t('no_chunks_available') }}</p>
        </div>
      </FlotoScrollView>
      <!-- Fixed Pagination Section -->
      <div
        v-if="shouldShowPagination(totalChunks)"
        class="flex justify-start px-4 py-3 border-t border-neutral-lighter"
      >
        <MPagination
          v-model="currentPage"
          :total="totalChunks"
          :page-size="pageSize"
          size="small"
          show-size-changer
          :hide-on-single-page="false"
          :show-total="
            (total, range) =>
              t('pagination_info', {
                from: range[0],
                to: range[1],
                total,
                item: t('chunks'),
              })
          "
          @change="handlePageChange"
          @show-size-change="handlePageSizeChange"
        />
      </div>
    </FlotoFixedView>

    <!-- Footer Actions -->
    <template #footer>
      <div class="flex justify-end gap-2">
        <MButton variant="default" @click="handleClose">
          {{ t('cancel') }}
        </MButton>
        <MButton variant="primary" @click="handleUpdate">
          {{ t('update') }}
        </MButton>
      </div>
    </template>
  </MDrawer>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import {
  getAiKnowledgeChunksApi,
  updateAiKnowledgeApi,
  getAiKnowledgeApi,
} from '@/modules/ai-management/ai-management-api'
import { shouldShowPagination } from '@utils/pagination'

defineOptions({
  name: 'ChunkPreviewDrawer',
})

const props = defineProps({
  visible: {
    type: Boolean,
    default: false,
  },
  pageData: {
    type: Object,
    default: () => ({}),
  },
})

const emit = defineEmits(['update:visible', 'update'])

const { t } = useI18n()

// State
const drawerVisible = computed({
  get: () => props.visible,
  set: (value) => emit('update:visible', value),
})

const config = ref({
  maxChunkLength: 1024,
  maxChunkOverlap: 50,
})

const chunks = ref([])
const loading = ref(false)
const totalChunks = ref(0)
const pageSize = ref(10)
const currentPage = ref(1)
const sourceData = ref({})

const drawerTitle = computed(() => {
  return `${t('chunk_preview')} (${totalChunks.value || 0})`
})

const populateConfig = (data) => {
  const targetData = data || props.pageData
  if (targetData?.aiKnowledgeSourceConfig?.chunkConfig) {
    const chunkConfig = targetData.aiKnowledgeSourceConfig.chunkConfig
    config.value.maxChunkLength = chunkConfig.size || 1024
    config.value.maxChunkOverlap = chunkConfig.overlap || 50
  }
}

const loadSourceData = async (id) => {
  try {
    const data = await getAiKnowledgeApi(id)
    sourceData.value = data
    populateConfig(data)
  } catch (error) {
    console.error('Failed to load source data:', error)
  }
}

// Watch for pageData changes to load chunks
watch(
  () => props.pageData,
  async (newData) => {
    if (newData && newData.id && props.visible) {
      await loadSourceData(newData.id)
      await resetAndLoadChunks(newData.id)
    }
  },
  { immediate: true, deep: true }
)

watch(
  () => props.visible,
  async (isVisible) => {
    if (isVisible && props.pageData?.id) {
      await loadSourceData(props.pageData.id)
      await resetAndLoadChunks(props.pageData.id)
    }
  }
)

const resetAndLoadChunks = async (id) => {
  currentPage.value = 1
  chunks.value = []
  totalChunks.value = 0
  await loadChunks(id)
}

const loadChunks = async (id) => {
  if (loading.value) return

  loading.value = true
  try {
    const offset = (currentPage.value - 1) * pageSize.value
    const data = await getAiKnowledgeChunksApi(id, pageSize.value, offset)
    const newChunks = (data.items || []).map((item) => ({
      displayIndex: item.index + 1,
      length: item.charCount,
      content: item.content,
    }))

    chunks.value = newChunks
    totalChunks.value = data.total
  } catch (error) {
    console.error('Failed to load chunks:', error)
  } finally {
    loading.value = false
  }
}

const handlePageChange = (page) => {
  currentPage.value = page
  loadChunks(props.pageData.id)
}

const handlePageSizeChange = (current, size) => {
  pageSize.value = size
  currentPage.value = 1
  loadChunks(props.pageData.id)
}

// Methods
const handleClose = () => {
  drawerVisible.value = false
}

const handleUpdate = async () => {
  try {
    await updateAiKnowledgeApi(props.pageData.id, {
      ...sourceData.value,
      ...props.pageData,
      ...config.value,
    })
    emit('update')
    handleClose()
  } catch (error) {
    console.error('Failed to update knowledge source:', error)
  }
}
</script>
