<template>
  <div class="detail-v2-header">
    <div class="detail-v2-header-left">
      <slot name="before-title" />
      <MTooltip v-if="!hidePill && copyablePill" placement="bottom">
        <template #trigger>
          <!-- Matches the Figma reference exactly: the ID text is never
               actually truncated — an absolutely-positioned overlay (copy
               icon + a gradient fading transparent → the pill's own
               background) sits over the right edge on hover, so it reads as
               the tail of the ID fading behind the icon instead of the pill
               resizing or the icon just popping in over plain text. -->
          <span
            class="resource-name-pill group relative inline-flex shrink-0 cursor-pointer items-center whitespace-nowrap"
            role="button"
            tabindex="0"
            @click="copyText(pillText, 'id')"
            @keydown.enter.space="copyText(pillText, 'id')"
          >
            <!-- Leading glyph inside the pill (asset's per-type icon, purchase's
                 cart). Empty for modules whose pill is the id alone. -->
            <slot name="pill-prefix" />
            <span>{{ pillText }}</span>
            <!-- Both opacity-100 utilities MUST carry `!`. @motadata/ui ships an
                 unlayered `.opacity-0 { opacity: 0 }` (ui/style/index.less), and
                 unlayered CSS outranks anything in a cascade layer — so these
                 layered reveal utilities lost to it and the icon never appeared
                 on hover. An important declaration flips that: for important
                 rules the layer order inverts, putting unlayered last. -->
            <span
              class="absolute inset-y-0 right-0 flex items-center rounded-r bg-gradient-to-r from-transparent from-0% to-[color-mix(in_srgb,var(--primary)_12%,var(--page-background-color))] to-55% pl-6 pr-2 opacity-0 transition-opacity duration-150 group-hover:opacity-100! group-focus-visible:opacity-100!"
            >
              <!-- The fade ends in the pill's own tint made opaque (the pill bg is
                   translucent), so the id's tail melts into the pill, not a dark block. -->
              <MIcon
                :name="copiedField === 'id' ? 'lucide-check' : 'lucide-copy'"
                size="xs"
                class="text-[var(--neutral-regular)] transition-colors duration-150 group-hover:text-[var(--neutral-dark)]"
                :class="{ '!text-secondary-green': copiedField === 'id' }"
              />
            </span>
          </span>
        </template>
        {{ copiedField === 'id' ? t('copied') : t('copy_id') }}
      </MTooltip>
      <span
        v-else-if="!hidePill"
        class="resource-name-pill inline-flex shrink-0 items-center whitespace-nowrap"
      >
        <slot name="pill-prefix" />
        {{ pillText }}
      </span>
      <MTooltip placement="bottom">
        <template #trigger>
          <span class="detail-v2-title">{{ titleText }}</span>
        </template>
        {{ titleText }}
      </MTooltip>
    </div>
    <div class="detail-v2-header-actions">
      <!-- Prev/next read as one segmented control, so they sit flush against
           each other; the row gap only separates them from the rest. -->
      <div v-if="!isPortal && (prevId != null || nextId != null)" class="detail-v2-nav-group">
        <MTooltip v-if="prevId != null" placement="bottom">
          <template #trigger>
            <MButton
              shape="circle"
              variant="neutral-lighter"
              :shadow="false"
              :aria-label="t('previous')"
              @click="goToRecord(prevId)"
            >
              <MIcon name="lucide-chevron-left" size="md" />
            </MButton>
          </template>
          {{ t('previous') }}
        </MTooltip>
        <MTooltip v-if="nextId != null" placement="bottom">
          <template #trigger>
            <MButton
              shape="circle"
              variant="neutral-lighter"
              :shadow="false"
              :aria-label="t('next')"
              @click="goToRecord(nextId)"
            >
              <MIcon name="lucide-chevron-right" size="md" />
            </MButton>
          </template>
          {{ t('next') }}
        </MTooltip>
      </div>
      <MTooltip v-if="copyableLink && !inApproval" placement="bottom">
        <template #trigger>
          <!-- Reference behaviour: the button itself acknowledges the copy for
               a beat — icon swaps to a green check, then reverts on its own. -->
          <MButton
            shape="circle"
            variant="neutral-lighter"
            :shadow="false"
            :class="{
              '!text-secondary-green !border-secondary-green': copiedField === 'link',
            }"
            @click="copyText(resourceUrl, 'link')"
          >
            <MIcon :name="copiedField === 'link' ? 'lucide-check' : 'lucide-copy'" size="md" />
          </MButton>
        </template>
        {{ copiedField === 'link' ? t('copied') : t('click_to_copy') }}
      </MTooltip>
      <!-- Module-specific extras (edit button, status picker, add-relation,
           etc.) are the caller's responsibility — this header stays agnostic
           to which components a given module needs. -->
      <slot name="title-append" />
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useRouter } from 'vue-router'
import { useModulesStore } from '@/state/modulesStore'
import { useOpenPanels } from '@/composables/useOpenPanels'
import { usePageComputed } from '@/state/page/helpers'
import { copyToClipboard } from '@/utils/copy-to-clipboard'
import Bus from '@/utils/emitter'
import { useIsApprovalDetailHost } from '@/composables/useApprovalDetailHost'

