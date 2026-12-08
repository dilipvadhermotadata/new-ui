<template>
  <FlotoScrollView ref="scrollRef" class="nav-list flex-1 min-h-0">
    <MMenu
      v-if="groups.length"
      mode="inline"
      :inline-indent="0"
      :selectable="false"
      :open-keys="openKeys"
      class="nav-list__menu !pt-1 !px-2 !pb-3.5 !bg-transparent !border-e-0"
      role="listbox"
      :aria-label="ariaLabel"
      @openChange="onOpenChange"
    >
      <MSubMenu v-for="group in windowed" :key="group.key" :menu-key="group.key">
        <template #title>
          <MIcon
            :name="group.open ? 'chevron-down' : 'chevron-right'"
            size="md"
            class="text-(--neutral-regular)!"
          />
          <!-- a group glyph is per-panel: some lists have one, some carry only the name -->
          <slot name="group-icon" :group="group" />
          <!-- ms-0: antd adds a 10px margin to a span that follows an icon; the title gap spaces it -->
          <span class="truncate ms-0!">{{ group.name }}</span>
          <span
            class="nav-list__count ml-auto px-1.5 py-px rounded-xs bg-(--neutral-lightest) text-caption font-semibold leading-normal text-center text-(--neutral-regular)!"
            >{{ group.count }}</span
          >
        </template>
        <li v-if="group.padTop" :style="{ height: `${group.padTop}px` }" aria-hidden="true" />
        <MMenuItem v-for="item in group.items" :key="item[itemKey]">
          <slot name="row" :item="item" :group="group.key" />
        </MMenuItem>
        <li v-if="group.padBottom" :style="{ height: `${group.padBottom}px` }" aria-hidden="true" />
      </MSubMenu>
    </MMenu>

    <FlotoNoData v-else size="small" class="flex-1">
      <template #message>{{ emptyMessage }}</template>
    </FlotoNoData>
  </FlotoScrollView>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

defineOptions({ name: 'FlotoNavList' })

const props = defineProps({
  // Pre-filtered, pre-grouped: [{ key, name, items: [] }]. Which search term or tab
  // produces which groups is the host's rule, not this list's. Any other field on a group
  // reaches the #group-icon slot untouched.
  groups: { type: Array, default: () => [] },
  // Field on an item that is unique across the whole list — used for menu item keys.
  itemKey: { type: String, default: 'id' },
  ariaLabel: { type: String, default: '' },
  emptyMessage: { type: String, default: '' },
})

// Every row is one fixed height, so which rows are on screen is arithmetic rather than
// measurement. The stylesheet below pins both to these numbers — they must agree.
const ROW_HEIGHT = 34
const HEADER_HEIGHT = 34
// Rows rendered beyond each edge, so a flick scrolls into filled rows rather than gaps.
const BUFFER_ROWS = 6
// The list's own top inset (pt-1 on the MMenu) — rows start this far down the
// scroll area, so the offsets have to start there too.
const PAD_TOP = 4

// Tracked as the collapsed set rather than the open one, so a group that only appears
// after a filter change starts open rather than hidden.
const collapsed = ref(new Set())

const isOpen = (key) => !collapsed.value.has(key)

const openKeys = computed(() => props.groups.map((g) => g.key).filter(isOpen))

const onOpenChange = (keys) =>
  (collapsed.value = new Set(props.groups.map((g) => g.key).filter((k) => !keys.includes(k))))

const scrollRef = ref(null)
const scrollTop = ref(0)
const viewportHeight = ref(0)

/**
 * Walks the groups in render order, tracking each one's offset down the panel, and keeps
 * only the slice of its items that intersects the viewport. A closed group renders
 * nothing at all: ant hides it with v-show, so its rows would otherwise still mount.
 */
