<template>
  <FlotoContentLoader :loading="loading">
    <template v-if="kb">
      <!-- my-approval embeds this and supplies #actions / #comments; a full
           shell doesn't belong inside another detail page. -->
      <div v-if="isApproval" class="flex h-full flex-col">
        <FlotoPageHeader use-divider class="px-4" :title="kb.subject">
          <template #before-title>
            <span class="resource-name-pill">
              <MIcon name="knowledge" size="lg" /> {{ kb.name }}
            </span>
          </template>
          <template #title-append>
            <slot name="title-extra" />
          </template>
          <template #after-title>
            <slot name="actions"></slot>
          </template>
          <div class="my-2 flex">
            <MTag
              :closable="false"
              :confirmable="false"
              variant="neutral-lighter"
              class="cursor-text"
            >
              {{ t('approval_requester') }} :
              <FlotoUserDrawer :user-id="approval && approval.createdById" />
            </MTag>
          </div>
        </FlotoPageHeader>
        <FlotoScrollView>
          <MRow :gutter="0">
            <MCol :sm="8" :size="12">
              <ArticleTab :resource="kb" :logged-in="loggedIn" is-approval />
            </MCol>
            <MCol
              :sm="4"
              :size="12"
              class="border-neutral-lighter border-b-0 border-l border-r-0 border-t-0 border-solid"
            >
              <div class="px-2">
                <FlotoAttachment :model-value="kb.fileAttachments" disabled class="flex-col" />
              </div>
              <div class="my-4 px-4">
                <slot name="comments"></slot>
              </div>
            </MCol>
          </MRow>
        </FlotoScrollView>
      </div>

      <!-- Support portal: the reference's requester view is a centred reading
           column with no shell chrome, not the technician page with fields gated. -->
      <PortalArticle
        v-else-if="isPortalLogin"
        :resource="kb"
        :logged-in="loggedIn"
        :fetch-conversations="loggedIn ? fetchConversations : undefined"
        :review-count="reviewCount"
        :review-schedule="reviewSchedule"
        :render-key="tabRenderKey"
        @like="handleLikeArticle"
        @dislike="handleDisLikeArticle"
        @feedback-removed="handleFeedbackRemoved"
        @print="printKb"
        @refresh="refreshKb"
      />

      <!-- Technician page -->
      <DetailV2
        v-else
        :resource="kb"
        :module-name="moduleName"
        :disabled="disabled"
        :update-api="updateApi"
        :is-portal="isPortalLogin"
        :fetch-conversations="loggedIn ? fetchConversations : undefined"
        :review-count="reviewCount"
        :latest-review="latestReview"
        :allowed-tabs="allowedTabs"
        :active-tab-key="activeTabKey"
        :tab-component="tabComponent"
        :tab-component-props="tabComponentProps"
        :tab-render-key="tabRenderKey"
        @update:active-tab-key="activeTabKey = $event"
        @refresh="refreshKb"
        @edit="goToEdit"
      >
        <template #before-title>
          <FlotoBackButton
            v-if="isPage"
            :to="backLink || '/knowledge'"
            class="text-neutral-light mx-2"
          />
          <span v-else><slot /></span>
        </template>

        <template #actions>
          <!-- Print/Delete live in ⋮ and the feedback counts in the sidebar's
               Analytics card, as the reference has them. Nothing dropped. -->
          <MButton v-if="kb.status === 'draft'" :loading="processing" @click="publishKb">
            {{ t('publish') }}
          </MButton>

          <!-- Hidden from the portal, as read.vue's !isPortalLogin gate. -->
          <template v-if="!isPortalLogin">
            <KnowledgeReviewScheduler
              v-if="canManageReview && !kb.trashed && kb.status !== 'expired'"
              :key="renderReviewScheduler"
              :item="kb"
              :resource-id="kb.id"
              @refresh="refreshKb"
            />
            <RestoreBtn
              v-if="kb.canEdit && kb.trashed && kb.status !== 'expired'"
              @confirm="handleRestoreKb"
            />
            <ActionMenu
              :kb="kb"
              :module-name="moduleName"
              @approval-changed="refreshKb"
              @print="printKb"
              @delete="deleteKb"
            />
          </template>
          <!-- Portal keeps Print via the same menu, others gated off. -->
          <ActionMenu v-else :kb="kb" :module-name="moduleName" is-portal @print="printKb" />
        </template>

        <template #tab-content="{ activeTabKey: currentTab }">
          <ArticleTab
            v-if="currentTab === 'article'"
            :resource="kb"
            :logged-in="loggedIn"
            @like="handleLikeArticle"
            @dislike="handleDisLikeArticle"
            @feedback-removed="handleFeedbackRemoved"
          />
          <RelationContainer
            v-else-if="currentTab === 'relation'"
            :resource-id="kb.id"
            :resource="kb"
            :module-name="moduleName"
            :excluded-modules="[constants.KNOWLEDGE]"
            disabled
          />
          <!-- Same bindings ticket's shell gives it: `resource` is a required
               prop, and without update:total-count the tab badge keeps its
               mount-time count after an approval is added or removed in here. -->
          <ApprovalContainer
            v-else-if="currentTab === 'approval'"
            :module-name="moduleName"
            :resource-id="kb.id"
            :resource="kb"
            :disabled="kb.status === 'expired'"
            @refresh="refreshKb"
            @refresh-page="refreshKb"
            @update:total-count="approvalCount = $event"
          />
          <!-- 20 years stands in for "all time": KB articles outlive the 6-month
               default. Swap if audit-container gains an unbounded mode. -->
          <AuditContainer
            v-else-if="currentTab === 'audit_trail'"
            :resource-id="kb.id"
            :module-name="moduleName"
            :default-range-months="240"
          />
        </template>
      </DetailV2>
    </template>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@state/auth/helpers'
