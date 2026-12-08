<template>
  <div class="step-3-index h-full flex flex-col">
    <!-- Summary Cards -->
    <div v-if="!hideStatistics" class="mb-4">
      <h6 class="text-sm font-medium mb-2">{{ t('crawl_summary') }}</h6>
      <MRow :gutter="16">
        <MCol :span="8">
          <div class="bg-blue-50 rounded-lg p-3 text-center">
            <div class="text-2xl font-bold text-blue-600">
              {{ pagesList.length }}
            </div>
            <div class="text-sm">{{ t('pages_found') }}</div>
          </div>
        </MCol>
        <MCol :span="8">
          <div class="bg-purple-50 rounded-lg p-3 text-center">
            <div class="text-2xl font-bold text-purple-600">
              <template v-if="loading && pagesList.length === 0">
                <MIcon name="spinner" class="animate-spin" />
              </template>
              <template v-else>{{ duration }}</template>
            </div>
            <div class="text-sm">{{ t('duration') }}</div>
          </div>
        </MCol>
        <MCol :span="8">
          <div class="bg-orange-50 rounded-lg p-3 text-center">
            <div class="text-md font-bold text-orange-600">
              <template v-if="loading && pagesList.length === 0">
                <MIcon name="spinner" class="animate-spin" />
              </template>
              <template v-else>
                <span class="">{{ t(discoveryMethod) }}</span>
              </template>
            </div>
            <div class="text-sm">
              {{ t('discovery_method') }}
            </div>
          </div>
        </MCol>
      </MRow>
    </div>

    <!-- Page Selection List -->
    <div class="flex-1 border border-neutral-lighter rounded-lg overflow-hidden flex flex-col">
      <div
        class="p-3 bg-neutral-lightest border-b border-neutral-lighter flex justify-between items-center"
      >
        <div>
          <span class="font-medium">{{ t('select_pages') }}</span>
          <p class="text-xs text-neutral-light mb-0">
            {{
              t('pages_selected_summary', {
                count: selectedCount,
                total: pagesList.length,
              })
            }}
          </p>
        </div>
        <div class="flex items-center gap-2">
          <MCheckbox
            :checked="isAllSelected"
            :indeterminate="isIndeterminate"
            @update:checked="toggleAll"
          />
          <span class="text-sm">{{ t('select_all') }}</span>
        </div>
      </div>

      <div
        class="overflow-y-auto flex-1 p-0 custom-scrollbar relative"
        style="min-height: 200px; max-height: 300px"
      >
        <div
          v-if="loading && pagesList.length === 0"
          class="absolute inset-0 flex items-center justify-center bg-white/50 z-10"
        >
          <div class="text-center">
            <MIcon name="spinner" class="animate-spin text-primary mb-2" size="xl" />
            <p class="text-neutral-light text-sm">
              {{ t('crawling_in_progress', 'Crawling in progress...') }}
            </p>
          </div>
        </div>

        <div
          v-for="page in pagesList"
          :key="page.url"
          class="flex items-center p-3 border-b border-neutral-lighter last:border-0 hover:bg-neutral-lightest"
        >
          <MCheckbox
            :checked="selected.has(page.url)"
            @update:checked="(val) => togglePage(page.url, val)"
          />
          <div class="ml-3 flex-1 min-w-0">
            <div class="font-medium text-sm truncate" :title="page.title">
              {{ page.title }}
            </div>
            <a :href="page.url" target="_blank" class="text-xs truncate flex items-center gap-1">
              {{ page.url }} <MIcon name="external-link" size="sm" />
            </a>
          </div>
        </div>

        <div v-if="!loading && pagesList.length === 0" class="p-8 text-center text-neutral-light">
          {{ t('no_pages_found') }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'

const { t } = useI18n()
const props = defineProps({
  crawledData: Object,
  pages: {
    type: Array,
    default: () => [],
  },
  loading: Boolean,
  hideStatistics: Boolean,
})
const emit = defineEmits(['update:selection'])

// Using pages from props instead of mock
const pagesList = computed(() => {
  return props.pages.map((page) => {
    let url = ''
    let path = ''

    if (typeof page === 'string') {
      url = page
      path = page.replace(/^https?:\/\/[^/]+/, '') || '/'
    } else {
      url = page.url || ''
      path = page.path || (url ? url.replace(/^https?:\/\/[^/]+/, '') : '') || '/'
    }

    return {
      url,
      path,
      title: path, // Use path as title which is derived from URL
    }
  })
})

const selected = ref(new Set())

const selectedCount = computed(() => selected.value.size)
const isAllSelected = computed(
  () => selected.value.size === pagesList.value.length && pagesList.value.length > 0
)
const isIndeterminate = computed(
  () => selected.value.size > 0 && selected.value.size < pagesList.value.length
)

const duration = computed(() => {
  if (!props.crawledData?.metadata?.crawl_duration_ms) return '0s'
  return `${(props.crawledData.metadata.crawl_duration_ms / 1000).toFixed(1)}s`
})

const discoveryMethod = computed(() => {
  return props.crawledData?.metadata?.discovery_method || '-'
})

const togglePage = (url, checked) => {
  if (checked) selected.value.add(url)
  else selected.value.delete(url)
  emit('update:selection', Array.from(selected.value))
}

const toggleAll = (checked) => {
  if (checked) {
    pagesList.value.forEach((p) => selected.value.add(p.url))
  } else {
    selected.value.clear()
  }
  emit('update:selection', Array.from(selected.value))
}

defineExpose({
  selectedCount,
})
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: var(--scrollbar-track);
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: var(--scrollbar-thumb);
  border-radius: 3px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: var(--scrollbar-thumb-hover);
}
</style>
