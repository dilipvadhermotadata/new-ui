<template>
  <MCard
    class="relative h-full min-h-30 cursor-pointer pii-card knowledge-card"
    @click="handleCardClick"
  >
    <!-- Header Section -->
    <div class="flex items-center gap-3 mb-3">
      <!-- Agent Icon -->
      <div class="flex-shrink-0">
        <div class="h-10 w-10 bg-neutral-lightest rounded-lg flex items-center justify-center">
          <img
            loading="lazy"
            v-if="!avatarUrl.includes('null')"
            :src="avatarUrl"
            :alt="agent.name"
            class="object-cover w-full h-full rounded-lg"
          />
        </div>
      </div>

      <!-- Title and Right Side -->
      <div class="flex-1 min-w-0 flex items-center justify-between gap-2">
        <!-- Title -->

        <!-- max one line and after that ellipsis -->
        <MTooltip>
          <template #trigger>
            <h3 class="font-semibold text-base m-0 line-clamp-1">
              {{ agent.name }}
            </h3>
          </template>
          {{ agent.name }}
        </MTooltip>

        <!-- Status Tag and Menu -->
        <div class="flex items-center gap-2 flex-shrink-0">
          <MTag
            :closable="false"
            :variant="agent.versionStatus === 'published' ? 'success' : 'default'"
          >
            {{ t(agent.versionStatus) }}
          </MTag>

          <!-- Options Menu -->
          <AgentActionMenu
            :module-name="moduleName"
            :agent="agent"
            :show-preview="!agent.removed"
            :show-clone="!agent.removed"
            :show-archive="!agent.removed && agent.canDelete"
            :show-restore="agent.removed"
            :show-version-history="true"
            :show-delete="agent.removed && agent.canDelete"
            @edit="$emit('edit', $event)"
            @preview="$emit('preview', $event)"
            @clone="$emit('clone', $event)"
            @archive="$emit('archive', $event)"
            @restore="$emit('restore', $event)"
            @version-history="$emit('versionHistory', $event)"
            @delete="$emit('delete', $event)"
          />
        </div>
      </div>
    </div>

    <!-- <MTooltip>
      <template #trigger> -->
    <p class="text-neutral-lighter text-sm font-normal line-clamp-2">
      {{ truncatedDescription }}
    </p>
    <!-- </template>
      {{ agent?.description }}
    </MTooltip> -->
  </MCard>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { buildImageUrlFromRefFileName } from '@/data/attachment'
import AgentActionMenu from './agent-action-menu.vue'
import { buildSecureImageUrl } from '../ai-management-api'

defineOptions({
  name: 'AgentCard',
})

const props = defineProps({
  moduleName: {
    type: String,
    default: 'ai-agent',
  },
  agent: {
    type: Object,
    required: true,
    default: () => ({}),
  },
  isTeam: {
    type: Boolean,
    default: false,
  },
})

defineEmits(['edit', 'preview', 'clone', 'archive', 'restore', 'versionHistory', 'delete'])

const { t } = useI18n()
const modules = useModules()
const router = useRouter()

const editRoute = computed(() => {
  if (!props.agent?.id) return {}
  return modules.getModuleRoute('ai-studio', props.isTeam ? 'edit-team' : 'edit', {
    params: { id: props.agent.id },
  })
})

const handleCardClick = () => {
  if (props.agent.removed) return
  if (editRoute.value && Object.keys(editRoute.value).length > 0) {
    router.push(editRoute.value)
  }
}

const truncatedDescription = computed(() => {
  const d = props.agent?.description || '-'
  const limit = 220

  return d.length > limit ? d.slice(0, limit) + '...' : d
})

// Tags computation - show first 2 tags, then "+X" for remaining
const getAttachmentPreviewUrl = (attachment) => {
  if (!attachment) {
    return null
  }

  if (attachment.refFileName) {
    return buildSecureImageUrl(attachment.refFileName)
  }

  return null
}

const avatarUrl = computed(() => {
  const agent = props.agent || {}

  const attachmentPreview = getAttachmentPreviewUrl(agent.iconAttachment)
  if (attachmentPreview) {
    return attachmentPreview
  }

  const avatar = agent.avatar

  if (!avatar) {
    return null
  }

  if (typeof avatar === 'string') {
    if (avatar.startsWith('icon:')) {
      return null
    }
    return avatar
  }

  return getAttachmentPreviewUrl(avatar)
})

const tags = computed(() => {
  if (!props.agent.tags) return []
  return Array.isArray(props.agent.tags) ? props.agent.tags : []
})

const displayedTags = computed(() => {
  return tags.value.slice(0, 2)
})

const remainingTagsCount = computed(() => {
  return Math.max(0, tags.value.length - 2)
})

// Helper to get tag name (handles both string and object tags)
const getTagName = (tag) => {
  if (typeof tag === 'string') return tag
  return tag?.name || tag?.label || String(tag)
}
</script>
