<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown v-if="!disabled" ref="dropdownMenu" @show="handleShow">
      <template v-slot:trigger>
        <MButton
          variant="primary"
          class="rounded button-neutral-lighter ml-1"
          :shadow="false"
          shape="circle"
          :aria-label="t('more_actions')"
        >
          <MIcon name="ellipsis-v" size="lg" />
        </MButton>
      </template>
      <template v-slot:menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5">
          <MMenuItem v-if="!disabled">
            <FlotoLink
              :to="
                modulesStore.getModuleRoute('import-csv-batch', '', {
                  params: {
                    moduleName: moduleName,
                  },
                  query: {
                    importFileType: 'csv',
                  },
                })
              "
            >
              <div>
                <MIcon name="file-import" class="action-menu-icon" />
                <span class="ml-1 action-menu-text">
                  {{ t('import_project') }}
                </span>
              </div>
            </FlotoLink>
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>
</template>

<script setup>
/**
 * Project List Page Actions Menu Component
 * Handles action menu items for project listing page
 */
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import { useModulesStore } from '@/state/modulesStore'

defineOptions({
  name: 'ListPageActionMenu',
})

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
})

const { t, tc } = useI18n()

// Use auth helpers
const authComputed = useAuthComputed()

// Stores
const modulesStore = useModulesStore()

// Reactive data
const actionMenuWrapper = ref(null)
const dropdownMenu = ref(null)
const menuContainerRef = ref(null)

// Methods
const handleShow = () => {
  // Handle dropdown show event
}
</script>
