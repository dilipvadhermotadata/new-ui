<template>
  <FlotoDrawer ref="drawerRef" width="60%" @hide="handleDrawerHide">
    <template #trigger="{ open }">
      <MButton id="add-widgets-btn" @click="open">
        {{ __t('add_widget', 2) }}
      </MButton>
    </template>
    <template #title> {{ __t('add_widget', 2) }} </template>
    <FlotoFixedView class="h-full">
      <MTab v-model:activeKey="currentTab" @change="handleTabChange">
        <MTabPane v-for="tab in availableTabs" :key="tab.key" :tab="tab.text" />
      </MTab>
      <WidgetTypePicker v-if="currentTab === 'create'" class="p-2" @select="handleTypeSelect" />
      <component
        :is="selectedTab.component"
        v-else-if="selectedTab.key === currentTab"
        :key="componentKey"
        ref="selectorRef"
        :default-selected="defaultSelectedDashlate"
        @item-updated="handleItemUpdated"
        @selection-change="selectedItems = $event"
      />
    </FlotoFixedView>
    <template #actions="{ hide }">
      <MButton
        id="add-to-dashbaord-btn"
        class="mr-2"
        :disabled="selectedItems.length === 0"
        @click="addDashlets(hide)"
      >
        {{ __t('add_to_dashboard') }}
      </MButton>
      <MButton id="cancel-btn" variant="default" @click="hide">{{ t('cancel') }}</MButton>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, nextTick, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import KpiSelector from './kpi-selector.vue'
import WidgetTypePicker from './widget-type-picker.vue'
import WidgetSelector from './widget-selector.vue'
import ShortcutSelector from './shortcut-selector.vue'
import CONSTANTS from '@/constants'

const props = defineProps({
  selectedShortcutDashletIds: {
    type: Array,
    default() {
      return []
    },
  },
  selectedKpiDashletIds: {
    type: Array,
    default() {
      return []
    },
  },
  selectedWidgetDashletIds: {
    type: Array,
    default() {
      return []
    },
  },
})

const emit = defineEmits(['add-dashlets', 'updated-items', 'create-free-text'])

const route = useRoute()
const { t, tc, __t, __tc } = useI18n()
const { availableModules } = useLicenseComputed()

const drawerRef = ref(null)
const selectorRef = ref(null)
const currentTab = ref('create')
const componentKey = ref('kpi:0')
const selectedItems = ref([])
const editedItemIds = ref({})
// set when opened from a group's own Add Widget, so the added tiles land in that group
const pendingGroupId = ref(null)

const tabs = computed(() => [
  { key: 'create', text: __t('create_widget') },
  { key: 'kpi', text: __tc('kpi', 2), component: KpiSelector },
  { key: 'widget', text: __tc('widget', 2), component: WidgetSelector },
  { key: 'shortcut', text: tc('shortcut', 2), component: ShortcutSelector },
])

const hasLicenseSupportedModule = computed(() => {
  return (
    (availableModules.value || []).indexOf(CONSTANTS.REQUEST) >= 0 ||
    (availableModules.value || []).indexOf(CONSTANTS.PROJECT) >= 0
  )
})

const selectedTab = computed(() => {
  return availableTabs.value.find((t) => t.key === currentTab.value)
})

const availableTabs = computed(() => {
  return tabs.value
})

const defaultSelectedDashlate = computed(() => {
  let selected = []
  if (currentTab.value === 'kpi') {
    selected = props.selectedKpiDashletIds
  }
  if (currentTab.value === 'widget') {
    selected = props.selectedWidgetDashletIds
  }
  if (currentTab.value === 'shortcut') {
    selected = props.selectedShortcutDashletIds
  }
  return selected
})

const handleItemUpdated = (data) => {
  if (
    editedItemIds.value[currentTab.value] &&
    Array.isArray(editedItemIds.value[currentTab.value])
  ) {
    editedItemIds.value[currentTab.value].push(String(data.id))
  } else {
    editedItemIds.value[currentTab.value] = [String(data.id)]
  }
  emit('updated-items', editedItemIds.value)
}

const handleTabChange = () => {
  selectedItems.value = []
  componentKey.value = `${currentTab.value}:${Date.now()}`
}

// A type card is a shortcut into the matching selector's create form, with the chosen
// visualization pre-filled — the selector still owns the form and the create call.
const handleTypeSelect = ({ tab, visulizationType }) => {
  if (tab === 'free_text') {
    // no selector owns a note; the page opens its form, so capture the group before hide() clears it
    const groupId = pendingGroupId.value
    drawerRef.value.hide()
    emit('create-free-text', { groupId })
    return
  }
  currentTab.value = tab
  handleTabChange()
  nextTick(() => selectorRef.value?.startCreate(visulizationType ? { visulizationType } : {}))
}

const addDashlets = (hide) => {
  // Save selectedItems BEFORE calling hide(), because hide() triggers handleDrawerHide
  // which resets selectedItems to [] (Vue 3 synchronous event behavior)
  const itemsToAdd = [...selectedItems.value]
  const tabType = currentTab.value
  const groupId = pendingGroupId.value
  hide()
  emit('add-dashlets', {
    type: tabType,
    items: itemsToAdd,
    groupId,
  })
}

const openPicker = (groupId = null) => {
  pendingGroupId.value = groupId
  drawerRef.value.show()
}

defineExpose({ openPicker })

const handleDrawerHide = () => {
  emit('updated-items', {})
  selectedItems.value = []
  editedItemIds.value = {}
  currentTab.value = 'create'
  pendingGroupId.value = null
}

onMounted(() => {
  const setup = route.query._setup
  if (setup) {
    try {
      const decodedSetup = JSON.parse(atob(decodeURIComponent(setup)))
      if (
        decodedSetup.defaultData &&
        decodedSetup.defaultData.customize &&
        decodedSetup.defaultData.type
      ) {
        currentTab.value = decodedSetup.defaultData.type
        drawerRef.value.show()
      }
    } catch (e) {}
  }
})
</script>
