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
        <MMenu ref="menuContainerRef" class="action-menu" :selectable="false">
          <MMenuItem v-if="moduleName === Constants.REQUEST && !disabled">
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
                  {{ t('import_incident') }}
                </span>
              </div>
            </FlotoLink>
          </MMenuItem>
          <MMenuItem
            v-if="
              moduleName === Constants.REQUEST &&
              (availableModules || []).indexOf(Constants.REQUEST) >= 0 &&
              (availableModules || []).indexOf(Constants.SERVICE_CATALOG) >= 0 &&
              !disabled
            "
          >
            <FlotoLink
              :to="
                modulesStore.getModuleRoute('import-csv-batch', '', {
                  params: {
                    moduleName: Constants.SERVICE_CATALOG,
                  },
                })
              "
            >
              <div>
                <MIcon name="file-import" class="action-menu-icon" />
                <span class="ml-1 action-menu-text">
                  {{ t('import_service_request') }}
                </span>
              </div>
            </FlotoLink>
          </MMenuItem>
          <MMenuItem>
            <AutoRefreshIntervalActionMenu :module-name="moduleName" @trigger="hide">
              <template #trigger>
                <div>
                  <MIcon name="sync" class="action-menu-icon" />
                  <span class="ml-1 action-menu-text">
                    {{ t('auto_refresh_interval') }}
                  </span>
                </div>
              </template>
            </AutoRefreshIntervalActionMenu>
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>
</template>

<script setup>
import { ref, defineProps } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { useModulesStore } from '@/state/modulesStore'
import Constants from '@/constants'
import AutoRefreshIntervalActionMenu from '@/components/auto-refresh-interval-action-menu.vue'

const props = defineProps({
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
})

const { t } = useI18n()
const { availableModules } = useLicenseComputed()

// Use modules store instead of injection
const modulesStore = useModulesStore()

// Template refs
const actionMenuWrapper = ref(null)
const dropdownMenu = ref(null)
const menuContainerRef = ref(null)

// Dropdown state
const dropdownOpen = ref(false)

const handleDropdownVisibleChange = (visible) => {
  dropdownOpen.value = visible
}
function handleShow() {
  if (actionMenuWrapper.value) {
    actionMenuWrapper.value.updateMenuItems()
  }
}

function hide() {
  if (dropdownMenu.value) {
    dropdownOpen.value = false
    dropdownMenu.value.hide()
  }
}
</script>
