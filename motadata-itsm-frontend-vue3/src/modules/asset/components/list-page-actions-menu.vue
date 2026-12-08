<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown
      v-if="!disabled"
      ref="dropdownMenu"
      is-action-menu
      :open="dropdownOpen"
      @show="handleShow"
      @openChange="handleDropdownVisibleChange"
    >
      <template v-slot:trigger>
        <MButton
          variant="primary"
          class="rounded button-neutral-lighter !ml-1"
          :shadow="false"
          shape="circle"
          :aria-label="t('more_actions')"
        >
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>
      <template v-slot:menu>
        <MMenu
          ref="menuContainerRef"
          tabindex="0"
          role="menu"
          class="action-menu p-1-5"
          :selectable="false"
        >
          <MMenuItem
            v-if="
              !disabled &&
              (moduleName === Constants.ASSET_HARDWARE || moduleName === Constants.CMDB)
            "
            @click="handleMenuClick(openAssetInStageDrawer)"
          >
            <div id="action-menu-child">
              <MIcon name="file-archive" class="action-menu-icon" />
              <span class="mx-1 action-menu-text">
                {{ assetInStageTitle }}
              </span>
            </div>
          </MMenuItem>
          <MMenuItem v-if="!disabled && moduleName !== Constants.ASSET_CONSUMABLE">
            <FlotoLink
              :to="
                modulesStore.getModuleRoute('import-csv-batch', '', {
                  params: {
                    moduleName: moduleName,
                  },
                })
              "
            >
              <div>
                <MIcon name="file-import" class="action-menu-icon" />
                <span class="ml-1 action-menu-text">
                  {{ tc('import') }}
                  {{ tc(moduleName === Constants.CMDB ? 'ci' : 'asset') }}
                </span>
              </div>
            </FlotoLink>
          </MMenuItem>
          <MMenuItem>
            <AutoRefreshIntervalActionMenu :module-name="moduleName" @trigger="hide" />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>

  <!-- Asset In Stage Drawer -->
  <AssetInStage
    :show="showAssetInStageDrawer"
    :module-name="moduleName"
    @update:show="showAssetInStageDrawer = $event"
    @bulk-update-error="handleFailedResponse"
    @refresh="emit('refresh')"
  />
</template>

<script setup>
import { ref, computed } from 'vue'
import Constants from '@constants'
import { useModulesStore } from '@/state/modulesStore'
import { useI18n } from '@/composables/useI18n'
import AutoRefreshIntervalActionMenu from '@components/auto-refresh-interval-action-menu.vue'
import AssetInStage from './action-menu-items/asset-in-stage.vue'

defineOptions({
  name: 'ListPageActionMenu',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  items: { type: Array, required: true },
})

// Emits
const emit = defineEmits(['archive', 'bulk-update-error', 'refresh'])

// Composables
const modulesStore = useModulesStore()
const { t, tc } = useI18n()

// Template refs
const dropdownMenu = ref(null)
const actionMenuWrapper = ref(null)
const menuContainerRef = ref(null)

// Drawer state
const dropdownOpen = ref(false)
const showAssetInStageDrawer = ref(false)

// Computed
const assetInStageTitle = computed(() => {
  return props.moduleName === Constants.CMDB ? tc('ci_in_stage') : tc('asset_in_stage')
})

// Methods
const hide = () => {
  dropdownOpen.value = false
}

const handleMenuClick = (fn) => {
  hide()
  fn?.()
}

const handleDropdownVisibleChange = (visible) => {
  dropdownOpen.value = visible
}

const openAssetInStageDrawer = () => {
  showAssetInStageDrawer.value = true
}

const handleShow = () => {
  if (actionMenuWrapper.value && menuContainerRef.value) {
    const menuEl = menuContainerRef.value.$el || menuContainerRef.value
    if (menuEl) {
      actionMenuWrapper.value.updateMenuItems(menuEl)
    }
  }
}

const handleFailedResponse = (data) => {
  const items = data.failed
    .map((f) => {
      const i = data.items.find((x) => x.id === f.id)
      if (i) {
        return {
          ...f,
          subject: props.moduleName === Constants.CMDB ? i.ciDisplayName : i.displayName,
          name: props.moduleName === Constants.CMDB ? i.ciName : i.name,
        }
      }
      return undefined
    })
    .filter(Boolean)
  emit('bulk-update-error', items)
}
</script>
