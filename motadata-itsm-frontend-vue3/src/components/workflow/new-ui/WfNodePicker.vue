<template>
  <!-- Redesigned "Node Selection" drawer. Re-skin only: reuses the existing
       supportNodeActionData flow, lazy per-category action loading, licence
       filtering and the same `node-selected` emit. UX:
         • sectioned flat list (Conditional Flows / ITSM Modules / Asset & CMDB / Utilities)
         • flow nodes select on click; a module opens an MPopover flyout (click)
           of its inner node actions to the LEFT of the row
         • each node has an MPopover (hover) showing the colourful info card
       MPopover handles positioning / portalling, so no manual Teleport. -->
  <FlotoDrawer
    :open="isDrawerOpen"
    width="40%"
    :scrolled-content="false"
    :get-container="getSidePane"
    :mask="false"
    @show="handleShow"
    @hide="hide"
  >
    <template #trigger="triggerSlotData">
      <slot name="trigger" :trigger-slot-data="triggerSlotData" :open="show" />
    </template>

    <template #title>
      <div class="flex flex-col">
        <span class="text-(length:--wf-text-14) font-medium wf-text-primary">{{
          __t('node_selection')
        }}</span>
        <span class="text-sm page-secondary-text-color">
          {{ __t('pick_a_step_to_add_to_your_workflow') }}
        </span>
      </div>
    </template>

    <FlotoFormItem
      ref="searchBox"
      v-model="searchTerm"
      class="wf-picker__search bg-neutral-lightest rounded-lg"
      :placeholder="__t('workflow_search_node')"
      @keydown.enter.prevent="onSearchEnter"
    >
      <template #prefix>
        <MIcon name="search" class="text-neutral-light" aria-hidden="true" />
      </template>
    </FlotoFormItem>

    <MTab
      v-show="!isSearching"
      v-model:activeKey="currentTabKey"
      size="small"
      class="wf-picker__tabs mb-2"
    >
      <MTabPane v-for="tab in tabBar" :key="tab.key">
        <template #tab
          ><span>{{ __t(tab.labelKey) }}</span></template
        >
      </MTabPane>
    </MTab>

    <FlotoScrollView ref="listScrollRef" class="wf-picker__list h-full">
      <div class="pb-24">
        <!-- While searching: a flat, command-palette list of matching steps —
             categories AND their inner actions, across every tab. Each result is
             directly selectable (no flyout); Enter picks the top one. -->
        <template v-if="isSearching">
          <MPopover
            v-for="r in searchResults"
            :key="r.id"
            trigger="hover"
            placement="left"
            overlay-class-name="wf-info-overlay"
            :get-popup-container="bodyContainer"
          >
            <template #trigger>
              <MButton
                variant="transparent"
                class="wf-picker-row flex w-full text-left items-center gap-2 !px-1 !py-1.5 mb-1 rounded-lg cursor-pointer wf-hover-surface"
                @click="onResultClick(r)"
              >
                <span class="flex shrink-0 justify-center w-5 text-neutral-light mt-1"
                  ><MIcon :name="r.cat.icon || 'cube'" size="lg" aria-hidden="true"
                /></span>
                <span class="flex flex-1 flex-col min-w-0">
                  <span class="text-(length:--wf-text-13) font-medium wf-text-primary mb-0.5">{{
                    r.label
                  }}</span>
                  <span class="text-(length:--wf-text-11) leading-snug text-neutral-light">{{
                    r.sublabel
                  }}</span>
                </span>
              </MButton>
            </template>
            <template #content>
              <WfNodeInfoPopover v-bind="infoForResult(r)" tail="none" />
            </template>
          </MPopover>
          <div
            v-if="!searchResults.length"
            class="px-3 py-6 text-center text-sm text-neutral-light"
          >
            {{ t('no_data') }}
          </div>
        </template>

        <template v-else>
          <div v-for="section in visibleSections" :key="section.key" class="mb-3">
            <div class="pt-3 pb-2 text-(length:--wf-text-11) font-medium page-secondary-text-color">
              {{ __t(section.labelKey) }}
            </div>

            <template v-for="cat in section.items" :key="cat.key">
              <!-- Leaf flow node: hover info popover, click selects. -->
              <MPopover
                v-if="isLeaf(cat)"
                trigger="hover"
                placement="left"
                overlay-class-name="wf-info-overlay"
                :get-popup-container="bodyContainer"
              >
                <template #trigger>
                  <MButton
                    variant="transparent"
                    class="wf-picker-row flex w-full text-left items-center gap-2 !px-1 !py-1.5 mb-1 rounded-lg cursor-pointer wf-hover-surface"
                    @click="onLeafClick(cat)"
                  >
                    <span
                      class="flex shrink-0 items-center justify-center w-5 text-neutral-light mt-1"
                      ><MIcon :name="cat.icon || 'cube'" size="lg" aria-hidden="true"
                    /></span>
                    <span class="flex flex-1 flex-col min-w-0">
                      <span class="text-(length:--wf-text-13) font-medium wf-text-primary mb-0.5">{{
                        tc(cat.label)
                      }}</span>
                      <span class="text-(length:--wf-text-11) leading-snug text-neutral-light">{{
                        getCategoryShort(cat.key)
                      }}</span>
                    </span>
                  </MButton>
                </template>
                <template #content>
                  <WfNodeInfoPopover v-bind="infoForCategory(cat)" tail="none" />
                </template>
              </MPopover>

              <!-- Module: click flyout of inner node actions. -->
              <MPopover
                v-else
                :open="openModuleKey === cat.key"
                trigger="hover"
                placement="leftTop"
                overlay-class-name="wf-flyout-overlay"
                :get-popup-container="bodyContainer"
                @update:open="(v) => toggleModule(cat, v)"
              >
                <template #trigger>
                  <MButton
                    variant="transparent"
                    class="wf-picker-row group flex w-full text-left items-center gap-2 !px-1 !py-1.5 mb-1 rounded-lg cursor-pointer wf-hover-surface"
                    :class="{
                      'bg-neutral-lightest': openModuleKey === cat.key,
                      'is-open': openModuleKey === cat.key,
                    }"
                    :aria-expanded="openModuleKey === cat.key"
                    @keydown.enter.space.prevent="toggleModule(cat, openModuleKey !== cat.key)"
                  >
                    <!-- Left icon: module glyph normally; swaps to a back chevron on
                       hover / while the flyout is open (the flyout opens to the left). -->
                    <span
                      class="flex shrink-0 items-center justify-center w-5 text-neutral-light mt-1"
                    >
                      <MIcon
                        :name="cat.icon || 'cube'"
                        size="lg"
                        class="wf-module-glyph"
                        aria-hidden="true"
                      />
                      <MIcon
                        name="chevron-left"
                        size="lg"
                        class="wf-module-back"
                        aria-hidden="true"
                      />
                    </span>
                    <span class="flex flex-1 flex-col min-w-0">
                      <span class="text-(length:--wf-text-13) font-medium wf-text-primary mb-0.5">{{
                        tc(cat.label)
                      }}</span>
                      <span class="text-(length:--wf-text-11) leading-snug text-neutral-light">{{
                        getCategoryShort(cat.key)
                      }}</span>
                    </span>
                  </MButton>
                </template>

                <template #content>
                  <div class="flex flex-col w-75 max-h-100">
                    <div class="flex-1 min-h-0 overflow-y-auto">
                      <MPopover
                        v-for="action in actionsOf(cat)"
                        :key="action"
                        trigger="hover"
                        placement="left"
                        overlay-class-name="wf-info-overlay"
                        :get-popup-container="bodyContainer"
                      >
                        <template #trigger>
                          <MButton
                            variant="transparent"
                            class="wf-picker-row wf-flyout-row block w-full text-left text-(length:--wf-text-13) wf-text-primary cursor-pointer"
                            @click="emitSelect(cat, action)"
                          >
                            {{ getActionDisplayName(action, cat.key) }}
                          </MButton>
                        </template>
                        <template #content>
                          <WfNodeInfoPopover v-bind="infoForAction(cat, action)" tail="none" />
                        </template>
                      </MPopover>
                      <div
                        v-if="!actionsOf(cat).length"
                        class="px-3 py-2 text-xs text-neutral-light"
                      >
                        {{ t('no_data') }}
                      </div>
                    </div>
                  </div>
                </template>
              </MPopover>
            </template>
          </div>
          <div v-if="!visibleSections.length" class="px-3 py-4 text-xs text-neutral-light">
            {{ t('no_data') }}
          </div>
        </template>
      </div>
    </FlotoScrollView>
  </FlotoDrawer>
