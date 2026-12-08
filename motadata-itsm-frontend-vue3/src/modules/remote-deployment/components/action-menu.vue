<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown
      v-if="!disabled"
      :open="dropdownOpen"
      @show="handleShow"
      @openChange="handleDropdownVisibleChange"
    >
      <template v-slot:trigger>
        <MButton id="action-btn" variant="neutral-lighter" :shadow="false" shape="circle">
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>
      <template v-slot:menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <MMenuItem
            v-if="remoteDeployment.remoteDeployStage === 'ready_to_deploy'"
            id="update-configuration-item"
            @click="handleMenuClick(openUpdateConfigurationDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="user-check" class="action-menu-icon" />
              <span class="ml-1 action-menu-text">{{ t('update_configuration') }}</span>
            </div>
          </MMenuItem>
          <MMenuItem
            v-if="
              remoteDeployment.remoteDeployStage === 'ready_to_deploy' ||
              remoteDeployment.remoteDeployStage === 'draft' ||
              remoteDeployment.remoteDeployStage === 'in_progress' ||
              remoteDeployment.remoteDeployStage === 'partial_completed'
            "
            id="cancel-remote-deployment-item"
          >
            <CancelRemoteDeployment
              :module-name="moduleName"
              :update-api="updateApi"
              @trigger="hide"
            />
          </MMenuItem>
          <MMenuItem
            v-if="
              remoteDeployment.remoteDeployStage === 'cancelled' ||
              remoteDeployment.remoteDeployStage === 'expired' ||
              remoteDeployment.remoteDeployStage === 'completed'
            "
            id="archive-item"
          >
            <Archive :module-name="moduleName" @trigger="hide" @done="handleArchive" />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>

    <!-- Drawer Components -->
    <UpdateConfiguration
      :show="showUpdateConfigurationDrawer"
      :module-name="moduleName"
      :resource="remoteDeployment"
      :update-api="updateApi"
      @update:show="showUpdateConfigurationDrawer = $event"
      @refresh="emit('refresh')"
    />
  </FlotoActionMenuWrapper>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Archive from './action-menu-items/archive.vue'
import UpdateConfiguration from './action-menu-items/update-configuration.vue'
import CancelRemoteDeployment from './action-menu-items/cancel-remote-deployment.vue'

const props = defineProps({
  moduleName: { type: String, required: true },
  remoteDeployment: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, default: undefined },
})

const emit = defineEmits(['refresh', 'archive'])

const dropdownOpen = ref(false)
const actionMenuWrapper = ref(null)
const menuContainerRef = ref(null)
const showUpdateConfigurationDrawer = ref(false)
const { t } = useI18n()

function hide() {
  dropdownOpen.value = false
}

function handleShow() {
  if (actionMenuWrapper.value) {
    actionMenuWrapper.value.updateMenuItems()
  }
}

function handleArchive() {
  emit('archive')
}

function handleDropdownVisibleChange(visible) {
  dropdownOpen.value = visible
}

function handleMenuClick(fn) {
  hide()
  fn?.()
}

function openUpdateConfigurationDrawer() {
  showUpdateConfigurationDrawer.value = true
}
</script>