defineOptions({ name: 'DetailHeaderV2' })

const props = defineProps({
  resource: { type: Object, required: true },
  moduleName: { type: String, required: true },
  // Route to resolve for prev/next navigation and the copyable link.
  // Defaults to moduleName — pass explicitly when the route name differs
  // (e.g. ticket registers under 'ticket' but routes carry a ticketType param).
  routeName: { type: String, default: undefined },
  // 'view' for every module but knowledge, whose detail route is 'read'.
  routeAction: { type: String, default: 'view' },
  routeParams: { type: Object, default: () => ({}) },
  pillText: { type: [String, Number], default: '' },
  titleText: { type: String, default: '' },
  isPortal: { type: Boolean, default: false },
  copyablePill: { type: Boolean, default: true },
  copyableLink: { type: Boolean, default: true },
  // For records with no display id (a report): no pill at all, not an empty one.
  hidePill: { type: Boolean, default: false },
})

const { t } = useI18n()
const router = useRouter()
const modulesStore = useModulesStore()
const { openPanels, navigatePanel, panelKey } = useOpenPanels()
const pageComputed = usePageComputed()
const inApproval = useIsApprovalDetailHost()

const copiedField = ref(null)
// The acknowledgement clears itself rather than on mouseleave: a copy made by
// keyboard, or one whose pointer never leaves the button, would otherwise sit
// on the check icon indefinitely.
const COPIED_FEEDBACK_MS = 1500
let copiedTimer

function copyText(text, field = 'id') {
  copyToClipboard(text)
  copiedField.value = field
  clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => {
    copiedField.value = null
  }, COPIED_FEEDBACK_MS)
}

const routeNameResolved = computed(() => props.routeName || props.moduleName)

// The split-view keeps the browser URL on the LIST route (the panel holds the
// open record), so window.location.href isn't a shareable link. Build the
// actual detail route so the copied link opens it directly. Falls back to the
// current URL if the route can't be resolved.
const resourceUrl = computed(() => {
  if (!props.copyableLink) return ''
  try {
    const loc = modulesStore.getModuleRoute(routeNameResolved.value, props.routeAction, {
      params: { ...props.routeParams, id: props.resource?.id },
    })
    return loc ? window.location.origin + router.resolve(loc).href : window.location.href
  } catch {
    return window.location.href
  }
})

// Prev/next through the loaded list page — same source the full-page detail
// and the split panel use. Undefined (arrow hidden) at page ends, or when
// that module's list isn't loaded.
function adjacentId(kind) {
  // The approver is not walking the record's list (old UI had no prev/next here).
  if (inApproval) return undefined
  const getter = pageComputed[`${props.moduleName}${kind}ItemId`]
  return getter ? getter(props.resource?.id) : undefined
}
const prevId = computed(() => adjacentId('Previous'))
const nextId = computed(() => adjacentId('Next'))

function goToRecord(newId) {
  if (newId == null) return
  const key = panelKey(props.resource?.id, props.moduleName)
  const inPanel = openPanels.value.some((p) => panelKey(p.id, p.moduleName) === key)
  if (inPanel) {
    // In the split panel: walk the active tab in place.
    navigatePanel(props.resource.id, props.moduleName, Number(newId))
  } else {
    // Full-page: navigate the route.
    const loc = modulesStore.getModuleRoute(routeNameResolved.value, props.routeAction, {
      params: { ...props.routeParams, id: newId },
    })
    if (loc) router.push(loc)
  }
}

// Global next/previous keyboard shortcut (see shortcuts-map.js) drives the
// same navigation as the chevron buttons above.
function gotoNext() {
  goToRecord(nextId.value)
}
function gotoPrevious() {
  goToRecord(prevId.value)
}

onMounted(() => {
  Bus.on('next-page', gotoNext)
  Bus.on('previous-page', gotoPrevious)
})

onBeforeUnmount(() => {
  Bus.off('next-page', gotoNext)
  Bus.off('previous-page', gotoPrevious)
  clearTimeout(copiedTimer)
})
</script>