</template>

<script setup>
import { ref, computed, inject, nextTick, onBeforeUnmount, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useLicenseComputed } from '@/state/license/helpers'
import { getActionDisplayName as getActionDisplayNameUtil } from '@data/advanced-workflow'
import { getNodeInfoForCategory } from './data/node-info'
import { PICKER_SECTIONS, getCategoryShort, canonicalCategoryKey } from './data/picker-sections'
import WfNodeInfoPopover from './WfNodeInfoPopover.vue'

defineOptions({ name: 'WfNodePicker' })

const { t, tc, __t } = useI18n()
const { availableModules: availableModulesInLicense } = useLicenseComputed()

const canvasContext = inject('canvasContext')
const workflowContext = inject('workflowContext')

// Part of the legacy picker's API surface (passed by WorkflowNode / LoopNode).
const props = defineProps({
  disabled: { type: Boolean, default: false },
  isDragging: { type: Boolean, default: false },
  // True for the canvas "+" picker: it replaces the edit panel in the shared
  // side pane. The "add next step" picker (nested in the edit panel) leaves it
  // false so it overlays as a sub-flow instead of unmounting its own parent.
  replacesPanel: { type: Boolean, default: false },
})

const emit = defineEmits(['node-selected', 'show', 'hide'])

const searchBox = ref(null)
const searchTerm = ref('')
const isDrawerOpen = ref(false)
const currentTabKey = ref('all')
const openModuleKey = ref(null) // which module flyout is open
const listScrollRef = ref(null)
let focusTimer = null