import { usePreferenceComputed } from '@state/preference/helpers'
import { useModulesStore } from '@/state/modulesStore'
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
import { useCachedUserName } from '@/composables/useCachedUserName'
import { getConversationsApi } from '@components/conversation/api'
import RelationContainer from '@components/relation/relation-container.vue'
import { getRelationCountApi } from '@components/relation/relation-api'
import { getResourceApprovalsApi } from '@components/approval/approval-api'
import ApprovalContainer from '@components/approval/approval-container.vue'
import AuditContainer from '@components/audit/audit-container.vue'
import { printElement } from '@utils/print'
import { getApprovalResourceDetailApi } from '@modules/my-approval/my-approval-api'
import {
  readKnowledgeApi,
  removeKnowledgeApi,
  registerKnowledgeFeedbackApi,
  removeKnowledgeFeedbackApi,
  getKnowledgeApi,
  restoreKnowledgeApi,
  updateKnowledgeApi,
  getKbReviewScheduleApi,
} from '../knowledge-api'
import ActionMenu from './action-menu.vue'
import RestoreBtn from './restore-btn.vue'
import KnowledgeReviewScheduler from './knowledge-review-scheduler.vue'
import DetailV2 from './detail/detail-v2.vue'
import PortalArticle from './detail/portal-article.vue'
import ArticleTab from './detail/tabs/article-tab.vue'
import constants from '@/constants'

defineOptions({ name: 'KnowledgeDetail' })

const props = defineProps({
  id: { type: Number, default: undefined },
  isApproval: { type: Boolean, default: false },
  approval: { type: Object, default: undefined },
  backLink: { type: Object, default: undefined },
  resourceId: { type: [String, Number], default: undefined },
  disabled: { type: Boolean, default: false },
  // false inside the split panel — that shell has its own close action.
  isPage: { type: Boolean, default: true },
})

const emit = defineEmits(['resource', 'delete'])

const route = useRoute()
const router = useRouter()
const { t, tc } = useI18n()
const { isPortalLogin, loggedIn, user } = useAuthComputed()
const { myAllowedModules } = usePreferenceComputed()
const modulesStore = useModulesStore()

const moduleName = constants.KNOWLEDGE

// Explicit id wins over the route: in the split panel there is no id in the
// URL at all (DetailPane passes resourceId), so route-first would 404.
const articleId = computed(() => props.id ?? props.resourceId ?? route.params.id)

const loading = ref(true)
const kb = ref(null)

// Labels the split-view tab and fills its hover card with author, folder and
// reads; without it the guard's id-only panel keeps its loading shimmer forever.
const authorName = useCachedUserName(() => kb.value?.owner)
function mapPanelTabInfo(r) {
  return {
    meta: {
      entries: [
        authorName.value && { key: 'author', label: authorName.value, user: true },
        r.folderName && { key: 'folder', prefix: tc('folder'), label: r.folderName },
        { key: 'reads', prefix: t('total_read'), label: String(r.totalRead ?? 0) },
      ].filter(Boolean),
    },
  }
}

usePanelTabInfo(moduleName, kb, mapPanelTabInfo)
const processing = ref(false)
const renderReviewScheduler = ref(1)
const activeTabKey = ref('article')
const relationCount = ref(undefined)
const approvalCount = ref(undefined)
const reviewCount = ref(undefined)
const latestReview = ref(undefined)
const reviewSchedule = ref(undefined)
const tabRenderKey = ref(0)

const canManageReview = computed(() =>
  myAllowedModules.value.includes('knowledge.can_manage_review')
)

// Relations / Approvals / Audit Trail carry technician-only data and are not
// part of the portal's article view.
const hasApproval = computed(() => {
  const status = kb.value?.approvalStatus
  return !!status && status !== 'pre_approved'
})

const allowedTabs = computed(() => {
  // Reference labels this "Article"; only a plural catalogue key exists.
  const tabs = [{ id: 'article', name: tc('article') }]
  if (isPortalLogin.value) return tabs
  // Both follow ticket: relations on the count, approvals on approvalStatus.
  if (relationCount.value > 0) {
    tabs.push({ id: 'relation', name: tc('relation', 2), count: relationCount.value })
  }
  if (hasApproval.value) {
    tabs.push({ id: 'approval', name: tc('approval', 2), count: approvalCount.value })
  }
  tabs.push({ id: 'audit_trail', name: tc('audit_trail') })
  return tabs
})

