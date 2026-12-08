<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown ref="dropdownMenu" @show="handleShow">
      <template #trigger>
        <MButton
          id="action-btn"
          variant="neutral-lighter"
          class="text-neutral"
          :shadow="false"
          shape="circle"
        >
          <MIcon name="ellipsis-v" class="text-light" size="lg" />
        </MButton>
      </template>
      <template #menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <MMenuItem
            v-if="project.projectStatus === 'cancelled' || project.projectStatus === 'closed'"
            id="archive-item"
          >
            <Archive
              :resource-id="project.id"
              :module-name="moduleName"
              @trigger="hide"
              :handle-archive-items="handleArchive"
            />
          </MMenuItem>
          <MMenuItem
            v-if="project.projectStatus !== 'cancelled' && project.projectStatus !== 'closed'"
            id="cancel-project-item"
          >
            <CancelProject
              :project="project"
              :module-name="moduleName"
              :update-api="updateApi"
              @trigger="hide"
            />
          </MMenuItem>
          <MMenuItem id="clone-project-item">
            <FlotoLink
              :to="{
                ...modulesStore.getModuleRoute(
                  isPortalLogin ? 'support-portal' : 'project',
                  isPortalLogin ? 'create-project' : 'create'
                ),
                state: { cloningId: project.id },
              }"
            >
              <MIcon name="copy" class="action-menu-icon mr-1" />
              <span class="ml-1 action-menu-text"> {{ t('clone_project') }}</span>
            </FlotoLink>
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>
</template>

<script setup>
/**
 * Project Action Menu Component
 * Dropdown menu for project actions (archive, cancel, clone)
 */
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useModulesStore } from '@/state/modulesStore'
import CancelProject from './action-menu-items/cancel-project.vue'
import Archive from './action-menu-items/archive.vue'

defineOptions({
  name: 'ActionMenu',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  project: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, default: undefined },
})

const emit = defineEmits(['archive'])

const { t, tc } = useI18n()
const { isPortalLogin } = useAuthComputed()
const modulesStore = useModulesStore()

const actionMenuWrapper = ref(null)
const dropdownMenu = ref(null)
const menuContainerRef = ref(null)

const hide = () => {
  dropdownMenu.value && dropdownMenu.value.hide && dropdownMenu.value.hide()
}

const handleShow = () => {
  if (actionMenuWrapper.value?.updateMenuItems && menuContainerRef.value) {
    actionMenuWrapper.value.updateMenuItems(menuContainerRef.value)
  }
}

const handleArchive = (data) => {
  emit('archive', data)
}
</script>