// Switching the category filter — or changing the search query — should bring the
// list back to the top, otherwise the previous scroll position carries over into
// the (different) filtered list.
watch([currentTabKey, searchTerm], () => {
  nextTick(() => listScrollRef.value?.scrollToTop?.())
})

const bodyContainer = () => document.body

const tabBar = computed(() => [{ key: 'all', labelKey: 'all' }, ...PICKER_SECTIONS])

// Flatten every tab's categories (licence-filtered) into a canonical-key map.
const availableByCanon = computed(() => {
  let rawData = canvasContext.supportNodeActionData
  if (!rawData) return {}
  if (!Array.isArray(rawData)) {
    rawData = Object.keys(rawData).length > 0 ? Object.values(rawData) : []
  }
  const map = {}
  rawData.forEach((tab) => {
    filterCategoriesByLicense(tab.categories || []).forEach((cat) => {
      const ck = canonicalCategoryKey(cat.key)
      if (!map[ck]) map[ck] = cat
    })
  })
  return map
})

const visibleSections = computed(() => {
  const words = searchTerm.value.toLowerCase().split(/\s+/).filter(Boolean)
  const matchRow = (cat) => {
    if (!words.length) return true
    const hay = `${tc(cat.label)} ${getCategoryShort(cat.key)}`.toLowerCase()
    return words.every((w) => hay.includes(w))
  }
  return PICKER_SECTIONS.filter(
    (s) => currentTabKey.value === 'all' || s.key === currentTabKey.value
  )
    .map((s) => ({
      ...s,
      items: s.categories
        .map((k) => availableByCanon.value[k])
        .filter(Boolean)
        .filter(matchRow),
    }))
    .filter((s) => s.items.length)
})

// True once the user has typed a query.
const isSearching = computed(() => searchTerm.value.trim().length > 0)

