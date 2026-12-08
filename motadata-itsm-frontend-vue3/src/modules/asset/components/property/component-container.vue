<template>
  <FlotoContentLoader :loading="loading">
    <!-- `detail-v2-tab-fill`: the shell caps this pane at the column height so
         only .hw-sections scrolls; toolbar and rail stay put, as in the reference. -->
    <div class="detail-v2-tab-fill flex flex-col flex-1 min-h-0 overflow-hidden">
      <div class="flex shrink-0 gap-3 items-center pb-3">
        <MTooltip placement="top">
          <template #trigger>
            <MButton
              variant="neutral-lighter"
              shape="circle"
              :shadow="false"
              :aria-label="tc('component', 2)"
              @click="railOpen = !railOpen"
            >
              <MIcon name="list" size="md" class="text-primary" />
            </MButton>
          </template>
          {{ tc('component', 2) }}
        </MTooltip>
        <!-- TODO: find-in-properties search hidden for now; uncomment to restore.
        <MInput
          v-model="fieldSearch"
          class="hw-search flex-1 max-w-[420px]"
          :placeholder="`${t('find_in_properties')}...`"
          @enterKey="step($event.shiftKey ? -1 : 1)"
          @keydown.esc="fieldSearch = ''"
        >
          <template #prefix>
            <MIcon name="lucide-search" size="md" class="text-detail-faint" />
          </template>
          <template v-if="query" #suffix>
            <div class="flex gap-0.5 items-center">
              <span
                class="px-1.5 text-sm tabular-nums"
                :class="matchCount ? 'text-detail-secondary' : 'text-detail-faint'"
              >
                {{
                  matchCount
                    ? t('match_position', { current: activeIndex + 1, total: matchCount })
                    : t('no_results')
                }}
              </span>
              <MTooltip placement="top">
                <template #trigger>
                  <MButton
                    variant="transparent"
                    shape="circle"
                    size="small"
                    :shadow="false"
                    :disabled="!matchCount"
                    :aria-label="t('previous_match')"
                    @click="step(-1)"
                  >
                    <MIcon name="lucide-chevron-up" size="sm" />
                  </MButton>
                </template>
                {{ t('previous_match') }}
              </MTooltip>
              <MTooltip placement="top">
                <template #trigger>
                  <MButton
                    variant="transparent"
                    shape="circle"
                    size="small"
                    :shadow="false"
                    :disabled="!matchCount"
                    :aria-label="t('next_match')"
                    @click="step(1)"
                  >
                    <MIcon name="lucide-chevron-down" size="sm" />
                  </MButton>
                </template>
                {{ t('next_match') }}
              </MTooltip>
              <MTooltip placement="top">
                <template #trigger>
                  <MButton
                    variant="transparent"
                    shape="circle"
                    size="small"
                    :shadow="false"
                    :aria-label="t('clear_search')"
                    @click="fieldSearch = ''"
                  >
                    <MIcon name="lucide-x" size="sm" />
                  </MButton>
                </template>
                {{ t('clear_search') }}
              </MTooltip>
            </div>
          </template>
        </MInput>
        -->
      </div>

      <div class="flex flex-1 gap-4 min-h-0 mt-2">
        <!-- Jump rail: one entry per component group, the open one tinted. -->
        <div v-if="railOpen" class="flex flex-col shrink-0 w-[210px] min-h-0 pb-4">
          <div
            ref="railCardRef"
            class="max-h-full py-1 overflow-y-auto bg-[var(--widget-background)] border border-[var(--detail-border)] rounded-[10px] shadow-[0_1px_2px_rgba(0,0,0,0.05)]"
          >
            <MButton
              v-for="tab in allTabs"
              :key="tab.type"
              :ref="(el) => setRailRef(tab.type, el)"
              variant="text"
              block
              :shadow="false"
              :rounded="false"
              class="hw-rail-item !flex gap-2 !rounded-none items-center !h-auto !px-4 !py-2 !text-body font-500 !text-left"
              :class="
                activeType === tab.type
                  ? 'is-active'
                  : '!text-[var(--detail-text)] hover:!bg-[var(--detail-surface)]'
              "
              @click="jumpTo(tab.type)"
            >
              <MIcon
                :name="componentIcon(tab.type)"
                size="md"
                class="hw-rail-icon shrink-0 text-primary"
              />
              <span class="min-w-0 flex-1 truncate">{{ tab.title }}</span>
            </MButton>
          </div>
        </div>

        <div ref="sectionsRef" class="flex-1 min-w-0 min-h-0 pb-1 overflow-y-auto">
          <section
            v-for="tab in allTabs"
            :key="tab.type"
            :ref="(el) => setSectionRef(tab.type, el)"
            class="hw-section mb-3 bg-[var(--widget-background)] border border-[var(--detail-border)] rounded-[10px]"
            :data-type="tab.type"
          >
            <div class="flex gap-2 items-center justify-between px-4 py-3">
              <MButton
                variant="text"
                :shadow="false"
                :rounded="false"
                class="!flex flex-1 gap-2 items-center min-w-0 !h-auto !p-0 !text-left hover:!bg-transparent"
                @click="toggle(tab.type)"
              >
                <MIcon :name="componentIcon(tab.type)" size="md" class="shrink-0 text-primary" />
                <h3 class="detail-section-title">{{ tab.title }}</h3>
                <!-- `!inline-flex` beats Ant's `.ant-btn > span { inline-block }`, which
                     un-centres the number; `!text-*` beats the global span colour inherit. -->
                <span
                  v-if="itemCounts[tab.type] > 1"
                  class="!inline-flex shrink-0 items-center justify-center h-6 min-w-6 px-1.5 rounded-full text-sm font-semibold leading-none !text-[var(--detail-text-secondary)] bg-[var(--grid-header-hover-bg)]"
                >
                  {{ itemCounts[tab.type] }}
                </span>
                <span
                  v-if="query && sectionHits[tab.type]"
                  class="!inline-flex shrink-0 items-center justify-center h-6 min-w-6 px-1.5 rounded-full text-sm font-semibold leading-none !text-[var(--detail-text)] bg-[var(--severity-warning-lightest)]"
                >
                  {{ sectionHits[tab.type] }}
                </span>
              </MButton>
              <div class="flex shrink-0 gap-2 items-center">
                <MTooltip v-if="canAdd(tab.type)" placement="top">
                  <template #trigger>
                    <MButton
                      variant="default"
                      shape="circle"
                      :shadow="false"
                      class="!border-transparent !bg-[var(--primary)]"
                      :aria-label="t('add_type', { type: tab.title })"
                      @click="create(tab.type)"
                    >
                      <MIcon name="lucide-plus" size="md" class="text-inverse" />
                    </MButton>
                  </template>
                  {{ t('add_type', { type: tab.title }) }}
                </MTooltip>
                <MButton
                  variant="transparent"
                  shape="circle"
                  :shadow="false"
                  :aria-label="tab.title"
                  @click="toggle(tab.type)"
                >
                  <MIcon
                    name="lucide-chevron-down"
                    size="md"
                    class="transition-transform"
                    :class="{ 'rotate-180': isOpen(tab.type) }"
                  />
                </MButton>
              </div>
            </div>
            <div v-if="isOpen(tab.type)" class="px-4 pb-4">
              <ComponentListContainer
                :ref="(el) => setListRef(tab.type, el)"
                headerless
                :resource-id="resourceId"
                :resource="resource"
                :can-edit="!disabled"
                :can-create="!disabled"
                :can-delete="!disabled"
                :type="tab.type"
                :fetch-fn="(qual, limit, offset) => fetchData(tab.type, qual, limit, offset)"
                :create-fn="(data) => createData(tab.type, data)"
                :update-fn="updateData"
                :delete-fn="(id) => deleteData(tab.type, id)"
                :module-name="moduleName"
                @items-change="setItemCount(tab.type, $event.length)"
              />
            </div>
          </section>
        </div>
      </div>
    </div>
  </FlotoContentLoader>
