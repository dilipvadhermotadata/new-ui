<template>
  <FlotoDrawer :open="showDrawer" @hide="hideDrawer">
    <template v-slot:title>
      {{ t('insert_from_template') }}
    </template>
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData" :show-drawer="() => (showDrawer = true)">
        <a href="javascript:;" class="text-neutral" @click="showDrawer = true">
          <EditorButton title="Insert from template">
            <MIcon name="window-restore" class="mx-1 text-neutral-darker" />
          </EditorButton>
          <!-- {{ t('insert_from_template') }} -->
        </a>
      </slot>
    </template>
    <SuggestedResponseTeplate
      v-if="!hideSuggestedResponseTemplate"
      :resource="resource"
      @insert="handleInsertTemplate"
    />
    <ResponseTeplateList @selection-change="setSelectedItems" />
    <template v-slot:actions="{ hide }">
      <MButton
        :disabled="selectedItems.length === 0"
        outline
        class="mx-2"
        :loading="processing"
        @click="handleAddTemplate"
      >
        {{ t('insert_from_template') }}
      </MButton>
      <MButton variant="default" @click="hide">
        {{ t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref } from 'vue'
import ResponseTeplateList from '@/components/item-selection-list/response-template-list.vue'
import SuggestedResponseTeplate from './suggested-response-template.vue'
import EditorButton from '@/components/editor/editor-button.vue'
import { useI18n } from '@/composables/useI18n'

// Props
const props = defineProps({
  resource: { type: Object, required: true },
  hideSuggestedResponseTemplate: { type: Boolean, default: false },
})

// Emits
const emit = defineEmits(['selected'])

// i18n
const { t, tc } = useI18n()

// State
const processing = ref(false)
const showDrawer = ref(false)
const selectedItems = ref([])

// Methods
const handleAddTemplate = () => {
  emit('selected', selectedItems.value[0])
  hideDrawer()
}

const hideDrawer = () => {
  showDrawer.value = false
}

const setSelectedItems = (items) => {
  selectedItems.value = items
}

const handleInsertTemplate = (template) => {
  emit('selected', template)
  hideDrawer()
}
</script>
