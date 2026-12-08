<template>
  <div class="flex flex-1 flex-col">
    <MRow :gutter="0">
      <MCol class="text-right relative">
        <a
          id="add-application-patches"
          :style="
            isRtl
              ? { position: 'absolute', top: '-26px', left: '2px' }
              : { position: 'absolute', top: '-26px', right: '2px' }
          "
          tabindex="0"
          role="button"
          @keydown.enter.space.stop="openAddDrawer"
          @click="openAddDrawer"
        >
          {{ tc('add_application_patch', 2) }}
        </a>
      </MCol>
    </MRow>
    <div class="flex flex-col flex-1">
      <SelectedOsApplicationWithSeverity
        :items="modelValue"
        :os-applications="osApplications"
        @change="handleItemChange"
        @remove="handleDelete"
      />
    </div>
    <FlotoDrawer width="55%" :open="isAddDrawerOpen" class="flex" @hide="isAddDrawerOpen = false">
      <template v-slot:title>{{ tc('add_application_patch', 2) }}</template>
      <template v-slot:trigger><span /></template>
      <OsApplicationList
        :key="drawerRenderKey"
        selectable
        searchable
        :platform-name="platformName"
        scrollable
        :excluded-ids="modelValue.map((i) => i.productId)"
        @selection-change="selectionChange"
      />
      <template v-slot:actions="{ hide }">
        <MButton
          :disabled="!pendingSelection.length"
          variant="primary"
          class="mx-1"
          @click="handelAddSelectedItems"
          >{{ tc('add') }}</MButton
        >
        <MButton variant="default" @click="hide">{{ tc('cancel') }}</MButton>
      </template>
    </FlotoDrawer>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useAuthComputed } from '@/state/auth/helpers'
import OsApplicationList from '@components/item-selection-list/os-application-list.vue'
import { searchOsApplicationApi } from '@modules/patch/patch-api'
import SelectedOsApplicationWithSeverity from './selected-os-application-with-severity.vue'
import { patchSeverityOptions } from '@modules/patch/helpers/options-map'

defineOptions({ name: 'OsApplicationSelectionComponent' })

const props = defineProps({
  modelValue: { type: Array, default: () => [] },
  platformName: { type: String, default: 'windows' },
})
const emit = defineEmits(['change'])
const { tc } = useI18n()
const { isRtl } = useAuthComputed()

// Drawer-only selection; kept apart from modelValue so Cancel can discard it.
const pendingSelection = ref([])
const osApplications = ref([])
const drawerRenderKey = ref(1)
const isAddDrawerOpen = ref(false)

watch(
  () => props.modelValue,
  (newValue) => {
    getSelectedOsApplicationItems(newValue)
  },
  { immediate: true }
)

function getSelectedOsApplicationItems(newValue) {
  if (newValue && newValue.length) {
    const ids = newValue.map((i) => i.productId)
    searchOsApplicationApi({ ids }).then(({ items }) => {
      osApplications.value = items
    })
  }
}

function handleItemChange(change) {
  const index = props.modelValue.map((i) => i.productId).indexOf(change.productId)
  const patchApplicationAndSeverityInfo = [
    ...props.modelValue.slice(0, index),
    change,
    ...props.modelValue.slice(index + 1),
  ]
  emit('change', patchApplicationAndSeverityInfo)
}

function handleDelete({ productId }) {
  emit(
    'change',
    props.modelValue.filter((i) => i.productId !== productId)
  )
  return Promise.resolve({})
}

function selectionChange(items) {
  pendingSelection.value = items.map((i) => ({
    productId: i.id,
    severitySet: patchSeverityOptions().map((s) => s.key),
  }))
}

// Drawer content stays mounted after first open, so remount the list to clear stale checkboxes.
function openAddDrawer() {
  pendingSelection.value = []
  drawerRenderKey.value += 1
  isAddDrawerOpen.value = true
}

function handleDrawerHide() {
  isAddDrawerOpen.value = false
}

function handelAddSelectedItems() {
  emit('change', [...props.modelValue, ...pendingSelection.value])
  pendingSelection.value = []
  handleDrawerHide()
}
</script>
