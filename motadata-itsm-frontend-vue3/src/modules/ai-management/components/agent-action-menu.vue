<template>
  <!-- Inline mode: all actions as icon buttons (for list/table rows) -->
  <div v-if="mode === 'inline'" class="flex justify-center">
    <div class="flex justify-start items-center min-w-24" @click.stop>
      <MTooltip v-if="showEdit && !showRestore">
        <template #trigger>
          <MButton
            variant="transparent"
            :shadow="false"
            class="small-icon-button cursor-pointer"
            @click="handleAction('edit')"
          >
            <MIcon name="pencil" size="lg" />
          </MButton>
        </template>
        {{ t('edit') }}
      </MTooltip>
      <MTooltip v-if="showPreview">
        <template #trigger>
          <MButton
            variant="transparent"
            :shadow="false"
            class="small-icon-button cursor-pointer"
            @click="handleAction('preview')"
          >
            <MIcon name="eye" size="lg" />
          </MButton>
        </template>
        {{ t('preview') }}
      </MTooltip>
      <!-- Clone agent hidden per requirement
      <Clone
        v-if="showClone"
        icon-only
        :module-name="moduleName"
        :handle-clone-request="handleCloneRequest"
        @trigger="() => {}"
        @done="handleCloneDone"
      />
      -->
      <Archive
        v-if="showArchive"
        icon-only
        :module-name="moduleName"
        :resource-name="agent.name || agent.title"
        :handle-archive-requests="handleArchiveRequest"
        @trigger="() => {}"
        @done="handleArchiveDone"
      />
      <Restore
        v-if="showRestore"
        icon-only
        :module-name="moduleName"
        :resource-name="agent.name || agent.title"
        :handle-restore-items="handleRestoreRequest"
        @trigger="() => {}"
        @done="handleRestoreDone"
      />
      <Delete
        v-if="showDelete"
        icon-only
        :module-name="moduleName"
        :resource-name="agent.name || agent.title"
        :handle-delete-items="handleDeleteRequest"
        @trigger="() => {}"
        @done="handleDeleteDone"
      />
      <VersionHistoryDrawer
        v-if="showVersionHistory"
        v-model:open="versionHistoryOpen"
        :agent-uuid="agentUuid"
        :form-data="agentFormData"
        @view="handleVersionDrawerAction('view')"
        @restore="handleVersionDrawerAction('restore')"
      />
    </div>
  </div>

  <!-- Dropdown mode: all actions in kebab menu (for cards) -->
  <div v-else class="relative" @click.stop>
    <MDropdown>
      <template #trigger>
        <MButton variant="transparent" :shadow="false" shape="circle">
          <MIcon name="ellipsis-v" size="md" />
        </MButton>
      </template>
      <template #menu>
        <MMenu class="ai-card-action-menu">
          <MMenuItem v-if="showEdit && !showRestore" @click.stop="handleAction('edit')">
            <MIcon name="pencil" class="action-menu-icon" />
            <span class="mx-1 action-menu-text">{{ t('edit') }}</span>
          </MMenuItem>
          <MMenuItem v-if="showPreview" @click.stop="handleAction('preview')">
            <MIcon name="eye" class="action-menu-icon" />
            <span class="mx-1 action-menu-text">{{ t('preview') }}</span>
          </MMenuItem>
          <!-- Clone agent menu item hidden per requirement
          <MMenuItem v-if="showClone" @click.stop>
            <Clone
              :module-name="moduleName"
              :handle-clone-request="handleCloneRequest"
              @trigger="() => {}"
              @done="handleCloneDone"
            />
          </MMenuItem>
          -->

          <MMenuItem v-if="showArchive" @click.stop>
            <Archive
              :module-name="moduleName"
              :resource-name="agent.name || agent.title"
              :handle-archive-requests="handleArchiveRequest"
              @trigger="() => {}"
              @done="handleArchiveDone"
            />
          </MMenuItem>
          <MMenuItem v-if="showRestore" @click.stop>
            <Restore
              :module-name="moduleName"
              :resource-name="agent.name || agent.title"
              :handle-restore-items="handleRestoreRequest"
              @trigger="() => {}"
              @done="handleRestoreDone"
            />
          </MMenuItem>
          <MMenuItem v-if="showDelete" @click.stop>
            <Delete
              :module-name="moduleName"
              :resource-name="agent.name || agent.title"
              :handle-delete-items="handleDeleteRequest"
              @trigger="() => {}"
              @done="handleDeleteDone"
            />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>

    <VersionHistoryDrawer
      v-if="showVersionHistory"
      v-model:open="versionHistoryOpen"
      :agent-uuid="agentUuid"
      :form-data="agentFormData"
      @view="handleVersionDrawerAction('view')"
      @restore="handleVersionDrawerAction('restore')"
    />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useModules } from '@/composables/useModules'
