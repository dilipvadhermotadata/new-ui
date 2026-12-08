<template>
  <FlotoAnchorLink :aria-label="`${t('insert_address')}`" @click="triggerAction">
    <slot name="trigger">
      <a class="mr-2"> {{ t('insert_address') }} </a>
    </slot>

    <FlotoDrawer :open="isDrawerOpen" width="70%" class="flex" @hide="handleDrawer">
      <template #title>
        {{ t('add_address') }}
      </template>

      <template #trigger>
        <span />
      </template>

      <AddressSelectionList
        selectable
        :parent-module="moduleName"
        @selection-change="selectionChange"
      />

      <template #actions="{ hide }">
        <MButton
          id="submit-btn"
          variant="primary"
          :loading="processing"
          :disabled="!selectedItems.length"
          @click="handleAddAction"
        >
          {{ t('add') }}
        </MButton>

        <MButton id="cancel-btn" variant="default" @click="hide">
          {{ t('cancel') }}
        </MButton>
      </template>
    </FlotoDrawer>
  </FlotoAnchorLink>
</template>

<script setup>
import { ref } from 'vue'
import AddressSelectionList from '@/components/item-selection-list/address-selection-list.vue'
import constants from '@/constants'
import { useI18n } from '@/composables/useI18n'

// ✅ defineProps for Vue 3
const props = defineProps({
  hasUpdate: { type: Boolean, default: false },
  moduleName: {
    type: String,
    default: () => {
      return constants.PURCHASE
    },
  },
})

// ✅ defineEmits for Vue 3
const emit = defineEmits(['trigger', 'selected'])

const { t } = useI18n()

const isDrawerOpen = ref(false)
const processing = ref(false)
const selectedItems = ref([])

// Drawer close/reset
function handleDrawer() {
  selectedItems.value = []
  isDrawerOpen.value = false
}

// Open drawer after emitting trigger
function triggerAction() {
  emit('trigger')
  setTimeout(() => {
    isDrawerOpen.value = true
  }, 100)
}

// Add selected item and close
function handleAddAction() {
  emit('selected', selectedItems.value[0], '')
  handleDrawer()
  selectedItems.value = []
}

// Selection list update
function selectionChange(items) {
  selectedItems.value = items
}
</script>
