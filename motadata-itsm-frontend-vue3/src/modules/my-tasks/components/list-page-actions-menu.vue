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
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <MMenuItem>
            <AutoRefreshIntervalActionMenu :module-name="moduleName" @trigger="hide" />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import AutoRefreshIntervalActionMenu from '@components/auto-refresh-interval-action-menu.vue'

defineOptions({ name: 'ListPageActionMenu' })

// Props
const props = defineProps({
  moduleName: { type: String, required: true },
  disabled: { type: Boolean, default: false },
  items: { type: Array, required: true },
})

// Composables
const { t } = useI18n()

// Template refs
const actionMenuWrapper = ref(null)
const dropdownMenu = ref(null)
const menuContainerRef = ref(null)

// Methods
const handleShow = () => {
  if (actionMenuWrapper.value) {
    actionMenuWrapper.value.updateMenuItems()
  }
}

const hide = () => {
  if (dropdownMenu.value) {
    dropdownMenu.value.hide()
  }
}
</script>