</template>

<script setup>
import { ref, computed, watch, provide, nextTick, onMounted, onBeforeUnmount } from 'vue'
import { useCustomRulesComputed } from '@/state/custom-rules/helpers'
import {
  createAssetComponentApi,
  updateAssetComponentApi,
  searchAssetComponentsApi,
  deleteAssetComponentApi,
} from '../../asset-api'
import {
  MOBILE_APPLICATION_COMPONENT,
  PROCESS_COMPONENT,
  propertyComponentFieldMap,
  SOFTWARE_COMPONENT,
  USER_COMPONENT,
} from '../../helpers/asset'
import ComponentListContainer from '../propery-component-list/propery-component-list-container.vue'
import { FIELD_HIGHLIGHT_KEY } from '../propery-component-list/field-search-key'
import { componentIcon } from '../propery-component-list/component-icons'
import { useI18n } from '@/composables/useI18n'

defineOptions({
  name: 'ComponentContainer',
})

const props = defineProps({
  resourceId: { type: Number, required: true },
  resource: { type: Object, required: true },
  assetConfigInfo: { type: Object, required: true },
  disabled: { type: Boolean, default: false },
  moduleName: { type: String, required: true },
})

const emit = defineEmits(['refresh'])

const { t, __tc, tc } = useI18n()

