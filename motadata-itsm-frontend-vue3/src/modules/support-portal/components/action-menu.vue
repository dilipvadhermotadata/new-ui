<template>
  <FlotoActionMenuWrapper ref="actionMenuWrapper">
    <MDropdown ref="dropdownMenu" @show="handleShow">
      <template #trigger>
        <MButton
          id="action-btn"
          variant="neutral-lighter"
          class="!p-0 flex!"
          :shadow="false"
          shape="circle"
          :aria-label="t('more_actions')"
        >
          <MIcon name="lucide-more-vertical" class="text-light" size="xl" />
        </MButton>
      </template>
      <template #menu>
        <MMenu ref="menuContainerRef" class="action-menu p-1-5" :selectable="false">
          <MMenuItem id="print">
            <Print
              support-portal-print
              :resource-id="resourceId"
              :resource="resource"
              :module-name="moduleName"
              :service-catalog-id="resource.serviceCatalogId"
              @trigger="hide"
            />
          </MMenuItem>
        </MMenu>
      </template>
    </MDropdown>
  </FlotoActionMenuWrapper>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'
import Print from '@/modules/ticket/components/action-menu-items/print.vue'

defineOptions({
  name: 'SupportPortalActionMenu',
})

const props = defineProps({
  moduleName: { type: String, required: true },
  resourceId: { type: Number, default: undefined },
  resource: { type: Object, required: true },
})

// Define emits explicitly (Vue 3 best practice)
const emit = defineEmits(['action-completed'])

// Translation composable
const { t } = useI18n()

// Template refs
const dropdownMenu = ref(null)
const actionMenuWrapper = ref(null)
const menuContainerRef = ref(null)

// Methods
const hide = () => {
  dropdownMenu.value?.hide()
}

const handleShow = () => {
  actionMenuWrapper.value?.updateMenuItems({ hide, handleShow })
}
</script>
