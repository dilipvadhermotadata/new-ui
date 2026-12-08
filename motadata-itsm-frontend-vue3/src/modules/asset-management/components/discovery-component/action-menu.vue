<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown
      ref="dropdownMenu"
      :open="dropdownOpen"
      @show="handleShow"
      @openChange="handleDropdownVisibleChange"
    >
      <template v-slot:trigger>
        <MButton
          id="action-btn"
          variant="transparent"
          class="small-icon-button"
          :shadow="false"
          shape="circle"
        >
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>
      <template v-slot:menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <MMenuItem id="update-action-item">
            <UpdateAction
              :item="item"
              :module-name="moduleName"
              :update-fn="handleUpdateItems"
              @trigger="hide"
            />
          </MMenuItem>
          <MMenuItem id="delete-action-item">
            <DeleteAction
              :module-name="moduleName"
              :handle-delete-items="handleDeleteItems"
              @trigger="hide"
            />
          </MMenuItem>

          <MMenuItem v-if="hasAssetModule" id="asset-in-stage-item">
            <FlotoAnchorLink @click="handleMenuClick(openAssetInStageDrawer)">
              <MIcon name="file-archive" class="action-menu-icon" />
              <span class="pl-2 action-menu-text">{{ tc('asset_in_stage') }}</span>
            </FlotoAnchorLink>
          </MMenuItem>
          <MMenuItem v-if="hasCmdbModule" id="ci-in-stage-item">
            <FlotoAnchorLink @click="handleMenuClick(openCiInStageDrawer)">
              <MIcon name="file-archive" class="action-menu-icon" />
              <span class="pl-2 action-menu-text">{{ tc('ci_in_stage') }}</span>
            </FlotoAnchorLink>
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>

  <AssetInStage
    :show="showAssetInStageDrawer"
    :module-name="Constants.ASSET_HARDWARE"
    :hidden-columns="['statusId']"
    @update:show="showAssetInStageDrawer = $event"
    @bulk-update-error="handleFailedResponse"
    @refresh="emit('refresh')"
  />

  <AssetInStage
    :show="showCiInStageDrawer"
    :module-name="Constants.CMDB"
    :hidden-columns="['statusId']"
    @update:show="showCiInStageDrawer = $event"
    @bulk-update-error="handleFailedResponse"
    @refresh="emit('refresh')"
  />
</template>

<script setup>
import { ref, computed, getCurrentInstance } from 'vue'
import Constants from '@/constants'
import { useLicenseComputed } from '@/state/license/helpers'
import { useI18n } from '@/composables/useI18n'
import DeleteAction from './action-menu-items/delete.vue'
import UpdateAction from './action-menu-items/update.vue'
import AssetInStage from '@/modules/asset/components/action-menu-items/asset-in-stage.vue'

defineOptions({
  name: 'ActionMenu',
})

const { availableModules } = useLicenseComputed()
const { t, tc } = useI18n()

const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, required: true },
  deleteFn: { type: Function, default: undefined },
  updateFn: { type: Function, default: undefined },
  item: { type: Object, required: true },
})

const emit = defineEmits(['refresh', 'bulk-update-error'])

const actionMenuWrapper = ref(null)
const dropdownMenu = ref(null)
const menuContainerRef = ref(null)
const dropdownOpen = ref(false)
const showAssetInStageDrawer = ref(false)
const showCiInStageDrawer = ref(false)

const hasAssetModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.ASSET) >= 0
})

const hasCmdbModule = computed(() => {
  return (availableModules.value || []).indexOf(Constants.CMDB) >= 0
})

const hide = () => {
  dropdownOpen.value = false
}

const handleDropdownVisibleChange = (visible) => {
  dropdownOpen.value = visible
}

const handleMenuClick = (fn) => {
  hide()
  fn?.()
}

const openAssetInStageDrawer = () => {
  showAssetInStageDrawer.value = true
}

const openCiInStageDrawer = () => {
  showCiInStageDrawer.value = true
}

const handleShow = () => {
  const instance = getCurrentInstance()
  actionMenuWrapper.value?.updateMenuItems(instance?.proxy)
}

const handleDeleteItems = () => {
  return props.deleteFn(props.resourceId)
}

const handleUpdateItems = () => {
  return props.updateFn(props.item)
}

const handleFailedResponse = (data) => {
  const items = data.failed
    .map((f) => {
      const i = data.items.find((x) => x.id === f.id)
      if (i) {
        return {
          ...f,
          subject: i.displayName,
          name: i.name,
        }
      }
      return undefined
    })
    .filter(Boolean)
  emit('bulk-update-error', items)
}
</script>
