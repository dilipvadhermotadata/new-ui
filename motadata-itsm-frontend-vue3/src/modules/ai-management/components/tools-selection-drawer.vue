<template>
  <FlotoDrawer
    :open="open"
    width="60%"
    :wrap-style="{ zIndex: 1052 }"
    @hide="emit('update:open', false)"
    :scrolled-content="false"
    :body-style="{ overflow: 'hidden' }"
  >
    <template #title>
      <div class="flex items-center">
        <MIcon
          name="knowledge-tools"
          size="lg"
          class="!text-primary bg-primary-faded p-2.5 rounded-lg"
        />
        <div class="ml-2">
          <h5 class="mb-0">{{ t('select_tools') }}</h5>
          <p class="text-sm text-neutral mb-0 mt-0.5">
            {{ t('choose_tools_from_available_modules') }}
          </p>
        </div>
      </div>
    </template>

    <div class="flex flex-col flex-1 min-h-0 h-full overflow-hidden">
      <MRow :gutter="0" class="flex flex-1 min-h-0 h-full overflow-hidden">
        <MCol
          :size="3"
          class="border-r border-neutral-lighter flex flex-col h-full min-h-0 max-h-full overflow-hidden max-w-[280px]"
        >
          <FlotoScrollView class="h-full w-full max-h-full">
            <div class="p-2">
              <div
                v-for="module in visibleModules"
                :key="module.key"
                @click="selectRailEntry(module)"
                class="p-3 px-4 mr-2 cursor-pointer transition-colors duration-200 rounded-lg mb-2"
                :class="[
                  selectedModule === module.key
                    ? 'bg-[var(--primary-hover)]'
                    : 'border-neutral-lighter hover:bg-neutral-lightest',
                  module.parentKey ? 'ml-4' : '',
                ]"
              >
                <div class="flex items-center justify-between w-full">
                  <div class="flex flex-col flex-1">
                    <h6
                      class="text-md font-medium mb-0"
                      :class="
                        selectedModule === module.key ? 'text-primary' : 'text-neutral-darker'
                      "
                    >
                      {{ t(module.name) }}
                    </h6>
                    <p class="text-sm text-neutral mb-0">
                      {{ t('tools_info', { count: module.toolCount }) }}
                    </p>
                  </div>
                  <div class="flex items-center gap-2 flex-shrink-0">
                    <MBadge
                      v-if="getSelectedCount(module.key) > 0"
                      :count="getSelectedCount(module.key)"
                      :class="['square-badge', { 'badge-active': selectedModule === module.key }]"
                    >
                      <span />
                    </MBadge>
                    <MIcon
                      name="chevron-right"
                      size="md"
                      class="transition-transform"
                      :class="[
                        selectedModule === module.key ? 'text-primary' : 'text-neutral',
                        module.isParent && expandedParents.has(module.key) ? 'rotate-90' : '',
                      ]"
                    />
                  </div>
                </div>
              </div>
            </div>
          </FlotoScrollView>
        </MCol>

        <MCol :size="9" class="flex flex-col h-full min-h-0 max-h-full overflow-hidden">
          <div class="mb-2 px-4">
            <MInput
              id="search-box"
              v-model="toolSearchQuery"
              class="w-full"
              :placeholder="t('search')"
            >
              <template #prefix>
                <MIcon name="search" />
              </template>
            </MInput>
          </div>
          <FlotoScrollView :key="selectedModule" class="h-full w-full max-h-full">
            <div class="min-h-full p-4">
              <div v-if="selectedModule && filteredTools.length > 0">
                <div v-for="group in filteredGroups" :key="group.name" class="mb-2">
                  <div
                    class="sticky top-0 z-10 bg-page py-2 mb-2 text-sm font-medium text-neutral-darker"
                  >
                    {{ group.name }}
                  </div>
                  <MRow :gutter="16">
                    <MCol
                      v-for="tool in group.tools"
                      :key="tool.id"
                      :size="6"
                      class="mb-4 flex flex-col"
                    >
                      <MCard class="bg-neutral-lightest w-full flex flex-col flex-1 h-full p-4">
                        <div class="flex items-center gap-3 mb-3 relative">
                          <div
                            class="w-10 h-10 rounded-lg flex items-center bg-neutral-darker justify-center flex-shrink-0"
                          >
                            <MIcon :name="tool.icon" size="md" class="!text-white" />
                          </div>
                          <h6 class="mb-0 text-lg font-medium flex-1">
                            {{ tool.name }}
                          </h6>
                          <MButton
                            v-if="!selectedToolIds.has(tool.id)"
                            variant="transparent"
                            class="!flex items-center justify-center small-icon-button"
                            @click="toggleTool(tool.id)"
                            :disabled="
                              disabled ||
                              selectedToolIds.size >= 30 ||
                              disabledTools.includes(tool.id)
                            "
                          >
                            <MIcon name="plus" size="md" class="text-neutral-ligher" />
                          </MButton>
                          <MButton
                            v-else
                            variant="transparent"
                            class="small-icon-button !flex items-center justify-center"
                            @click="toggleTool(tool.id)"
                            :disabled="disabled"
                          >
                            <MIcon name="trash-alt" size="md" class="text-error" />
                          </MButton>
                        </div>
                        <p
                          class="text-md !text-neutral-ligher leading-normal mb-0 line-clamp-2 flex-1"
                        >
                          {{ tool.description }}
                        </p>
                      </MCard>
                    </MCol>
                  </MRow>
                </div>
              </div>
              <div v-else class="flex items-center justify-center h-full min-h-[400px]">
                <FlotoNoData :description="t('no_tools_available')" />
              </div>
            </div>
          </FlotoScrollView>
        </MCol>
      </MRow>
    </div>

    <template #actions="{ hide }">
      <div
        class="flex items-center justify-between w-full p-4 px-6 border-t border-neutral-lighter"
      >
        <div class="flex items-center flex-1">
          <span class="text-sm text-neutral mr-4">
            {{ t('selected_tools_info', { count: selectedToolIds.size }) }}
          </span>
          <MButton
            variant="link"
            @click="selectedToolIds.clear()"
            :disabled="disabled || selectedToolIds.size === 0"
            class="text-error"
          >
            {{ t('clear_all') || 'Clear All' }}
          </MButton>
        </div>
        <div class="flex items-center gap-2">
          <MButton variant="default" @click="hide">
            {{ t('cancel') }}
          </MButton>
          <MButton v-if="!disabled" variant="primary" @click="handleAdd">
            {{ t('add') }}
          </MButton>
        </div>
      </div>
    </template>
  </FlotoDrawer>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { computed, ref, watch } from 'vue'