// A count falling to zero removes the tab the reader is on, leaving the shell
// with an activeTabKey no pane matches and an empty body.
watch(allowedTabs, (tabs) => {
  if (tabs.length && !tabs.some((t) => t.id === activeTabKey.value)) {
    activeTabKey.value = tabs[0].id
  }
})

// #tab-content renders the bodies; the shell's <component> is unused here.
const tabComponent = computed(() => null)
const tabComponentProps = computed(() => ({}))

const updateApi = (patch) => updateKnowledgeApi({ id: kb.value.id, ...patch })

const fetchConversations = (limit, offset, sortBy, filters) => {
  const quals = { ...filters, sortBy }
  if (isPortalLogin.value) {
    quals.createdById = user.value.id
  }
  return getConversationsApi(constants.KNOWLEDGE, kb.value.id, quals, limit, offset)
}

// Best-effort: a badge is chrome, so a failed count stays blank rather than
// blocking the page or raising a toast.
const loadCounts = () => {
  const id = kb.value?.id
  if (!id || !loggedIn.value) return

  // The portal's consumers are all reviewer-only, so a reader who cannot
  // review has nothing to fetch; the technician sidebar always needs it.
  if (!isPortalLogin.value || kb.value.ableToAddReview) {
    // Newest first: the summary card names who reviewed last.
    fetchConversations(1, 0, '-createdTime', {})
      .then((res) => {
        reviewCount.value = res?.total ?? res?.totalCount ?? (res?.items || []).length
        latestReview.value = (res?.items || [])[0]
      })
      .catch(() => {})

    // Banner subtitle. Not on the article payload; empty when none is set.
    getKbReviewScheduleApi(id)
      .then((schedule) => {
        reviewSchedule.value = schedule
      })
      .catch(() => {})
  }

  // The rest back only technician-side tabs.
  if (isPortalLogin.value) return

  getRelationCountApi(constants.KNOWLEDGE, id)
    .then((counts) => {
      relationCount.value = Object.values(counts || {}).reduce((sum, n) => sum + (n || 0), 0)
    })
    .catch(() => {})

  getResourceApprovalsApi(constants.KNOWLEDGE, id, 1, 0)
    .then((res) => {
      approvalCount.value = res?.total ?? res?.totalCount
    })
    .catch(() => {})
}

const refreshKb = () => {
  getKnowledgeApi(articleId.value).then((data) => {
    kb.value = data
    renderReviewScheduler.value++
    tabRenderKey.value++
    loadCounts()
  })
}

const getKnowledge = () => {
  if (props.isApproval) {
    getApprovalResourceDetailApi(constants.KNOWLEDGE, props.resourceId, isPortalLogin.value).then(
      (data) => {
        kb.value = data
        emit('resource', kb.value)
        loading.value = false
      }
    )
  } else {
    readKnowledgeApi(articleId.value, !loggedIn.value)
      .then((data) => {
        kb.value = data
        emit('resource', kb.value)
        loading.value = false
        loadCounts()
      })
      .catch(() => {
        router.replace({ name: '404' })
      })
  }
}

const deleteKb = () => {
  removeKnowledgeApi(kb.value.id).then(() => {
    emit('delete')
    router.push({ name: 'knowledge' })
  })
}

const publishKb = () => {
  processing.value = true
  updateKnowledgeApi({ status: 'published', id: kb.value.id })
    .then((data) => {
      kb.value = data
    })
    .finally(() => {
      processing.value = false
    })
}

const handleLikeArticle = () => {
  registerKnowledgeFeedbackApi(kb.value.id, true).then(refreshKb)
}

const handleDisLikeArticle = () => {
  registerKnowledgeFeedbackApi(kb.value.id, false).then(refreshKb)
}

const handleFeedbackRemoved = () => {
  removeKnowledgeFeedbackApi(kb.value.id).then(refreshKb)
}

const handleRestoreKb = (folderId) => {
  restoreKnowledgeApi(kb.value.id, folderId).then(refreshKb)
}

// #kb-display only exists while the Article tab is mounted; printElement reads
// innerHTML only, so a detached node prints identically.
const printKb = () => {
  const title = `${kb.value.name}: ${kb.value.subject}`
  let target = document.getElementById('kb-display')
  if (!target) {
    target = document.createElement('div')
    target.className = 'printing-div'
    target.innerHTML = `<div class="print-margin">${kb.value.content || ''}</div>`
  }
  printElement(target, false, window, title)
}

const goToEdit = () => {
  const to = modulesStore.getModuleRoute('knowledge', 'edit', { params: { id: kb.value.id } })
  if (to) router.push(to)
}

onMounted(() => {
  getKnowledge()
})

// Prev/next changes the id without remounting (route push reuses the
// component; navigatePanel walks a panel in place), so refetch on the id.
watch(articleId, (id, previous) => {
  if (id == null || id === previous) return
  loading.value = true
  getKnowledge()
})
</script>
