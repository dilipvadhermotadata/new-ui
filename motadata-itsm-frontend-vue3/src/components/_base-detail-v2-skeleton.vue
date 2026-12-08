<template>
  <!-- Box-for-box copy of the V2 shell (detail-v2-shell.less, detail-v2-sidebar-*.less,
       detail-header-v2.vue) so nothing shifts when the real page swaps in. -->
  <div class="w-full h-full flex flex-col bg-[var(--page-background-color)]">
    <!-- Header: pill · title | nav group · round actions · status split button -->
    <div class="flex items-center shrink-0 pt-4 pb-px px-[var(--detail-gutter)]">
      <div class="flex items-center gap-2 flex-1 min-w-0">
        <span class="skeleton-bone w-[78px] h-6 shrink-0 rounded-sm" />
        <span class="skeleton-bone w-60 h-[18px] rounded-xs" />
      </div>
      <div class="flex items-center gap-2 shrink-0 ml-3">
        <span v-if="navigation" class="flex gap-px">
          <span class="skeleton-bone size-[30px] rounded-l-sm" />
          <span class="skeleton-bone size-[30px] rounded-r-sm" />
        </span>
        <span
          v-for="i in headerActions"
          :key="'ha-' + i"
          class="skeleton-bone size-[30px] shrink-0 rounded-sm"
        />
        <span v-if="statusButton" class="skeleton-bone w-28 h-[30px] shrink-0 rounded-sm" />
      </div>
    </div>

    <!-- Meta strip: label · icon · value entries split by 12px ticks -->
    <div
      class="flex items-center gap-2.5 shrink-0 overflow-hidden pt-1 pb-3.5 px-[var(--detail-gutter)] border-b border-solid border-[var(--detail-border)]"
    >
      <template v-for="i in metaEntries" :key="'m-' + i">
        <span v-if="i > 1" class="w-px h-3 shrink-0 bg-[var(--detail-border)]" />
        <span class="flex items-center gap-1.5 shrink-0 h-[18px]">
          <span
            v-if="metaShape(i) !== 'icon'"
            class="skeleton-bone h-2.5 rounded-xs"
            :style="{ width: metaLabelWidth(i) }"
          />
          <span v-if="metaShape(i) === 'icon'" class="skeleton-bone size-4 rounded-sm" />
          <span v-else-if="metaShape(i) === 'avatar'" class="skeleton-bone size-4 rounded-sm" />
          <span v-else-if="metaShape(i) === 'dot'" class="skeleton-bone size-2 rounded-full" />
          <span class="skeleton-bone h-3 rounded-xs" :style="{ width: metaValueWidth(i) }" />
        </span>
      </template>
    </div>

    <div class="@container flex flex-1 min-h-0 overflow-hidden">
      <div class="flex flex-col flex-1 min-w-0 overflow-hidden">
        <!-- Requester line + description, above the tab bar (ticket, project, asset …) -->
        <div v-if="description" class="shrink-0 mt-3 px-[var(--detail-gutter)]">
          <div class="flex items-center gap-2 mb-2">
            <span class="skeleton-bone size-6 shrink-0 rounded-sm" />
            <span class="skeleton-bone w-64 h-3 rounded-xs" />
          </div>
          <div class="flex flex-col gap-2.5 ml-7 py-1">
            <span class="skeleton-bone w-[92%] h-3 rounded-xs" />
            <span class="skeleton-bone w-[84%] h-3 rounded-xs" />
            <span class="skeleton-bone w-[56%] h-3 rounded-xs" />
          </div>
        </div>

        <div
          v-if="tabs > 0"
          class="flex items-stretch gap-8 shrink-0 h-[47px] px-[var(--detail-gutter)] border-b border-solid border-[var(--detail-border)]"
          :class="{ 'mt-3': description }"
        >
          <span v-for="i in tabs" :key="'t-' + i" class="relative flex items-center gap-1.5">
            <span class="skeleton-bone h-3 rounded-xs" :style="{ width: tabWidth(i) }" />
            <span v-if="i === 2 || i === 5" class="skeleton-bone w-4 h-3.5 rounded-sm" />
            <!-- Active-tab underline -->
            <span v-if="i === 1" class="skeleton-bone absolute inset-x-0 bottom-0 h-0.5" />
          </span>
        </div>

        <!-- Conversation: filter chips · message rows · sticky reply bar -->
        <div
          v-if="body === 'conversation'"
          class="flex flex-col flex-1 min-h-0 py-[var(--dv2-tab-body-inset)] px-[var(--detail-gutter)]"
        >
          <div class="flex items-center gap-2 shrink-0">
            <span
              v-for="c in 4"
              :key="'chip-' + c"
              class="skeleton-bone h-[30px] rounded-sm"
              :style="{ width: chipWidth(c) }"
            />
          </div>
          <div class="flex flex-col gap-5 pt-4 min-h-0 overflow-hidden">
            <div v-for="i in tabContentItems" :key="'c-' + i" class="flex gap-3 shrink-0">
              <span class="skeleton-bone size-8 shrink-0 rounded-sm" />
              <div class="flex flex-col flex-1 min-w-0 gap-2">
                <div class="flex items-center gap-2">
                  <span class="skeleton-bone h-3 rounded-xs" :style="{ width: nameWidth(i) }" />
                  <span class="skeleton-bone w-20 h-2.5 rounded-xs" />
                </div>
                <div
                  class="flex flex-col gap-2 p-4 rounded-lg border border-solid border-[var(--detail-border)]"
                >
                  <span
                    class="skeleton-bone h-2.5 rounded-xs"
                    :style="{ width: lineWidth(i, 0) }"
                  />
                  <span
                    class="skeleton-bone h-2.5 rounded-xs"
                    :style="{ width: lineWidth(i, 1) }"
                  />
                  <span
                    v-if="i % 2 === 1"
                    class="skeleton-bone h-2.5 rounded-xs"
                    :style="{ width: lineWidth(i, 2) }"
                  />
                </div>
              </div>
            </div>
          </div>
          <div
            class="flex items-center gap-2 shrink-0 mt-auto p-2 rounded-xl border border-solid border-[var(--detail-border)]"
          >
            <span class="skeleton-bone size-6 shrink-0 rounded-sm" />
            <span class="skeleton-bone flex-1 h-4 rounded-xs" />
            <span v-for="q in 3" :key="'q-' + q" class="skeleton-bone size-6 shrink-0 rounded-sm" />
          </div>
        </div>

        <!-- Cards: stat tiles over outlined section cards (asset, contract, patch …) -->
        <div
          v-else
          class="flex flex-col flex-1 min-h-0 gap-3 overflow-hidden py-[var(--dv2-tab-body-inset)] px-[var(--detail-gutter)]"
        >
          <div class="grid grid-cols-3 gap-3 shrink-0">
            <div
              v-for="s in 3"
              :key="'s-' + s"
              class="flex flex-col gap-2.5 p-4 rounded-lg border border-solid border-[var(--detail-border)]"
            >
              <span class="skeleton-bone w-20 h-2.5 rounded-xs" />
              <span class="skeleton-bone w-16 h-5 rounded-xs" />
            </div>
          </div>
          <div
            v-for="i in tabContentItems"
            :key="'card-' + i"
            class="shrink-0 p-4 rounded-lg border border-solid border-[var(--detail-border)]"
          >
            <span class="skeleton-bone block w-32 h-3.5 mb-4 rounded-xs" />
            <div class="grid grid-cols-2 gap-x-6 gap-y-4">
              <div v-for="r in 4" :key="'cr-' + r" class="flex flex-col gap-1.5">
                <span
                  class="skeleton-bone h-2.5 rounded-xs"
                  :style="{ width: fieldLabelWidth(r) }"
                />
                <span class="skeleton-bone h-3 rounded-xs" :style="{ width: fieldValueWidth(r) }" />
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Sidebar: panel + icon rail; collapses to the rail alone on a narrow body,
           mirroring the sidebar shell's container queries. -->
      <div
        v-if="showSidebar"
        class="flex shrink-0 w-[444px] @max-[700px]:w-14 @max-[50vw]:w-14 border-l border-solid border-[var(--detail-border)]"
      >
        <div class="flex flex-col flex-1 min-w-0 @max-[700px]:hidden @max-[50vw]:hidden">
          <div class="flex items-center shrink-0 h-[34.5px] pt-2.5 pb-0.5 px-3.5">
            <span class="skeleton-bone w-24 h-4 rounded-xs" />
          </div>
          <div class="flex items-center gap-2 shrink-0 py-1 px-3">
            <span class="skeleton-bone flex-1 h-[30px] rounded-sm" />
            <span class="skeleton-bone size-[30px] shrink-0 rounded-sm" />
          </div>
          <div class="flex-1 min-h-0 overflow-hidden">
            <div
              v-for="c in sidebarCards"
              :key="'sc-' + c"
              class="mt-2 mx-2.5 rounded-[10px] border border-solid border-[var(--detail-border)]"
            >
              <div class="flex items-center justify-between p-4">
                <span class="flex items-center gap-[9px]">
                  <span class="skeleton-bone size-4 rounded-xs" />
                  <span
                    class="skeleton-bone h-3 rounded-xs"
                    :style="{ width: cardTitleWidth(c) }"
                  />
                  <span class="skeleton-bone w-5 h-3.5 rounded-sm" />
                </span>
                <span class="skeleton-bone size-3 rounded-xs" />
              </div>
              <!-- Only the first card opens by default, so only it shows rows. -->
              <div
                v-if="c === 1"
                class="px-4 pb-3 border-t border-solid border-[var(--detail-border)] pt-2"
              >
                <span
                  v-for="r in sidebarFields"
                  :key="'sf-' + r"
                  class="flex items-center gap-3 h-[34px]"
                >
                  <span class="w-2/5 shrink-0">
                    <span
                      class="skeleton-bone block h-2.5 rounded-xs"
                      :style="{ width: fieldLabelWidth(r) }"
                    />
                  </span>
                  <span
                    class="skeleton-bone h-3 rounded-xs"
                    :style="{ width: fieldValueWidth(r) }"
                  />
                </span>
              </div>
            </div>
          </div>
        </div>

        <div
          class="flex flex-col items-center gap-3 shrink-0 w-14 py-4 px-2 bg-[var(--grid-header-hover-bg)] border-l border-solid border-[var(--detail-border)] @max-[700px]:border-l-0 @max-[50vw]:border-l-0"
        >
          <span v-for="i in railIcons" :key="'r-' + i" class="skeleton-bone size-9 rounded-md" />
          <span class="flex flex-col gap-2 mt-auto">
            <span class="skeleton-bone size-9 rounded-md" />
            <span class="skeleton-bone size-9 rounded-md" />
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineOptions({ name: 'FlotoDetailV2Skeleton' })