defineOptions({ name: 'ToolsSelectionDrawer' })

const props = defineProps({
  open: { type: Boolean, default: false },
  selectedTools: { type: Array, default: () => [] },
  modules: { type: Array, default: () => [] },
  tools: { type: Object, default: () => ({}) },
  groups: { type: Object, default: () => ({}) },
  disabled: { type: Boolean, default: false },
  disabledTools: { type: Array, default: () => [] },
})

const emit = defineEmits(['update:open', 'update:selectedTools', 'add'])
const { t } = useI18n()

const selectedModule = ref(null)
const expandedParents = ref(new Set())
const toolSearchQuery = ref('')
const selectedToolIds = ref(new Set(props.selectedTools))

watch(
  () => props.selectedTools,
  (val) => (selectedToolIds.value = new Set(val)),
  { deep: true }
)
watch(
  () => props.open,
  (open) => open && (toolSearchQuery.value = '')
)
watch(
  () => props.modules,
  (mods) => {
    if (
      mods?.length &&
      (!selectedModule.value || !mods.find((m) => m.key === selectedModule.value))
    ) {
      // a parent is a heading, never a pane — open on the first entry that has tools of its own
      const first = mods.find((m) => !m.isParent) || mods[0]
      selectedModule.value = first.key
      if (first.parentKey) expandedParents.value.add(first.parentKey)
    }
  },
  { immediate: true }
)

// a child row shows only while its parent is open
const visibleModules = computed(() =>
  props.modules.filter((m) => !m.parentKey || expandedParents.value.has(m.parentKey))
)

const selectRailEntry = (module) => {
  if (!module.isParent) {
    selectedModule.value = module.key
    return
  }
  const open = new Set(expandedParents.value)
  if (open.has(module.key)) open.delete(module.key)
  else {
    open.add(module.key)
    selectedModule.value = module.childKeys?.[0] || selectedModule.value
  }
  expandedParents.value = open
}

const matchesSearch = (tool) => {
  if (!toolSearchQuery.value) return true
  const q = toolSearchQuery.value.toLowerCase()
  return tool.name.toLowerCase().includes(q) || tool.description.toLowerCase().includes(q)
}

// search runs inside the sections and drops the ones it empties
const filteredGroups = computed(() =>
  (props.groups[selectedModule.value] || [])
    .map((group) => ({ name: group.name, tools: group.tools.filter(matchesSearch) }))
    .filter((group) => group.tools.length > 0)
)

const filteredTools = computed(() =>
  (props.tools[selectedModule.value] || []).filter(matchesSearch)
)

const getSelectedCount = (key) => {
  const parent = props.modules.find((m) => m.key === key && m.isParent)
  const keys = parent ? parent.childKeys || [] : [key]
  const counted = new Set()
  keys.forEach((k) =>
    (props.tools[k] || []).forEach((t) => selectedToolIds.value.has(t.id) && counted.add(t.id))
  )
  return counted.size
}

const toggleTool = (id) => {
  if (selectedToolIds.value.has(id)) selectedToolIds.value.delete(id)
  else selectedToolIds.value.add(id)
}

const handleAdd = () => {
  const list = Array.from(selectedToolIds.value)
  emit('update:selectedTools', list)
  emit('add', list)
  emit('update:open', false)
}
</script>

<style scoped>
:deep(.square-badge) {
  color: inherit;
}

:deep(.square-badge .ant-badge-count) {
  border-radius: 4px !important;
  min-width: 20px;
  height: 20px;
  line-height: 20px;
  padding: 0 6px;
  background: var(--page-text-color) !important;
  color: var(--page-background-color) !important;
}

:deep(.square-badge.badge-active .ant-badge-count) {
  background: var(--primary) !important;
  color: var(--page-background-color) !important;
}
</style>