import VersionHistoryDrawer from './version-history-drawer.vue'
import {
  deleteAiModelApi,
  cloneAiAgentApi,
  bulkDeleteApi,
  bulkRestoreApi,
} from '../ai-management-api'
import { useNotifications } from '@/composables/useNotifications'
import Archive from './action-menu-items/Archive.vue'
import Delete from './action-menu-items/Delete.vue'
import Restore from './action-menu-items/restore.vue'
import Clone from './action-menu-items/Clone.vue'
import Constants from '@/constants'

defineOptions({
  name: 'AgentActionMenu',
})

const props = defineProps({
  mode: {
    type: String,
    default: 'dropdown',
    validator: (v) => ['dropdown', 'inline'].includes(v),
  },
  moduleName: {
    type: String,
    default: Constants.AI_AGENT,
  },
  agent: {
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
])

const { t } = useI18n()
const router = useRouter()
const modules = useModules()
const { errorNotification } = useNotifications()
const versionHistoryOpen = ref(false)

const agentUuid = computed(() => props.agent?.uuid || '')
const agentFormData = computed(() => props.agent || {})

const handleAction = (action) => {
  if (action === 'edit' && props.agent?.id) {
    // Determine the correct route based on module type
    const routeName = props.moduleName === Constants.AI_TEAM ? 'edit-team' : 'edit'
    router.push(
      modules.getModuleRoute('ai-studio', routeName, {
        params: { id: props.agent.id },
      })
    )
  } else if (action === 'preview' && props.agent?.id) {
    const viewRoute = props.moduleName === Constants.AI_TEAM ? 'view-team' : 'view'
    router.push(
      modules.getModuleRoute('ai-studio', viewRoute, {
        params: { id: props.agent.id },
      })
    )
  } else if (action === 'versionHistory') {
    versionHistoryOpen.value = true
  }

  emit(action, props.agent)
}

const handleVersionDrawerAction = (eventName) => (payload) => {
  emit(eventName, payload)
}

const handleArchiveRequest = async () => {
  if (!props.agent?.id) {
    return Promise.resolve()
  }
  return deleteAiModelApi(props.moduleName, [props.agent.id]).then(() => {
    emit('archive', props.agent)
  })
}

const handleArchiveDone = () => {
  emit('archive', props.agent)
}

const handleCloneRequest = async () => {
  if (!props.agent) {
    return Promise.resolve()
  }
  return cloneAiAgentApi(props.agent, props.moduleName).catch((error) => {
    console.error('Failed to clone agent:', error)
    errorNotification({
      message: t('error') || 'Error',
      description: error?.data?.message || error?.message || t('something_went_wrong'),
    })
    throw error
  })
}

const handleCloneDone = (clonedAgent) => {
  emit('clone', clonedAgent)
  // Navigate to edit the cloned agent/team
  if (clonedAgent?.id) {
    // Determine the correct route based on module type
    const routeName = props.moduleName === Constants.AI_TEAM ? 'edit-team' : 'edit'
    router.push(
      modules.getModuleRoute('ai-studio', routeName, {
        params: { id: clonedAgent.id },
      })
    )
  }
}

const handleRestoreRequest = async () => {
  if (!props.agent?.id) {
    return Promise.resolve()
  }
  return bulkRestoreApi(props.moduleName, [props.agent.id]).catch((error) => {
    console.error('Failed to restore agent:', error)
    errorNotification({
      message: t('error') || 'Error',
      description: error?.data?.message || error?.message || t('something_went_wrong'),
    })
    throw error
  })
}

const handleRestoreDone = () => {
  emit('restore', props.agent)
}

const handleDeleteRequest = async () => {
  if (!props.agent?.id) {
    return Promise.resolve()
  }
  return bulkDeleteApi(props.moduleName, [props.agent.id]).catch((error) => {
    console.error('Failed to delete agent:', error)
    errorNotification({
      message: t('error') || 'Error',
      description: error?.data?.message || error?.message || t('something_went_wrong'),
    })
    throw error
  })
}

const handleDeleteDone = () => {
  emit('delete', props.agent)
}
</script>