// Command-palette results. While searching we ignore the active tab and match the
// query against each category's label, its short description AND every inner action
// name — so "incident", "create service request" or "add tasks" all resolve to a
// directly-clickable row instead of returning nothing. De-duped; a result is either
// a leaf node or a specific module action.
const searchResults = computed(() => {
  const words = searchTerm.value.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const matches = (text) => {
    const hay = (text || '').toLowerCase()
    return words.every((w) => hay.includes(w))
  }
  const seen = new Set()
  const results = []
  PICKER_SECTIONS.forEach((section) => {
    section.categories.forEach((key) => {
      const cat = availableByCanon.value[key]
      if (!cat) return
      const catLabel = tc(cat.label)
      // Leaf nodes are few, so match their label OR short description. Modules pull
      // in all their actions only when the module LABEL matches (not the fuzzy
      // description) — otherwise an action qualifies solely on its own name, so
      // "incident" returns "Create Incident", not every action of every module
      // whose description happens to mention incidents.
      const catLabelMatches = matches(catLabel)
      if (isLeaf(cat)) {
        if (!matches(`${catLabel} ${getCategoryShort(cat.key)}`)) return
        const id = `leaf:${cat.key}`
        if (seen.has(id)) return
        seen.add(id)
        results.push({
          id,
          cat,
          action: (cat.actions || [])[0],
          label: catLabel,
          sublabel: getCategoryShort(cat.key),
        })
        return
      }
      actionsOf(cat).forEach((action) => {
        const name = getActionDisplayName(action, cat.key)
        if (!catLabelMatches && !matches(name)) return
        const id = `${cat.key}:${action}`
        if (seen.has(id)) return
        seen.add(id)
        results.push({ id, cat, action, label: name, sublabel: catLabel })
      })
    })
  })
  return results
})

function onResultClick(r) {
  emitSelect(r.cat, r.action)
}

// Enter in the search box selects the top result — quick keyboard flow.
function onSearchEnter() {
  if (isSearching.value && searchResults.value.length) onResultClick(searchResults.value[0])
}

function infoForResult(r) {
  return isLeaf(r.cat) ? infoForCategory(r.cat) : infoForAction(r.cat, r.action)
}

function actionsOf(cat) {
  const live = availableByCanon.value[canonicalCategoryKey(cat.key)]
  return (live && live.actions) || cat.actions || []
}

function isLeaf(cat) {
  return (cat.actions || []).length === 1
}

function getActionDisplayName(action, categoryKey) {
  return getActionDisplayNameUtil(action, categoryKey)
}

function infoForCategory(cat) {
  const acts = cat.actions || []
  if (acts.length === 1) {
    const rich = getNodeInfoForCategory(cat, acts[0])
    if (rich && rich.description) {
      return {
        title: rich.name || tc(cat.label),
        description: rich.description,
        howToUse: rich.howToUse,
        output: rich.output,
      }
    }
  }
  return { title: tc(cat.label), description: getCategoryShort(cat.key) }
}

function infoForAction(cat, action) {
  const rich = getNodeInfoForCategory(cat, action)
  const title = (rich && rich.name) || getActionDisplayName(action, cat.key)
  if (rich && rich.description) {
    return { title, description: rich.description, howToUse: rich.howToUse, output: rich.output }
  }
  return { title, description: getCategoryShort(cat.key) }
}

function onLeafClick(cat) {
  emitSelect(cat, (cat.actions || [])[0])
}

// Open/close the module flyout; lazy-load its actions the first time it opens.
function toggleModule(cat, open) {
  if (open) {
    if (cat.type !== 'flows') canvasContext.setActionNodeSupportedActions(cat.key)
    openModuleKey.value = cat.key
  } else if (openModuleKey.value === cat.key) {
    openModuleKey.value = null
  }
}

function emitSelect(cat, action) {
  const categoryCopy = { ...cat }
  delete categoryCopy.actions
  const interpolatedKey = cat.moduleName.replace(
    '{moduleName}',
    workflowContext.workflow.moduleName
  )
  openModuleKey.value = null
  emit('node-selected', { action, moduleName: interpolatedKey, category: categoryCopy })
  hide()
}

