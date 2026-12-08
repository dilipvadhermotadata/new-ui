<template>
  <FlotoDrawer :open="showDrawer" @hide="hideDrawer">
    <template #title>{{ computedTitle }}</template>
    <template v-slot:trigger="slotData">
      <slot name="trigger" v-bind="slotData" :show-drawer="openDrawer">
        <span class="text-neutral cursor-pointer" @click="openDrawer">
          <EditorButton :title="t('insert_knowledge')">
            <MIcon name="lucide-lightbulb" :size="size" class="text-neutral-darker" />
          </EditorButton>
        </span>
      </slot>
    </template>

    <SuggestedKnowledge
      v-if="!disabled && !hideSuggestedKnowledge"
      :resource="resource"
      @insert="handleInsertKnowledge"
    />

    <div class="flex flex-col h-full">
      <KBSelectionList
        ref="kbListRef"
        :key="knowledgeType"
        :selectable="!disabled"
        searchable
        :max-allowed-selection="1"
        :fetch-fn="
          !hideSuggestedKnowledge && knowledgeType === 'suggestedKb' ? fetchKnowledgeFn : undefined
        "
        :allow-keywords="!hideSuggestedKnowledge && knowledgeType === 'suggestedKb' ? false : true"
        @selection-change="setSelectedItems"
      >
        <template #after-title>
          <FlotoDropdownPicker
            v-if="!hideSuggestedKnowledge"
            v-model="knowledgeType"
            as-input
            :options="options"
            :allow-clear="false"
            @change="handleTypeChange"
          >
            <template #trigger="{ currentItem, toggle }">
              <div
                ref="trigger"
                tabindex="0"
                role="button"
                class="inline-block mx-2 text-neutral cursor-pointer md-text-base"
                @keydown="handleKeyDown"
                @click="toggle"
              >
                {{ (currentItem || {}).text }}
                <MIcon name="chevron-down" class="mx-1" />
              </div>
            </template>
          </FlotoDropdownPicker>
        </template>
      </KBSelectionList>
    </div>

    <template #actions="{ hide }">
      <div v-if="!disabled">
        <MButton
          :disabled="selectedItems.length === 0"
          outline
          class="!mr-2"
          :loading="processing"
          @click="handleAddKb"
        >
          {{ t('insert_knowledge') }}
        </MButton>
        <MButton
          :disabled="selectedItems.length === 0"
          outline
          class="!mr-2"
          :loading="processing"
          @click="handleAddLink"
        >
          {{ t('insert_link') }}
        </MButton>
      </div>
      <MButton variant="default" @click="hide">
        {{ disabled ? tc('done') : t('cancel') }}
      </MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, nextTick, getCurrentInstance, computed } from 'vue'
import { relatedKnowledgeApi } from '@/modules/knowledge/knowledge-api'
import KBSelectionList from '@/components/item-selection-list/knowledge-list.vue'
import SuggestedKnowledge from './suggested-knowledge.vue'
import { keyEvents } from '@/utils/keyevents'
import EditorButton from '@/components/editor/editor-button.vue'
import { useI18n } from '@/composables/useI18n'

// ---------------- Props & Emits ----------------
const props = defineProps({
  size: { type: String, default: 'md' },
  resource: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  title: {
    type: String,
    default: '',
  },
  hideSuggestedKnowledge: { type: Boolean, default: false },
})

const emit = defineEmits(['selected'])

const { tc, t } = useI18n()

// ---------------- State ----------------
const processing = ref(false)
const showDrawer = ref(false)
const selectedItems = ref([])
const knowledgeType = ref(!props.hideSuggestedKnowledge ? 'suggestedKb' : 'allKb')

const options = [
  { text: tc('suggested_kb'), key: 'suggestedKb' },
  { text: tc('all_kb'), key: 'allKb' },
]

const kbListRef = ref(null)
const trigger = ref(null)

// ---------------- Computed ----------------
const computedTitle = computed(() => props.title || t('insert_knowledge'))

// ---------------- Methods ----------------
function openDrawer() {
  showDrawer.value = true
}

function handleTypeChange() {
  nextTick(() => refresh())
}

function handleKeyDown(event) {
  if (event instanceof KeyboardEvent && event.key === keyEvents.SPACE) {
    event.preventDefault()
    trigger.value?.click()
  }
}

function fetchKnowledgeFn(_, criterias, limit, offset) {
  return relatedKnowledgeApi(props.resource.subject, criterias, limit, offset)
}

function handleAddKb() {
  emit('selected', selectedItems.value[0])
  hideDrawer()
  selectedItems.value = []
}

function handleAddLink() {
  emit('selected', selectedItems.value[0], true)
  hideDrawer()
  selectedItems.value = []
}

function hideDrawer() {
  showDrawer.value = false
}

function setSelectedItems(items) {
  selectedItems.value = items
}

function refresh() {
  kbListRef.value?.refresh()
}

function handleInsertKnowledge(kb) {
  emit('selected', kb)
  hideDrawer()
}
</script>