const customRulesComputed = useCustomRulesComputed()

const loading = ref(false)
const railOpen = ref(true)
const openTypes = ref(new Set())
const sectionsRef = ref(null)
const railCardRef = ref(null)
const sectionRefs = {}
const listRefs = {}
const railRefs = {}
// Which group the rail marks: the one on screen, kept in step by syncActiveType.
const activeType = ref('')

// Find-in-page over every section's field grid. The list items mark the hits
// through FIELD_HIGHLIGHT_KEY; this tab counts the marks and steps through them.
const fieldSearch = ref('')
const query = computed(() => fieldSearch.value.trim().toLowerCase())
provide(FIELD_HIGHLIGHT_KEY, query)

const horizontalTabs = computed(() => {
  return props.assetConfigInfo.component.filter(
    (c) =>
      [SOFTWARE_COMPONENT, USER_COMPONENT, MOBILE_APPLICATION_COMPONENT, PROCESS_COMPONENT].indexOf(
        c
      ) === -1
  )
})

// Discovered accounts close the list.
const hasUsers = computed(() => props.assetConfigInfo.component.includes(USER_COMPONENT))

const allTabs = computed(() => [
  ...horizontalTabs.value.map((p) => ({
    type: p,
    title: __tc(p),
    key: p,
  })),
  ...(hasUsers.value ? [{ type: USER_COMPONENT, title: tc('user', 2), key: USER_COMPONENT }] : []),
])

// The first group starts open, as in the reference; the rest load on demand.
watch(
  allTabs,
  (tabs) => {
    if (!openTypes.value.size && tabs.length) {
      openTypes.value = new Set([tabs[0].type])
    }
  },
  { immediate: true }
)

const isOpen = (type) => openTypes.value.has(type)

// Per-group item counts from each list. An empty group's empty state owns the
// add control, so its header drops the "+" until something exists.
const itemCounts = ref({})
const componentFieldMap = propertyComponentFieldMap()
// Mirrors the list toolbar's rule: a type can forbid adding or cap its rows
// (BIOS, OS… allow one). A capped group stays without "+" until its count loads.
const canAdd = (type) => {
  const { canCreate, maxCreation } = componentFieldMap[type] || {}
  const count = itemCounts.value[type]
  if (props.disabled || !canCreate || count === 0) return false
  return !maxCreation || maxCreation > count
}
function setItemCount(type, count) {
  itemCounts.value = { ...itemCounts.value, [type]: count }
}

function toggle(type) {
  const next = new Set(openTypes.value)
  if (next.has(type)) next.delete(type)
  else next.add(type)
  openTypes.value = next
}

function setSectionRef(type, el) {
  sectionRefs[type] = el
}
function setRailRef(type, el) {
  railRefs[type] = el?.$el ?? el
}
function setListRef(type, el) {
  listRefs[type] = el
}