function filterCategoriesByLicense(categoriesList) {
  if (!availableModulesInLicense.value || availableModulesInLicense.value.length === 0) {
    return categoriesList
  }
  return categoriesList.filter((category) => {
    if (['if_else', 'branch', 'merge', 'wait_node', 'loop'].includes(category.key)) return true
    if (['app_action', 'plugin', 'notification', 'http_request', 'user'].includes(category.key))
      return true
    const licenseKey = getLicenseKeyForCategory(category.key)
    if (!licenseKey) return true
    return availableModulesInLicense.value.includes(licenseKey)
  })
}

function getLicenseKeyForCategory(categoryKey) {
  const map = {
    request: 'request',
    problem: 'problem',
    change: 'change',
    release: 'release',
    asset_hardware: 'asset',
    asset_software: 'asset',
    asset_non_it: 'asset',
    asset_movement: 'asset',
    cmdb: 'cmdb',
    remote_deployment: 'deployment',
  }
  return map[categoryKey]
}

// ESC closes the open flyout first (not the whole drawer). Capture phase so it
// runs before the drawer's own keyboard handler.
function onEscCapture(e) {
  if (e.key !== 'Escape' && e.key !== 'Esc') return
  if (openModuleKey.value) {
    e.preventDefault()
    e.stopPropagation()
    if (typeof e.stopImmediatePropagation === 'function') e.stopImmediatePropagation()
    openModuleKey.value = null
  }
}

// Global click capture to close the flyout if the user clicks anywhere outside it
function onOutsideClickCapture(e) {
  if (!openModuleKey.value) return
  // Ignore clicks inside the flyout itself
  if (e.target.closest('.wf-flyout-overlay')) return
  // Ignore clicks on the active trigger button (let the trigger's own logic handle toggling)
  if (e.target.closest('.wf-picker-row[aria-expanded="true"]')) return

  openModuleKey.value = null
}

function show() {
  if (props.disabled) return
  searchTerm.value = ''
  openModuleKey.value = null
  isDrawerOpen.value = true
  emit('show')
  window.removeEventListener('keydown', onEscCapture, true)
  window.addEventListener('keydown', onEscCapture, true)
  window.removeEventListener('click', onOutsideClickCapture, true)
  window.addEventListener('click', onOutsideClickCapture, true)
  // Focus the search AFTER the side pane finishes its open animation (~200ms).
  // Focusing while the pane is still expanding makes the browser scroll the field
  // into view mid-animation, which reads as a full-screen flicker. The delay +
  // preventScroll removes that jump.
  if (focusTimer) clearTimeout(focusTimer)
  focusTimer = setTimeout(() => {
    const input = searchBox.value?.$el?.querySelector?.('input')
    if (input) {
      input.focus({ preventScroll: true })
    } else {
      searchBox.value?.focus?.()
    }
  }, 240)
}

function hide() {
  if (focusTimer) {
    clearTimeout(focusTimer)
    focusTimer = null
  }
  isDrawerOpen.value = false
  searchTerm.value = ''
  openModuleKey.value = null
  if (canvasContext?.pickerOpen) canvasContext.pickerOpen.value = false
  window.removeEventListener('keydown', onEscCapture, true)
  window.removeEventListener('click', onOutsideClickCapture, true)
  emit('hide')
}

function handleShow() {
  if (canvasContext?.pickerOpen) canvasContext.pickerOpen.value = true
  // Independent (canvas) picker takes over the pane → dismiss the edit panel.
  if (props.replacesPanel) canvasContext?.closeEditPanel?.()
  show()
}

// Render the picker into the builder's inline side pane (not a body overlay),
// so the canvas shrinks beside it. Falls back to default if the pane is absent.
const getSidePane = () => document.querySelector('.wf-side-pane') || undefined

// Single-panel pane: if the builder clears `pickerOpen` (because the edit panel
// opened), close this picker too so they never stack.
watch(
  () => canvasContext?.pickerOpen?.value,
  (open) => {
    if (open === false && isDrawerOpen.value) hide()
  }
)

onBeforeUnmount(() => {
  if (focusTimer) clearTimeout(focusTimer)
  window.removeEventListener('keydown', onEscCapture, true)
  window.removeEventListener('click', onOutsideClickCapture, true)
})

defineExpose({ show, hide })
</script>

<style lang="less" src="./wf-overlays.less"></style>
