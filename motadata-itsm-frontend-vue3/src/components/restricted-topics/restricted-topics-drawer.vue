<template>
  <FlotoDrawer :open="open" width="60%" class="flex" @hide="handleCancel" @show="$emit('show')">
    <template #title>
      {{ t('restricted_topics') }}
    </template>
    <template #trigger>
      <span />
    </template>

    <div class="flex flex-1 flex-col">
      <FlotoCrudContainer
        ref="crudContainer"
        :fetch-fn="getTopics"
        :columns="columns"
        :scrollable="false"
        as-table
        :immediate="true"
        :paging="false"
        :per-page="1000"
      >
        <template #add-controls="{ refreshList }">
          <MRow class="items-center mb-2" :gutter="0">
            <MCol class="flex items-center gap-2">
              <MInput
                v-model:value="search"
                :placeholder="t('search_restricted_topics') || 'Search Restricted Topics...'"
                allow-clear
              >
                <template #prefix>
                  <MIcon name="search" />
                </template>
              </MInput>
              <MButton
                type="primary"
                class="w-8 !flex items-center justify-center"
                @click="openAddDrawer"
              >
                <MIcon name="plus" />
              </MButton>
            </MCol>
          </MRow>
        </template>

        <template #name="{ item }">
          <td class="text-ellipsis align-top">
            <div class="text-sm font-medium text-neutral-darker">
              {{ item.name || '---' }}
            </div>
          </td>
        </template>

        <template #description="{ item }">
          <td class="text-ellipsis align-top">
            <div class="text-sm text-neutral-darker line-clamp-2" :title="item.description">
              {{ item.description || '---' }}
            </div>
          </td>
        </template>

        <template #actions="{ item, refreshList }">
          <td class="text-right">
            <div class="flex items-center gap-2">
              <MButton
                variant="transparent"
                aria-label="Edit"
                @click="editTopicByItem(item, refreshList)"
                class="small-icon-button"
              >
                <MIcon name="pencil" size="md" class="text-neutral-light" />
              </MButton>
              <MButton
                variant="transparent"
                aria-label="Remove"
                @click="removeByItem(item, refreshList)"
                class="small-icon-button"
              >
                <MIcon name="trash-alt" size="md" class="text-secondary-red" />
              </MButton>
            </div>
          </td>
        </template>

        <template #no-data>
          <div class="flex flex-col items-center justify-center text-center py-12">
            <div class="mb-1 font-medium">
              {{ t('no_restricted_topics') }}
            </div>
            <div class="text-secondary mb-3">
              {{ t('no_restricted_topics_hint') }}
            </div>
            <MButton variant="default" @click="openAddDrawer" class="!flex items-center">
              <MIcon name="plus" class="mr-1" />
              <span>{{ t('add_topic') }}</span>
            </MButton>
          </div>
        </template>
      </FlotoCrudContainer>
    </div>

    <template #actions="{ hide }">
      <div class="flex items-center justify-end w-full">
        <MButton
          variant="default"
          class="mr-2"
          @click="
            () => {
              handleCancel()
              hide()
            }
          "
        >
          {{ t('cancel') }}
        </MButton>
        <MButton
          type="primary"
          @click="
            () => {
              handleSave()
              hide()
            }
          "
        >
          {{ t('save') }}
        </MButton>
      </div>
    </template>
  </FlotoDrawer>

  <!-- Add/Edit Topic Drawer -->
  <AddTopicDrawer v-model:open="isAddDrawerOpen" :topic="editingTopic" @save="handleTopicSave" />
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { ref, computed, watch, toRefs } from 'vue'
import AddTopicDrawer from './add-topic-drawer.vue'
import { generateId } from '@/utils/id'

defineOptions({ name: 'RestrictedTopicsDrawer' })

const props = defineProps({
  open: { type: Boolean, default: false },
  modelValue: {
    type: Array,
    default: () => [],
  },
})

const { t } = useI18n()

const emit = defineEmits(['update:open', 'update:modelValue', 'save', 'cancel', 'show'])

const { modelValue } = toRefs(props)
const search = ref('')
const topics = ref(modelValue.value.slice())
const isAddDrawerOpen = ref(false)
const editingTopic = ref(null)
const editingIndex = ref(-1)
const crudContainer = ref(null)

watch(modelValue, (v) => {
  topics.value = (v || []).slice()
  if (crudContainer.value) {
    crudContainer.value.refresh()
  }
})

watch(search, () => {
  if (crudContainer.value) {
    crudContainer.value.refresh()
  }
})

const columns = computed(() => [
  { key: 'name', name: t('topic_name') || 'Topic Name' },
  { key: 'description', name: t('definition') || 'Definition' },
  { key: 'actions', name: t('actions') || 'Actions' },
])

const filteredTopics = computed(() => {
  if (!search.value) return topics.value
  const q = search.value.toLowerCase()
  return topics.value.filter((t) => {
    const examplePhrasesStr = Array.isArray(t.examplePhrases) ? t.examplePhrases.join(' ') : ''
    return [t.name, t.description, examplePhrasesStr]
      .filter(Boolean)
      .some((x) => String(x).toLowerCase().includes(q))
  })
})

function getTopics(limit, offset) {
  const updatedTopics = filteredTopics.value.map((t, index) => {
    return {
      ...t,
      id: generateId(),
    }
  })
  return Promise.resolve({
    items: updatedTopics.slice(offset, offset + limit),
    total: updatedTopics.length,
  })
}

function openAddDrawer() {
  editingTopic.value = null
  editingIndex.value = -1
  isAddDrawerOpen.value = true
}

function editTopicByItem(item, refreshList) {
  const originalIndex = topics.value.findIndex(
    (t) => t.name === item.name && t.description === item.description
  )
  editingTopic.value = { ...item }
  editingIndex.value = originalIndex >= 0 ? originalIndex : -1
  isAddDrawerOpen.value = true
}

function handleTopicSave(topicData) {
  if (editingIndex.value >= 0) {
    // Update existing topic
    topics.value[editingIndex.value] = { ...topicData }
  } else {
    // Add new topic
    topics.value.push({ ...topicData })
  }
  editingTopic.value = null
  editingIndex.value = -1
  isAddDrawerOpen.value = false
  if (crudContainer.value) {
    crudContainer.value.refresh()
  }
}

function removeByItem(item, refreshList) {
  const originalIndex = topics.value.findIndex(
    (t) => t.name === item.name && t.description === item.description
  )
  if (originalIndex >= 0) {
    topics.value.splice(originalIndex, 1)
    refreshList()
  }
}

function handleSave() {
  emit('update:modelValue', topics.value.slice())
  emit('save', topics.value.slice())
}

function handleCancel() {
  emit('cancel')
  emit('update:open', false)
}
</script>