// .hw-sections is the only scroller here, so positions are measured against
// its own top rather than hunted for up the ancestor chain.
const JUMP_GAP = 8

function contentTop() {
  return sectionsRef.value ? sectionsRef.value.getBoundingClientRect().top : 0
}

function scrollToSection(type) {
  const section = sectionRefs[type]
  const scroller = sectionsRef.value
  if (!section || !scroller) return
  const top = scroller.scrollTop + section.getBoundingClientRect().top - contentTop() - JUMP_GAP
  if (typeof scroller.scrollTo === 'function') {
    scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  } else {
    scroller.scrollTop = Math.max(0, top)
  }
}

// How long a jump owns the scroll position and the rail's highlight. The spy
// would otherwise re-point at whichever group passes under the toolbar while the
// smooth scroll runs.
const JUMP_SETTLE_MS = 900
let spyPausedUntil = 0

function jumpTo(type) {
  if (!openTypes.value.has(type)) toggle(type)
  // Answer the click immediately rather than waiting for the scroll to land.
  activeType.value = type
  spyPausedUntil = Date.now() + JUMP_SETTLE_MS
  nextTick(() => {
    scrollToSection(type)
    const section = sectionRefs[type]
    if (!section || typeof ResizeObserver === 'undefined') return
    // Opening a group loads its list, which grows the section and moves the
    // target out from under the scroll already running. Follow that growth
    // rather than betting on a single delay being long enough.
    const observer = new ResizeObserver(() => {
      scrollToSection(type)
      activeType.value = type
    })
    observer.observe(section)
    setTimeout(() => observer.disconnect(), JUMP_SETTLE_MS)
  })
}

// Scrolls the rail alone. scrollIntoView would walk every scrollable ancestor
// and drag the tab body back with it, which pinned the page a few lines down.
function revealInRail(el) {
  const card = railCardRef.value
  if (!card || !el) return
  const cardBox = card.getBoundingClientRect()
  const itemBox = el.getBoundingClientRect()
  if (itemBox.top < cardBox.top) {
    card.scrollTop -= cardBox.top - itemBox.top
  } else if (itemBox.bottom > cardBox.bottom) {
    card.scrollTop += itemBox.bottom - cardBox.bottom
  }
}

// The rail follows what is on screen, as the reference does, rather than what
// happens to be expanded.
function syncActiveType() {
  if (Date.now() < spyPausedUntil) return
  const types = allTabs.value.map((tab) => tab.type)
  const threshold = contentTop() + JUMP_GAP + 1
  let current = types[0]
  types.forEach((type) => {
    const section = sectionRefs[type]
    if (section && section.getBoundingClientRect().top <= threshold) current = type
  })
  if (current && current !== activeType.value) {
    activeType.value = current
    revealInRail(railRefs[current])
  }
}

let spyScroller = null

function attachSpy() {
  observeMatches()
  if (spyScroller || !sectionsRef.value) return
  spyScroller = sectionsRef.value
  spyScroller.addEventListener('scroll', syncActiveType, { passive: true })
  syncActiveType()
}

// The scroller renders once the loader clears, which may be after mount.
watch(sectionsRef, () => nextTick(attachSpy))
onMounted(() => nextTick(attachSpy))

onBeforeUnmount(() => {
  spyScroller?.removeEventListener('scroll', syncActiveType)
  spyScroller = null
  matchObserver?.disconnect()
  matchObserver = null
  if (matchFrame) cancelAnimationFrame(matchFrame)
})

// ── Find-in-page ─────────────────────────────────────────
// Hits are the <mark>s the items render, read back from the DOM in document
// order: lists load on their own schedule, so a mutation observer recounts as
// they arrive rather than every item reporting up.
const matchEls = ref([])
const activeIndex = ref(0)
const matchCount = computed(() => matchEls.value.length)
const sectionHits = computed(() => {
  const hits = {}
  matchEls.value.forEach((el) => {
    const type = el.closest('.hw-section')?.dataset.type
    if (type) hits[type] = (hits[type] || 0) + 1
  })
  return hits
})

