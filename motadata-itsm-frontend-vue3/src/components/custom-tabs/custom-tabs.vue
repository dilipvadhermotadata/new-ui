<template>
  <div ref="rootRef" class="custom-tabs-root relative min-w-0">
    <div class="custom-tabs">
      <!-- Full strip: only while every tab fits on one line beside the buttons.
           Below that the whole strip becomes the picker below, as the reference
           prototype does in a narrow split panel — wrapping to a second row
           costs the content area a line of height it can't spare there. -->
      <div v-if="!collapsed" class="tab-headers flex" :class="{ bare }">
        <div
          v-for="tab in tabs"
          :key="tab.key"
          tabindex="0"
          :aria-label="tab.label"
          class="tab-header cursor-pointer relative group"
          :class="{ 'active-tab': modelValue === tab.key }"
          @keydown.enter.prevent.stop="$emit('update:modelValue', tab.key)"
          @click="$emit('update:modelValue', tab.key)"
        >
          <div
            class="flex items-center h-8 px-2 rounded border border-gray-200 transition-all duration-700"
          >
            <MIcon v-if="tab.icon" :name="tab.icon" size="lg" class="icon shrink-0" />
            <span class="tab-label truncate" :class="{ 'ml-1': tab.icon }">
              {{ tab.label }}
            </span>
            <span
              v-if="hasCount(tab)"
              class="count-badge ml-1 shrink-0 flex items-center justify-center h-5 px-1.5 rounded text-xs leading-none"
            >
              {{ tab.count }}
            </span>
          </div>
        </div>
      </div>

      <!-- Collapsed strip: one picker carrying the active tab, the rest a click
           away. Same visual weight as an active tab so the row reads unchanged. -->
      <MDropdown v-else placement="bottomLeft" trigger="click">
        <template #trigger>
          <div
            class="tab-header collapsed-tab-trigger active-tab cursor-pointer"
            tabindex="0"
            :aria-label="activeTab?.label"
          >
            <div class="flex items-center h-8 px-2 rounded border border-gray-200">
              <MIcon name="lucide-list-filter" size="lg" class="icon shrink-0" />
              <span class="tab-label ml-1 truncate">
                {{ activeTab?.label }}
              </span>
              <span
                v-if="activeTab && hasCount(activeTab)"
                class="count-badge ml-1 shrink-0 flex items-center justify-center h-5 px-1.5 rounded text-xs leading-none"
              >
                {{ activeTab.count }}
              </span>
              <MIcon name="lucide-chevron-down" size="md" class="icon ml-1 shrink-0" />
            </div>
          </div>
        </template>
        <template #menu>
          <MMenu class="p-1-5" :selectable="false">
            <MMenuItem
              v-for="tab in tabs"
              :key="tab.key"
              @click="$emit('update:modelValue', tab.key)"
            >
              <div class="flex items-center w-full gap-2">
                <MIcon
                  v-if="tab.icon"
                  :name="tab.icon"
                  size="lg"
                  class="shrink-0"
                  :class="modelValue === tab.key ? 'text-primary' : ''"
                />
                <span class="flex-1 truncate">{{ tab.label }}</span>
                <!-- Inline, not the .count-badge class: the menu is teleported
                     out of this component, so scoped rules don't reach it. -->
                <span
                  v-if="hasCount(tab)"
                  class="shrink-0 flex items-center justify-center h-5 min-w-5 px-1.5 rounded text-xs font-semibold leading-none"
                  :style="
                    modelValue === tab.key
                      ? 'background-color: var(--primary-faded-bg); color: var(--primary);'
                      : 'background-color: var(--grid-header-hover-bg); color: var(--neutral-regular);'
                  "
                >
                  {{ tab.count }}
                </span>
              </div>
            </MMenuItem>
          </MMenu>
        </template>
      </MDropdown>

      <div ref="buttonsRef" class="custom-tabs-buttons shrink-0">
        <slot name="buttons"></slot>
      </div>
    </div>

    <template v-if="!bare">
      <MDivider />

      <div class="tab-content h-full">
        <slot></slot>
      </div>
    </template>

    <!-- Offscreen measure strip: the natural width of the full tab row, real
         markup and fonts. Rendered in both states so the collapse can reverse
         itself when the panel widens again. -->
    <!-- Deliberately NOT .tab-header/.count-badge: those class names identify
         the real, interactive tabs (tests and callers query them), so the
         clones carry measure-only classes mirroring the same box metrics. -->
    <div
      v-if="!bare"
      ref="measureRef"
      class="ct-measure invisible absolute left-0 top-[-9999px] flex flex-nowrap pointer-events-none"
      aria-hidden="true"
    >
      <div v-for="tab in tabs" :key="tab.key" class="ct-measure-item">
        <div class="flex items-center h-8 px-2 whitespace-nowrap">
          <MIcon v-if="tab.icon" :name="tab.icon" size="lg" class="shrink-0" />
          <span class="ct-measure-label" :class="{ 'ml-1': tab.icon }">{{ tab.label }}</span>
          <span
            v-if="hasCount(tab)"
            class="ct-measure-badge ml-1 shrink-0 flex items-center justify-center h-5 px-1.5 rounded text-xs"
          >
            {{ tab.count }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'

defineOptions({ name: 'CustomTabs' })

const props = defineProps({
  tabs: {
    type: Array,
    required: true,
    validator: (value) => value.every((tab) => 'key' in tab && 'label' in tab),
  },
  showCount: {
    type: Boolean,
    default: false,
  },
  // Strip only — no divider, no content wrapper — for a filter row inside another
  // tab's body. Wraps rather than collapsing: there are no buttons to measure against.
  bare: {
    type: Boolean,
    default: false,
  },
  modelValue: {
    type: [String, Number],
    default: null,
  },
})

defineEmits(['update:modelValue'])

const rootRef = ref(null)
const measureRef = ref(null)
const buttonsRef = ref(null)
const collapsed = ref(false)
let resizeObserver

const activeTab = computed(() => props.tabs.find((tab) => tab.key === props.modelValue))

// Per-tab opt-out: a tab that carries no `count` renders without a badge
// rather than a spurious "0"/"undefined", while an actual 0 still shows.
const hasCount = (tab) => props.showCount && tab.count !== undefined

// Gap between the strip and the buttons group, plus a small slack so the row
// doesn't sit flush against the buttons at the exact breakpoint.
const STRIP_GUTTER_PX = 16

function recomputeFit() {
  const root = rootRef.value
  const measure = measureRef.value
  if (props.bare || !root || !measure) return
  const buttonsWidth = buttonsRef.value?.getBoundingClientRect().width || 0
  const available = root.clientWidth - buttonsWidth - STRIP_GUTTER_PX
  collapsed.value = measure.getBoundingClientRect().width > available
}

watch(
  () => props.tabs,
  () => nextTick(recomputeFit),
  { deep: true }
)

onMounted(() => {
  nextTick(recomputeFit)
  resizeObserver = new ResizeObserver(() => recomputeFit())
  if (rootRef.value) resizeObserver.observe(rootRef.value)
  if (buttonsRef.value) resizeObserver.observe(buttonsRef.value)
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})
</script>

<style scoped>
.custom-tabs {
  display: flex;
  gap: 8px;
  justify-content: space-between;
}

/* Higher specificity than a Tailwind `flex-wrap` utility would give us, so the
   wrapping strip can't lose to the nowrap default below. */
.tab-headers.bare {
  flex-wrap: wrap;
}

.tab-headers {
  flex-wrap: nowrap;
  row-gap: 6px;
  min-width: 0;
  background-color: var(--page-background-color);
}

.tab-header {
  margin-inline-end: 5px;
  transition: all 0.7s ease;
}

.tab-header > div {
  border: 1px solid var(--border-color);
  /* 4px project-standard radius (matches buttons/tabs). */
  border-radius: 4px;
  transition: all 0.7s ease;
}

/* Hover is a hint only — the primary border. Filled background, primary icon and
   badge stay reserved for the active tab so the two states stay distinguishable. */
.tab-header:hover > div,
.tab-header:focus-visible > div {
  border-color: var(--primary);
}

.tab-header .icon {
  color: var(--page-text-color);
}

.tab-header .tab-label {
  max-width: 200px;
  overflow: hidden;
  color: var(--page-text-color);
  transition: color 0.7s ease;
}

.tab-header .count-badge {
  min-width: 20px;
  min-height: 20px;
  font-weight: 600;
  /* Neutral gray badge (prototype style), not a filled primary circle. Picks up
     the brand tint only on the active/hovered tab (rule below). */
  background-color: var(--grid-header-hover-bg);
  color: var(--neutral-regular);
}

.tab-header.active-tab .icon {
  color: var(--primary);
}

.tab-header.active-tab .count-badge {
  background-color: var(--primary-faded-bg);
  color: var(--primary);
}

.tab-header:hover .tab-label,
.tab-header:focus-visible .tab-label,
.tab-header.active-tab .tab-label {
  font-weight: 500;
}

.tab-header.active-tab > div {
  background-color: var(--primary-faded);
  border-color: var(--primary);
}

.tab-header.active-tab {
  font-weight: 500;
  color: var(--primary);
}

/* Mirrors .tab-header's own metrics (margin + 1px border on the inner box) so
   the measured width matches what a real tab occupies. */
.ct-measure-item {
  margin-inline-end: 5px;
}

.ct-measure-item > div {
  border: 1px solid var(--border-color);
  border-radius: 4px;
}

.ct-measure-item .ct-measure-label {
  max-width: 200px;
  font-weight: 500;
}

.ct-measure-item .ct-measure-badge {
  min-width: 20px;
  min-height: 20px;
  font-weight: 600;
}

.collapsed-tab-trigger {
  min-width: 0;
  margin-inline-end: 0;
}

.tab-content {
  min-height: 200px;
  background-color: var(--page-background-color);
}
</style>