const windowed = computed(() => {
  const top = scrollTop.value - BUFFER_ROWS * ROW_HEIGHT
  const bottom = scrollTop.value + viewportHeight.value + BUFFER_ROWS * ROW_HEIGHT
  let offset = PAD_TOP

  return props.groups.map((group) => {
    const count = group.items.length
    const open = isOpen(group.key)
    offset += HEADER_HEIGHT

    if (!open) return { ...group, count, open, items: [], padTop: 0, padBottom: 0 }

    const itemsTop = offset
    offset += count * ROW_HEIGHT
    const clamp = (n) => Math.min(Math.max(n, 0), count)
    const start = clamp(Math.floor((top - itemsTop) / ROW_HEIGHT))
    const end = clamp(Math.ceil((bottom - itemsTop) / ROW_HEIGHT))

    return {
      ...group,
      count,
      open,
      items: group.items.slice(start, end),
      padTop: start * ROW_HEIGHT,
      padBottom: (count - end) * ROW_HEIGHT,
    }
  })
})

let scrollEl = null
let observer = null
let frame = 0

const measure = () => {
  frame = 0
  if (!scrollEl) return
  scrollTop.value = scrollEl.scrollTop
  viewportHeight.value = scrollEl.clientHeight
}

// Scroll fires far faster than the screen repaints; one measurement per frame is all the
// window can act on.
const onScroll = () => {
  if (!frame) frame = requestAnimationFrame(measure)
}

onMounted(() => {
  scrollEl = scrollRef.value?.getScrollElement?.() || null
  if (!scrollEl) return
  scrollEl.addEventListener('scroll', onScroll, { passive: true })
  observer = new ResizeObserver(onScroll)
  observer.observe(scrollEl)
  measure()
})

onBeforeUnmount(() => {
  if (frame) cancelAnimationFrame(frame)
  observer?.disconnect()
  scrollEl?.removeEventListener('scroll', onScroll)
})
</script>

<style lang="less" scoped>
// ── Ant inline Menu overrides ────────────────────────────────────────────────
// All scoped to .nav-list__menu, so MMenu elsewhere (navbar, action menus) is untouched.
// The list is a plain panel, not nav chrome: ant's frame, fills and row padding all come
// off so the host's own row component is the only thing that paints.
//
// The heights here are load-bearing — the windowing arithmetic above places rows from
// them, so any change has to move ROW_HEIGHT / HEADER_HEIGHT with it.
// The menu's own inset (pt-1 = PAD_TOP) lives on the element as Tailwind classes.
.nav-list__menu {
  :deep(.@{ant-prefix}-menu-sub),
  :deep(.@{ant-prefix}-menu-sub.@{ant-prefix}-menu-inline) {
    padding: 0;
    background: transparent !important;
  }

  // Group header. Ant gives submenu titles their own taller height, hence !important.
  :deep(.@{ant-prefix}-menu-submenu-title) {
    display: flex;
    gap: 8px;
    align-items: center;
    height: 34px !important;
    margin: 0 !important;
    padding: 0 10px !important;
    border-radius: 4px;
    font-size: var(--text-sm);
    font-weight: 600;
    color: var(--page-text-color);

    &:hover {
      background: var(--neutral-lightest);
    }
  }

  // The chevron is drawn in the title slot, on the leading edge.
  :deep(.@{ant-prefix}-menu-submenu-arrow) {
    display: none !important;
  }

  // A menu item here is only a wrapper around the host's row — no chrome of its own,
  // and no hover or selected fill, which the row paints for itself.
  :deep(.@{ant-prefix}-menu-item) {
    height: 34px !important;
    margin: 0 !important;
    padding: 0 !important;
    line-height: normal;
    background: transparent !important;

    &::after {
      display: none !important;
    }
  }

  :deep(.@{ant-prefix}-menu-title-content) {
    display: flex;
    flex: 1;
    min-width: 0;
    align-items: center;
    gap: 8px;
  }

  // The host's row is this container's only child, and as a flex item it would otherwise
  // size to its text — so a hover or active fill would be as wide as the name is long.
  :deep(.@{ant-prefix}-menu-item .@{ant-prefix}-menu-title-content > *) {
    flex: 1;
    min-width: 0;
  }
}
</style>
