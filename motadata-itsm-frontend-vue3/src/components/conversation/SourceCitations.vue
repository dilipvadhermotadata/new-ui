<template>
  <div v-if="processedCitations.length" class="mt-4 border-t border-neutral-lighter pt-2">
    <!-- Header / Toggle -->
    <div
      class="flex items-center gap-2 cursor-pointer select-none w-fit group px-2 py-1 rounded-md transition-colors hover:bg-neutral-lightest"
      @click="isExpanded = !isExpanded"
    >
      <!-- Icon Stack -->
      <div class="flex -space-x-1">
        <div
          v-for="(cite, index) in headerCitations"
          :key="index"
          class="relative w-3.5 h-3.5 rounded-full border border-[var(--nav-panel-bg)] bg-neutral-lightest flex items-center justify-center text-neutral-darker overflow-hidden"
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
        class="text-sm font-medium text-neutral-darker group-hover:text-regular transition-colors"
      >
        {{
          t('source_citation_length', {
            length: processedCitations.length,
          })
        }}
      </span>

      <!-- Chevron -->
      <MIcon
        name="lucide-chevron-right"
        size="xs"
        class="text-neutral-darker transition-transform duration-200 group-hover:text-regular"
        :class="{ 'rotate-90': isExpanded }"
      />
    </div>

    <!-- Dropdown / List -->
    <div
      class="grid transition-all duration-200 ease-in-out"
      :class="isExpanded ? 'grid-rows-[1fr] opacity-100 mt-2' : 'grid-rows-[0fr] opacity-0'"
    >
      <div class="overflow-hidden">
        <div
          class="border border-neutral-lighter rounded-lg bg-[var(--nav-panel-bg)] shadow-sm overflow-hidden max-h-60 overflow-y-auto"
        >
          <div
            v-for="cite in processedCitations"
            :key="cite.key"
            class="flex items-center gap-3 px-3 py-1.5 hover:bg-neutral-lightest cursor-pointer transition-colors group/item"
            @click="handleClick(cite)"
          >
            <!-- Leading icon (web only) — entity rows render the icon inside the id pill -->
            <div
              v-if="cite.type !== 'knowledge' && cite.type !== 'request'"
              class="flex-shrink-0 w-4 h-4 rounded-full bg-neutral-lightest flex items-center justify-center text-[var(--neutral-dark)] group-hover/item:bg-[var(--white-regular)] transition-colors border border-neutral-lighter overflow-hidden"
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

            <!-- ID pill (icon + id) + Subject (entity sources) / plain label (web) -->
            <div class="flex items-center gap-2 flex-1 min-w-0">
              <template v-if="cite.type === 'knowledge' || cite.type === 'request'">
                <span
                  class="resource-name-pill !mr-0 flex-shrink-0 inline-flex items-center gap-1 whitespace-nowrap"
                >
                  <MIcon :name="cite.icon" size="xs" />
                  {{ cite.label }}
                </span>
                <span
                  v-if="cite.subject"
                  class="text-[13px] text-regular truncate min-w-0"
                  :title="cite.subject"
                >
                  {{ cite.subject }}
                </span>
              </template>
              <span
                v-else
                class="text-[13px] text-regular truncate font-medium min-w-0"
                :title="cite.label"
              >
                {{ cite.label }}
              </span>
            </div>

            <!-- External Link Icon -->
            <MIcon
              name="lucide-external-link"
              size="xs"
              class="opacity-0 group-hover/item:opacity-50 transition-opacity text-neutral-darker"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import constants from '@/constants'

defineOptions({
  name: 'SourceCitations',
})

const props = defineProps({
  sources: {
    type: Array,
    default: () => [],
  },
})

const { t } = useI18n()
const router = useRouter()
const moduleManager = useModules()

const isExpanded = ref(false)

// Source type enum mapping
const SOURCE_TYPE = {
  KNOWLEDGE: 0,
  REQUEST: 1,
  WEB: 2,
}

/**
 * Process and deduplicate citations
 */
const processedCitations = computed(() => {
  const seen = new Map()
  const results = []

  for (const source of props.sources) {
    // Create unique key based on source type and entity
    const key = `${source.sourceType}_${source.entityId || source.url}`

    if (seen.has(key)) continue
    seen.set(key, true)

    const citationInfo = getCitationInfo(source)
    if (citationInfo) {
      results.push(citationInfo)
    }
  }

  return results
})

/**
 * Citations for the header stack (max 3)
 */
const headerCitations = computed(() => {
  return isExpanded.value ? processedCitations.value : processedCitations.value.slice(0, 3)
})

/**
 * Get display info for a citation based on source type
 */
function getCitationInfo(source) {
  const sourceType = source.sourceType?.toLowerCase()

  // WEB source
  if (sourceType === 'web' || source.sourceType === SOURCE_TYPE.WEB) {
    let image = null
    if (source.url) {
      try {
        const urlObj = new URL(source.url)
        image = `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(
          urlObj.origin
        )}&size=32`
      } catch (e) {
        // Invalid URL, ignore
      }
    }

    return {
      key: `web_${source.url}`,
      type: 'web',
      icon: 'globe',
      image,
      label: source.entityName || source.url || t('website'),
      url: source.url,
    }
  }

  // KNOWLEDGE source
  if (sourceType === constants.KNOWLEDGE || source.sourceType === SOURCE_TYPE.KNOWLEDGE) {
    let url = source.url
    if (!url) {
      const knowledgePath = moduleManager.getModuleRoute('knowledge', 'read', {
        params: { id: source.entityId },
      })
      url = router ? router.resolve(knowledgePath).href : ''
    }

    return {
      key: `knowledge_${source.entityId}`,
      type: 'knowledge',
      icon: 'lucide-lightbulb',
      label:
        source.entityName ||
        t('knowledge_item', {
          id: source.entityId,
        }),
      subject: source.subject || '',
      url,
    }
  }

  // REQUEST source
  if (sourceType === constants.REQUEST || source.sourceType === SOURCE_TYPE.REQUEST) {
    let url = source.url
    if (!url) {
      const requestPath = moduleManager.getModuleRoute('ticket', 'view', {
        params: { id: source.entityId, ticketType: constants.REQUEST },
      })
      url = router ? router.resolve(requestPath).href : ''
    }

    return {
      key: `request_${source.entityId}`,
      type: 'request',
      icon: 'lucide-ticket',
      // Dynamic entity ID - cannot be refactored to static key
      label:
        source.entityName ||
        `${t('request_item', {
          id: source.entityId,
        })}`,
      subject: source.subject || '',
      url,
    }
  }

  // Fallback
  return null
}

/**
 * Handle citation click - open in new tab or navigate
 */
function handleClick(cite) {
  if (cite.url) {
    // For web URLs, open in new tab
    if (cite.type === 'web') {
      window.open(cite.url, '_blank')
    } else {
      // For internal routes, navigate programmatically
      if (typeof cite.url === 'string') {
        window.open(cite.url, '_blank')
      } else {
        // If it's a route object, use router
        const router = moduleManager.router
        if (router) {
          const route = router.resolve(cite.url)
          window.open(route.href, '_blank')
        }
      }
    }
  }
}
</script>