defineProps({
  tabs: { type: Number, default: 7 },
  // Round header buttons after the prev/next group (copy link, edit, add relation …).
  headerActions: { type: Number, default: 3 },
  navigation: { type: Boolean, default: true },
  statusButton: { type: Boolean, default: false },
  metaEntries: { type: Number, default: 6 },
  description: { type: Boolean, default: false },
  // 'conversation' for ticket-like pages, 'cards' for overview-style tab bodies.
  body: { type: String, default: 'cards' },
  tabContentItems: { type: Number, default: 3 },
  sidebarCards: { type: Number, default: 3 },
  sidebarFields: { type: Number, default: 8 },
  railIcons: { type: Number, default: 4 },
  showSidebar: { type: Boolean, default: true },
})

// Entry 1 is the sentiment/type icon, 4 the assignee avatar, 2–3 status/priority dots.
const metaShape = (i) => ({ 1: 'icon', 2: 'dot', 3: 'dot', 4: 'avatar' })[i] || 'text'

// Varied widths so rows read as content rather than a repeating pattern.
const metaLabelWidth = (i) => ['0', '40px', '44px', '52px', '48px', '60px'][(i - 1) % 6]
const metaValueWidth = (i) => ['56px', '48px', '44px', '84px', '96px', '72px'][(i - 1) % 6]
const tabWidth = (i) => ['76px', '64px', '52px', '72px', '58px', '64px', '48px'][(i - 1) % 7]
const chipWidth = (c) => ['56px', '84px', '72px', '64px'][(c - 1) % 4]
const nameWidth = (i) => ['96px', '120px', '84px'][(i - 1) % 3]
const lineWidth = (i, l) =>
  [
    ['88%', '72%', '46%'],
    ['64%', '52%', '40%'],
    ['92%', '80%', '58%'],
  ][(i - 1) % 3][l]
const cardTitleWidth = (c) => ['88px', '104px', '116px'][(c - 1) % 3]
const fieldLabelWidth = (r) =>
  ['64px', '52px', '76px', '58px', '68px', '48px', '72px', '56px'][(r - 1) % 8]
const fieldValueWidth = (r) =>
  ['96px', '72px', '120px', '64px', '108px', '84px', '56px', '100px'][(r - 1) % 8]
</script>