function refreshMatches() {
  const scroller = sectionsRef.value
  matchEls.value =
    query.value && scroller ? Array.from(scroller.querySelectorAll('.hw-section mark')) : []
  if (activeIndex.value >= matchEls.value.length) activeIndex.value = 0
}

let matchObserver = null
let matchFrame = 0
function observeMatches() {
  if (matchObserver || !sectionsRef.value || typeof MutationObserver === 'undefined') return
  matchObserver = new MutationObserver(() => {
    if (!query.value || matchFrame) return
    matchFrame = requestAnimationFrame(() => {
      matchFrame = 0
      refreshMatches()
    })
  })
  matchObserver.observe(sectionsRef.value, { childList: true, subtree: true, characterData: true })
}

function step(delta) {
  const n = matchCount.value
  if (!n) return
  activeIndex.value = (activeIndex.value + delta + n) % n
}

// Searching opens every group so its list loads and its hits count; clearing
// restores what the reader had open before.
let openTypesBeforeSearch = null
watch(query, (q, prev) => {
  if (q && !prev) {
    openTypesBeforeSearch = openTypes.value
    openTypes.value = new Set(allTabs.value.map((tab) => tab.type))
  } else if (!q && prev && openTypesBeforeSearch) {
    openTypes.value = openTypesBeforeSearch
    openTypesBeforeSearch = null
  }
  activeIndex.value = 0
  nextTick(refreshMatches)
})

function revealMatch(el) {
  const scroller = sectionsRef.value
  if (!el || !scroller) return
  const box = el.getBoundingClientRect()
  const top =
    scroller.scrollTop + box.top - contentTop() - scroller.clientHeight / 2 + box.height / 2
  spyPausedUntil = Date.now() + JUMP_SETTLE_MS
  if (typeof scroller.scrollTo === 'function') {
    scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
  } else {
    scroller.scrollTop = Math.max(0, top)
  }
}

watch([matchEls, activeIndex], ([els, index], [prevEls, prevIndex]) => {
  prevEls?.[prevIndex]?.classList.remove('is-active')
  const el = els[index]
  if (!el) return
  el.classList.add('is-active')
  const type = el.closest('.hw-section')?.dataset.type
  if (type) activeType.value = type
  revealMatch(el)
})

// A collapsed section has no list mounted yet, so open it first.
function create(type) {
  if (!openTypes.value.has(type)) toggle(type)
  nextTick(() => listRefs[type]?.showCreateForm())
}

const fetchData = (componentType, qual, limit, offset) => {
  return searchAssetComponentsApi(
    props.moduleName,
    [],
    props.resourceId,
    componentType,
    limit,
    offset
  )
}

const createData = (componentType, data) => {
  return createAssetComponentApi(props.moduleName, props.resourceId, {
    ...data,
    type: componentType,
  })
}

const updateData = (data) => {
  const askForApproval = customRulesComputed[`${props.moduleName}AskForApproval`]?.value

  const message = askForApproval ? tc('your_request_is_submitted_for_approval') : undefined
  return updateAssetComponentApi(props.moduleName, data, message).then((data) => {
    if (
      askForApproval &&
      props.resource.checkerApprovalStatus &&
      props.resource.checkerApprovalStatus !== 'pre_approved'
    ) {
      emit('refresh', ['approval'])
    }
    return data
  })
}

const deleteData = (componentType, id) => {
  return deleteAssetComponentApi(props.moduleName, componentType, id)
}
</script>

<style lang="less" scoped>
.hw-search :deep(.ant-input-affix-wrapper) {
  padding: 8px 12px;
  font-size: var(--text-body);
  color: var(--detail-text);
  border-color: var(--border-color);
  border-radius: 4px;
}

/* Hits keep the global <mark> look; only the one in focus stands out. */
.hw-section :deep(mark.is-active) {
  color: var(--detail-text);
  background: var(--severity-warning);
}

/* Icon colour doesn't actually change on active (kept as-is, zero behaviour change). */
.hw-rail-item.is-active {
  color: var(--primary);
  background: var(--primary-faded-bg);

  .hw-rail-icon {
    color: var(--primary);
  }
}
</style>
