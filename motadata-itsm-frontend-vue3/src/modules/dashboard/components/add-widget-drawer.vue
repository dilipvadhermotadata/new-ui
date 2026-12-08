<template>
  <FlotoDrawer :open="open" width="35%" @hide="close">
    <template #trigger><span /></template>
    <template #title>{{ __t('add_widget', 2) }}</template>
    <FlotoFixedView class="h-full">
      <MTab v-model:activeKey="currentTab">
        <MTabPane v-for="tab in tabs" :key="tab.key" :tab="tab.text" />
      </MTab>
      <MInput
        v-if="currentTab !== 'create'"
        id="add-widget-search"
        v-model="searchTerm"
        class="mb-4"
        :placeholder="__t('search_widgets_kpis_shortcuts')"
      >
        <template #prefix>
          <MIcon name="search" class="text-(--neutral-light)" />
        </template>
      </MInput>
      <WidgetTypePicker
        v-if="currentTab === 'create'"
        class="p-2"
        allow-group
        @select="handleSelect"
      />
      <WidgetLibrary
        v-else
        :placed-keys="placedKeys"
        :search="searchTerm"
        :privacy="currentTab"
        @add="addItem"
        @edit="$emit('edit', $event)"
        @duplicate="$emit('duplicate', $event)"
      />
    </FlotoFixedView>
    <template #actions>
      <MButton id="cancel-btn" variant="default" @click="close">{{ t('cancel') }}</MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import WidgetTypePicker from './widget-type-picker.vue'
import WidgetLibrary from './widget-library.vue'

defineOptions({ name: 'AddWidgetDrawer' })

defineProps({
  open: { type: Boolean, default: false },
  placedKeys: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:open', 'select', 'add-dashlets', 'edit', 'duplicate'])

const { t, __t } = useI18n()

const currentTab = ref('create')
const searchTerm = ref('')

// the library tab keys double as the privacy scope the list is filtered by
const tabs = computed(() => [
  { key: 'create', text: __t('create_widget') },
  { key: 'predefined', text: __t('predefined') },
  { key: 'created_by_me', text: t('created_by_me') },
  { key: 'shared_with_me', text: t('shared_with_me') },
  { key: 'archived', text: t('archived') },
])

const close = () => {
  emit('update:open', false)
  currentTab.value = 'create'
  searchTerm.value = ''
}

const handleSelect = (selection) => {
  close()
  emit('select', selection)
}

// the drawer stays open: the row flips to "on dashboard" once the board takes it
const addItem = (item) => emit('add-dashlets', { items: [item] })
</script>
