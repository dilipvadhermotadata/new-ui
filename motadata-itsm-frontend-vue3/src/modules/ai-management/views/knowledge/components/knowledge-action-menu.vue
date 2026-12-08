<template>
  <div class="relative">
    <MDropdown @click.stop>
      <template #trigger>
        <MButton variant="transparent" :shadow="false" shape="circle" :class="buttonClass">
          <MIcon name="ellipsis-v" size="md" />
        </MButton>
      </template>
      <template #menu>
        <MMenu>
          <MMenuItem v-if="showEdit && !isArchived" @click.stop="handleAction('edit')">
            <MIcon name="pencil" />
            {{ t('edit') }}
          </MMenuItem>

          <MMenuItem
            v-if="moduleName === 'ai_knowledgeset' && !isArchived"
            @click.stop="handleAction('move-to-folder')"
          >
            <MIcon name="move-folder" />
            {{ t('move_to_folder') }}
          </MMenuItem>

          <!-- <MMenuItem
            v-if="moduleName === 'ai_knowledgeset' && !isArchived"
            @click.stop="handleAction('sync-now')"
          >
            <MIcon name="sync" class="mr-2" />
            {{ t("sync_now") }}
          </MMenuItem> -->

          <MMenuItem v-if="!isArchived" @click.stop>
            <Archive
              :module-name="moduleName"
              :resource-name="item.name || item.title"
              :handle-archive-requests="handleArchiveRequest"
              @trigger="() => {}"
              @done="handleArchiveDone"
            />
          </MMenuItem>

          <MMenuItem v-if="isArchived" @click.stop>
            <Restore
              :module-name="moduleName"
              :resource-name="item.name || item.title"
              :handle-restore-items="handleRestore"
              @trigger="() => {}"
              @done="() => emit('restore', item)"
            />
          </MMenuItem>

          <MMenuItem v-if="shouldShowDelete" @click.stop>
            <Delete
              :module-name="moduleName"
              :resource-name="item.name || item.title"
              :handle-delete-items="handleDeleteRequest"
              @trigger="() => {}"
              @done="handleDeleteDone"
            />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import { useNotifications } from '@/composables/useNotifications'
import constants from '@/constants'
import Archive from '@/modules/ai-management/components/action-menu-items/Archive.vue'
import Restore from '@/modules/ai-management/components/action-menu-items/restore.vue'
import Delete from './action-menu-items/delete.vue'
import {
  deleteAiFolderApi,
  deleteAiKnowledgeSetApi,
  bulkRestoreApi,
} from '@/modules/ai-management/ai-management-api'

defineOptions({
  name: 'KnowledgeActionMenu',
})

const props = defineProps({
  moduleName: {
    type: String,
    default: constants.AI_AGENT,
  },
  item: {
    type: Object,
    required: true,
  },
  showEdit: {
    type: Boolean,
    default: true,
  },
  showPreview: {
    type: Boolean,
    default: false,
  },
  showClone: {
    type: Boolean,
    default: false,
  },
  showArchive: {
    type: Boolean,
    default: false,
  },
  showRestore: {
    type: Boolean,
    default: false,
  },
  showVersionHistory: {
    type: Boolean,
    default: false,
  },
  showDelete: {
    type: Boolean,
    default: true,
  },
  buttonClass: {
    type: String,
    default: '',
  },
  isArchived: {
    type: Boolean,
    default: false,
  },
})

const emit = defineEmits([
  'edit',
  'preview',
  'clone',
  'archive',
  'versionHistory',
  'delete',
  'view',
  'restore',
  'move-to-folder',
  'sync-now',
])

const { t } = useI18n()
const router = useRouter()
const modules = useModules()
const { errorNotification } = useNotifications()

const shouldShowDelete = computed(() => {
  return props.showDelete && props.isArchived
})

const handleAction = (action) => {
  if (action === 'edit' && props.item?.id) {
    if (props.moduleName === constants.AI_AGENT || props.moduleName === constants.AI_TEAM) {
      // Determine the correct route based on module type
      const routeName = props.moduleName === constants.AI_TEAM ? 'edit-team' : 'edit'
      router.push(
        modules.getModuleRoute('ai-studio', routeName, {
          params: { id: props.item.id },
        })
      )
    } else {
      // For Knowledge Folder/Collection, emit event to parent to handle drawer
      emit('edit', props.item)
    }
    return
  } else if (action === 'preview' && props.item?.id) {
    router.push(
      modules.getModuleRoute('ai-studio', 'view', {
        params: { id: props.item.id },
      })
    )
  }

  emit(action, props.item)
}

const handleRestore = async () => {
  if (!props.item?.id) {
    return Promise.resolve()
  }

  return bulkRestoreApi(props.moduleName, [props.item.id])
    .then(() => {
      emit('restore', props.item)
    })
    .catch((error) => {
      console.error(`Failed to restore ${props.moduleName}:`, error)
      errorNotification({
        message: t('error') || 'Error',
        description: error?.data?.message || error?.message || t('something_went_wrong'),
      })
      throw error
    })
}

const handleDeleteRequest = async () => {
  if (!props.item?.id) {
    return Promise.resolve()
  }

  const deleteApi =
    props.moduleName === constants.AI_KNOWLEDGE_SET_FOLDER
      ? deleteAiFolderApi
      : deleteAiKnowledgeSetApi

  return deleteApi(props.item.id, true).catch((error) => {
    console.error(`Failed to delete ${props.moduleName}:`, error)
    errorNotification({
      message: t('error') || 'Error',
      description: error?.data?.message || error?.message || t('something_went_wrong'),
    })
    throw error
  })
}

const handleDeleteDone = () => {
  emit('delete', props.item)
}

const handleArchiveRequest = async () => {
  if (!props.item?.id) {
    return Promise.resolve()
  }

  const deleteApi =
    props.moduleName === constants.AI_KNOWLEDGE_SET_FOLDER
      ? deleteAiFolderApi
      : deleteAiKnowledgeSetApi

  return deleteApi(props.item.id, false)
}

const handleArchiveDone = () => {
  emit('archive', props.item)
}
</script>
