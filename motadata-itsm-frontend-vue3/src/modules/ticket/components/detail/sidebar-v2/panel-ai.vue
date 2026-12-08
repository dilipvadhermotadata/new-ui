<template>
  <FlotoScrollView class="panel-ai h-full" suppress-x>
    <div class="sidebar-v2-panel-stack">
      <!-- SimilarityContainer is the full-page tab UI — CustomTabs over a
           selectable, searchable table with its own pagination — which does not
           fit a 394px card. This card is the reference's compact form: filter
           chips, three-line rows, one scroller. -->
      <SimilarTicketsCard
        v-if="showSimilarTickets"
        :resource-id="resourceId"
        :module-name="moduleName"
        :disabled="disabled"
        @relation-added="emit('relation-added', $event)"
      />

      <SidebarCard
        icon="lucide-lightbulb"
        :title="t('suggested_knowledge')"
        :count="suggestedKnowledge.length"
      >
        <FlotoContentLoader :loading="loadingKnowledge">
          <div v-if="suggestedKnowledge.length">
            <SuggestionRow
              v-for="kb in suggestedKnowledge"
              :key="kb.id"
              :pill="kb.name"
              :title="kb.subject"
              :status="knowledgeStatus(kb.status)"
              :author-id="kb.owner"
              @activate="openArticle(kb.id)"
            />
          </div>
          <DetailEmptyState
            v-else
            size="small"
            icon="lucide-lightbulb"
            :title="t('no_suggested_knowledge_yet')"
            :subtitle="t('no_suggested_knowledge_yet_subtitle')"
          />
        </FlotoContentLoader>

        <!-- The old detail's "View Knowledge" drawer, reused as-is: `disabled`
             makes it read-only (no selection, "Done" instead of Insert), and it
             brings its own Suggested/All picker, search and pagination. Same
             props as the support-portal header uses. -->
        <InsertKnowledge :resource="resource" disabled :title="t('view_knowledge')">
          <template #trigger="{ showDrawer }">
            <MButton variant="card-action" :shadow="false" class="mt-3" @click="showDrawer">
              <MIcon name="lucide-book-open" />
              {{ t('view_all_knowledge') }}
            </MButton>
          </template>
        </InsertKnowledge>
      </SidebarCard>
    </div>
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import InsertKnowledge from '@/components/conversation/insert-knowledge.vue'
import { relatedKnowledgeForCreateTicketApi } from '@/modules/knowledge/knowledge-api'
import { useAuthComputed } from '@/state/auth/helpers'
import { KnowledgeStatusOptions } from '@/utils/status'
import constants from '@/constants'
import moduleManager from '@/modules'
import { useI18n } from '@/composables/useI18n'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'
import SidebarCard from './sidebar-card.vue'
import SuggestionRow from './suggestion-row.vue'
import SimilarTicketsCard from './similar-tickets-card.vue'

defineOptions({ name: 'PanelAi' })

const props = defineProps({
  resource: { type: Object, default: () => ({}) },
  resourceId: { type: Number, required: true },
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  isSimilarityEnabled: { type: Boolean, default: false },
})

const emit = defineEmits(['relation-added'])

// The same three gates the old similarity tab used before it was commented out
// of detail.vue: service-catalog requests and releases have no similarity
// source, so the endpoint was never called for them.
const showSimilarTickets = computed(
  () =>
    props.isSimilarityEnabled &&
    props.moduleName !== constants.RELEASE &&
    !props.resource.serviceCatalogId
)

const router = useRouter()
const { t } = useI18n()
const { isPortalLogin } = useAuthComputed()

// ── Suggested Knowledge: reuses the same smart-suggest search this app
// already runs while composing a ticket (related-knowledge.vue), against
// THIS ticket's own subject/description — a real backend list, not dummy
// data. suggested-knowledge.vue (used in the reply composer) was NOT reused
// here: its own API call is commented out dead code (only ever resolves a
// single suggestedKbId from a rules-engine context, never a list), so it
// doesn't actually do what this card needs.
const suggestedKnowledge = ref([])
const loadingKnowledge = ref(true)

async function fetchSuggestedKnowledge() {
  if (!props.resource.subject && !props.resource.description) {
    loadingKnowledge.value = false
    return
  }
  loadingKnowledge.value = true
  try {
    const { items } = await relatedKnowledgeForCreateTicketApi(
      isPortalLogin.value,
      props.moduleName,
      {
        subjectText: props.resource.subject,
        descriptionText: props.resource.description,
      },
      0,
      5
    )
    suggestedKnowledge.value = items || []
  } catch (e) {
    suggestedKnowledge.value = []
  } finally {
    loadingKnowledge.value = false
  }
}

const knowledgeStatusOptions = KnowledgeStatusOptions()
const knowledgeStatus = (status) => knowledgeStatusOptions.find((s) => s.key === status)

function openArticle(id) {
  const route = moduleManager.getModuleRoute(
    isPortalLogin.value ? 'support-portal' : constants.KNOWLEDGE,
    'read',
    { params: { id } }
  )
  window.open(router.resolve(route).href, '_blank', 'noopener')
}

onMounted(fetchSuggestedKnowledge)
</script>
