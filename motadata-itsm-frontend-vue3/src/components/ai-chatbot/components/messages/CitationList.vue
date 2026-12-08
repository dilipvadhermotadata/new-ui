<template>
  <div v-if="allCitations.length" class="mt-2 border-t border-[var(--neutral-lighter)] pt-2">
    <!-- Header / Toggle -->
    <div
      class="flex items-center gap-2 cursor-pointer select-none w-fit group px-2 py-1 -ml-2 rounded-md transition-colors hover:bg-[var(--neutral-lightest)]"
      @click="isExpanded = !isExpanded"
    >
      <!-- Icon Stack -->
      <div class="flex -space-x-1">
        <div
          v-for="(cite, index) in headerCitations"
          :key="index"
          class="relative w-3.5 h-3.5 rounded-full border border-[var(--nav-panel-bg)] bg-[var(--neutral-lightest)] flex items-center justify-center text-neutral-darker overflow-hidden"
          :style="{ zIndex: headerCitations.length - index }"
        >
          <img
            loading="lazy"
            v-if="cite.image"
            :src="cite.image"
            alt=""
            class="w-full h-full object-cover"
          />
          <MIcon v-else :name="cite.icon" size="xs" />
        </div>
      </div>

      <!-- Count Text -->
      <span
        class="text-[13px] font-medium text-neutral-darker group-hover:text-regular transition-colors"
      >
        {{ t('sources_count', { count: allCitations.length }) }}
      </span>

      <!-- Chevron -->
      <MIcon
        name="chevron-right"
        size="xs"
        class="text-neutral-darker transition-transform duration-200 group-hover:text-regular"
        :class="{ 'rotate-90': isExpanded }"
      />
    </div>

    <!-- Dropdown / Grouped List -->
    <div
      class="grid transition-all duration-200 ease-in-out"
      :class="isExpanded ? 'grid-rows-[1fr] opacity-100 mt-2' : 'grid-rows-[0fr] opacity-0'"
    >
      <div class="overflow-hidden">
        <div
          class="border border-[var(--neutral-lighter)] rounded-lg bg-[var(--nav-panel-bg)] shadow-sm overflow-hidden"
        >
          <template v-for="(section, sIdx) in citationSections" :key="section.key">
            <!-- Section Header -->
            <div
              class="flex items-center gap-1 px-2.5 py-1 mb-0.5"
              :class="{ 'border-t border-[var(--neutral-lighter)]': sIdx > 0 }"
            >
              <MIcon :name="section.icon" size="sm" class="text-neutral-darker" />
              <span class="text-[11px] font-semibold text-neutral-darker">
                {{ section.label }}
              </span>
            </div>

            <!-- Section Items -->
            <div
              v-for="cite in section.items"
              :key="cite.key"
              class="flex items-center gap-2 pl-5 pr-2.5 py-1 hover:bg-[var(--neutral-lightest)] cursor-pointer transition-colors group/item"
              @click="handleClick(cite)"
            >
              <!-- Icon — hidden for KB rows (section header + id pill already mark type) -->
              <div
                v-if="cite.type !== 'kb'"
                class="flex-shrink-0 w-3.5 h-3.5 rounded-full bg-[var(--neutral-lightest)] flex items-center justify-center text-[var(--neutral-dark)] group-hover/item:bg-[var(--white-regular)] transition-colors border border-[var(--neutral-lighter)] overflow-hidden"
              >
                <img
                  loading="lazy"
                  v-if="cite.image"
                  :src="cite.image"
                  alt=""
                  class="w-full h-full object-cover"
                />
                <MIcon v-else :name="cite.icon" size="xs" />
              </div>

              <!-- ID pill + subject (KB) / plain label -->
              <template v-if="cite.type === 'kb'">
                <span
                  class="resource-name-pill !mr-0 !px-2 !py-1.2 !text-[12px] !leading-tight flex-shrink-0 whitespace-nowrap"
                >
                  {{ cite.label }}
                </span>
                <span
                  v-if="cite.subject"
                  class="text-[11px] text-regular truncate flex-1 min-w-0"
                  :title="cite.subject"
                >
                  {{ cite.subject }}
                </span>
              </template>
              <span v-else class="text-[11px] text-regular truncate flex-1">
                {{ cite.label }}
              </span>

              <!-- External Link Icon -->
              <MIcon
                name="open"
                size="xs"
                class="opacity-0 group-hover/item:opacity-50 transition-opacity text-neutral-darker"
              />
            </div>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { token, isPortalLogin } from '@utils/auth'
import { useI18n } from '@/composables/useI18n'
import moment from 'moment'

defineOptions({
  name: 'CitationList',
})

const { t } = useI18n()

const props = defineProps({
  references: {
    type: Array,
    default: () => [],
  },
})

const isExpanded = ref(false)

/**
 * Flat list of all deduplicated citations (used for header count + icon stack)
 */
const allCitations = computed(() => {
  const seen = new Map()
  const results = []

  for (const refGroup of props.references) {
    for (const ref of refGroup.references || []) {
      const meta = ref.meta_data || {}
      const key = `${meta.entity_type}_${meta.entity_id}`

      if (seen.has(key)) continue
      seen.set(key, true)

      results.push(getCitationInfo(ref, meta))
    }
  }
  return results
})

