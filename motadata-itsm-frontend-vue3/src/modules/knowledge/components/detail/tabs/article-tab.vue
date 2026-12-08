<template>
  <!-- Reference article column is 860px wide, flush with the tab-bar gutter —
       the tab-content inset already provides the 24px, so no extra padding. -->
  <div class="kb-article">
    <!-- Print target: printElement() reads this node's innerHTML, so the id and
         print classes stay together (see printKb() in components/detail.vue). -->
    <div id="kb-display" class="printing-div">
      <div class="flex flex-col mb-2 printing-only print-margin">
        <h2 class="mb-0">{{ resource.name }}: {{ resource.subject }}</h2>
        <small class="flex items-center">
          {{ formatDateTime(resource.createdAt) }}
          ({{ formatTimeAgo(resource.createdAt) }})
        </small>
      </div>
      <MDivider class="printing-only" />
      <FlotoRichEditor class="print-margin" :model-value="resource.content" disabled />
    </div>

    <div v-if="showFeedback" class="my-2">
      <RegisterFeedback
        :feedback-given="resource.hasGivenFeedback"
        :feedback="resource.isHelpfulFeedback"
        @like="emit('like')"
        @dislike="emit('dislike')"
        @removed="emit('feedback-removed')"
      />
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import datetime from '@/filters/datetime'
import timeago from '@/filters/timeago'
import RegisterFeedback from '@/modules/knowledge/components/register-feedback.vue'

defineOptions({ name: 'KnowledgeArticleTab' })

const props = defineProps({
  resource: { type: Object, required: true },
  loggedIn: { type: Boolean, default: false },
  isApproval: { type: Boolean, default: false },
  // The portal reader renders its own feedback block below the article.
  hideFeedback: { type: Boolean, default: false },
})

const emit = defineEmits(['like', 'dislike', 'feedback-removed'])

const formatDateTime = (val) => datetime(val)
const formatTimeAgo = (val) => timeago(val)

// Same gate read.vue applied around RegisterFeedback.
const showFeedback = computed(
  () =>
    !props.hideFeedback &&
    props.resource.status === 'published' &&
    !props.resource.trashed &&
    props.loggedIn &&
    !props.isApproval
)
</script>

<style scoped>
/* Measured off the reference: the article body is capped at 860px even on a
   wide viewport, so long prose keeps a readable measure. */
.kb-article {
  max-width: 860px;
}

/* Reference prose: 13px on a 1.625 leading, #364658. The read-only editor
   otherwise inherits the shell's smaller body size. */
.kb-article :deep(.ProseMirror) {
  font-size: var(--text-body);
  line-height: 1.625;
  color: var(--detail-text);
}
</style>
