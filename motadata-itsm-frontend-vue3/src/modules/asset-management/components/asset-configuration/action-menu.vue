<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown
      v-if="!disabled"
      :open="dropdownOpen"
      @show="handleShow"
      @openChange="handleDropdownVisibleChange"
    >
      <template #trigger>
        <MButton id="action-btn" variant="neutral-lighter" :shadow="false" shape="circle">
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>
      <template #menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <MMenuItem
            v-if="assetConfiguration.remoteDeployStage === 'ready_to_deploy'"
            id="update-configuration-item"
            @click="handleMenuClick(openUpdateConfigurationDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="user-check" class="text-neutral-light" />
              <span class="ml-1 action-menu-text">{{ tc('update_configuration') }}</span>
            </div>
          </MMenuItem>
          <MMenuItem
            v-if="
              assetConfiguration.remoteDeployStage === 'ready_to_deploy' ||
              assetConfiguration.remoteDeployStage === 'draft' ||
              assetConfiguration.remoteDeployStage === 'in_progress'
            "
            id="cancel-asset-configuration-item"
          >
            <CancelAssetConfigration
              :resource="assetConfiguration"
              :module-name="moduleName"
              :update-api="updateApi"
              @trigger="hide"
            />
          </MMenuItem>
          <MMenuItem
            v-if="
              assetConfiguration.remoteDeployStage === 'cancelled' ||
              assetConfiguration.remoteDeployStage === 'expired' ||
              assetConfiguration.remoteDeployStage === 'completed'
            "
            id="archive-item"
          >
            <AssetConfigurationArchiveAction
              :resource-id="assetConfiguration.id"
              :module-name="moduleName"
              @trigger="hide"
              @done="handleArchive"
            />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>

    <!-- Drawer moved outside dropdown so it doesn't get destroyed when dropdown closes -->
    <UpdateConfiguration
      :show="showUpdateConfigurationDrawer"
      :module-name="moduleName"
      :resource="assetConfiguration"
      @update:show="showUpdateConfigurationDrawer = $event"
      @refresh="emit('refresh')"
    />
  </FlotoActionMenuWrapper>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AssetConfigurationArchiveAction from './archieve-action.vue'
import CancelAssetConfigration from './cancel-action.vue'
import UpdateConfiguration from './update-configuration.vue'

defineOptions({ name: 'AssetConfigurationActionMenu' })

const props = defineProps({
  moduleName: { type: String, required: true },
  assetConfiguration: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  updateApi: { type: Function, default: undefined },
})

const emit = defineEmits(['archive', 'refresh'])

const { tc } = useI18n()

const dropdownOpen = ref(false)
const actionMenuWrapper = ref(null)
const showUpdateConfigurationDrawer = ref(false)

const hide = () => {
  dropdownOpen.value = false
}

const handleArchive = () => {
  emit('archive')
}

const handleShow = () => {
  if (actionMenuWrapper.value) {
    actionMenuWrapper.value.updateMenuItems()
  }
}

const handleDropdownVisibleChange = (visible) => {
  dropdownOpen.value = visible
}

const handleMenuClick = (fn) => {
  hide()
  fn?.()
}

const openUpdateConfigurationDrawer = () => {
  showUpdateConfigurationDrawer.value = true
}
</script>