/**
 * Citations grouped into sections: "Web Search" and "Knowledge Base"
 */
const citationSections = computed(() => {
  const webSearch = []
  const knowledge = []

  for (const cite of allCitations.value) {
    if (cite.section === 'web_search') {
      webSearch.push(cite)
    } else {
      knowledge.push(cite)
    }
  }

  const sections = []
  if (knowledge.length) {
    sections.push({
      key: 'knowledge',
      icon: 'lightbulb-on',
      label: t('knowledge_base'),
      items: knowledge,
    })
  }
  if (webSearch.length) {
    sections.push({
      key: 'web_search',
      icon: 'search',
      label: t('web_search'),
      items: webSearch,
    })
  }
  return sections
})

/**
 * Citations for the header stack (max 3)
 */
const headerCitations = computed(() => {
  return isExpanded.value ? allCitations.value : allCitations.value.slice(0, 3)
})

/**
 * Get display info for a citation based on source type
 */
function getCitationInfo(ref, meta) {
  const sourceType = meta.source_type?.toLowerCase()
  const entityType = meta.entity_type

  // FILE
  if (sourceType === 'floto_file') {
    const downloadPath = isPortalLogin()
      ? `/api/cportal/download/file/${meta.file_ref}?isViewOnly=true&mid=${token()}`
      : `/api/download/file/${meta.file_ref}?isViewOnly=true&mid=${token()}`

    return {
      key: `${entityType}_${meta.entity_id}`,
      section: 'knowledge',
      type: 'file',
      icon: getFileIcon(meta.file_name),
      label: meta.file_name || t('document'),
      action: {
        type: 'download',
        url: downloadPath,
      },
    }
  }

  // WEB_SEARCH (from live web search tool)
  if (entityType === 'WEB_SEARCH') {
    let image = null
    if (meta.source_url) {
      try {
        const urlObj = new URL(meta.source_url)
        image = `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(
          urlObj.origin
        )}&size=32`
      } catch (e) {
        // invalid url, ignore
      }
    }

    return {
      key: `${entityType}_${meta.entity_id}`,
      section: 'web_search',
      type: 'website',
      icon: 'globe',
      image,
      label: meta.page_title || truncateUrl(meta.source_url) || t('website'),
      action: { type: 'url', url: meta.source_url },
    }
  }

  // WEBSITE (from Knowledge Base indexed website)
  if (sourceType === 'website') {
    let image = null
    if (meta.source_url) {
      try {
        const urlObj = new URL(meta.source_url)
        image = `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(
          urlObj.origin
        )}&size=32`
      } catch (e) {
        // invalid url, ignore
      }
    }

    return {
      key: `${entityType}_${meta.entity_id}`,
      section: 'knowledge',
      type: 'website',
      icon: 'globe',
      image,
      label: meta.page_title || truncateUrl(meta.source_url) || t('website'),
      action: { type: 'url', url: meta.source_url },
    }
  }

  // KB ARTICLE (entity_type = 'knowledge' lowercase)
  if (entityType?.toLowerCase() === 'knowledge' || sourceType === 'kb') {
    const knowledgePath = isPortalLogin()
      ? `/support-portal/knowledge/${meta.entity_id}`
      : `/knowledge/${meta.entity_id}/read`

    // Show the KB display id as a pill and the subject as separate text.
    const baseLabel = ref.name || t('article_number', { number: meta.entity_id })

    return {
      key: `${entityType}_${meta.entity_id}`,
      section: 'knowledge',
      type: 'kb',
      icon: 'lightbulb-on',
      label: baseLabel,
      subject: meta.subject || '',
      action: { type: 'url', url: knowledgePath },
    }
  }

  // AI_KNOWLEDGE (files/websites from knowledge base)
  if (entityType === 'AI_KNOWLEDGE') {
    const label = meta.page_title || meta.file_name || ref.name || t('knowledge')
    return {
      key: `${entityType}_${meta.entity_id}`,
      section: 'knowledge',
      type: 'knowledge',
      icon: sourceType === 'website' ? 'globe' : 'file',
      label,
      action:
        sourceType === 'website' && meta.source_url ? { type: 'url', url: meta.source_url } : null,
    }
  }

  // Fallback
  return {
    key: `unknown_${meta.entity_id || moment().valueOf()}`,
    section: 'knowledge',
    type: 'unknown',
    icon: 'file',
    label: ref.name || t('source'),
    action: null,
  }
}

/**
 * Get icon for files - using 'file-alt' to match system pattern
 */
function getFileIcon(fileName) {
  return 'file-alt'
}

/**
 * Truncate URL for display
 */
function truncateUrl(url) {
  if (!url) return ''
  try {
    const parsed = new URL(url)
    return parsed.hostname + (parsed.pathname !== '/' ? parsed.pathname.substring(0, 30) : '')
  } catch {
    return url.substring(0, 40)
  }
}

/**
 * Handle citation click - all citations open in new tab
 */
function handleClick(cite) {
  if (cite.action?.url) {
    window.open(cite.action.url, '_blank')
  }
}
</script>
