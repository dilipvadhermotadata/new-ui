<template>
  <!-- Same chrome as DetailCard variant="section", down to the band's padding
       token. Kept as its own markup for the title sizes and View more. -->
  <div
    class="flex min-w-0 flex-col overflow-hidden rounded-[14px] border border-[var(--detail-border)] bg-page-bg"
  >
    <div
      class="flex items-center p-[var(--detail-card-head-padding)]"
      :class="[
        HEAD_GAP[titleSize],
        {
          'border-b border-[var(--detail-border-soft)] bg-[image:var(--detail-card-head-bg)]':
            banded,
        },
      ]"
    >
      <!-- #icon: a CustomIcon/SVG glyph in place of the MIcon name. -->
      <IconTile :icon="icon" :radius="4" :color="color">
        <slot name="icon" />
      </IconTile>
      <div class="flex min-w-0 flex-col">
        <span class="detail-title min-w-0 truncate">{{ title }}</span>
        <span v-if="subtitle" class="truncate text-caption text-muted">{{ subtitle }}</span>
      </div>
      <!-- Beside the title, e.g. an info icon explaining what the card counts. -->
      <slot name="title-extra" />
      <FlotoAnchorLink
        v-if="viewMoreTab"
        class="overview-view-more ml-auto"
        :aria-label="title"
        @click="emit('view-more')"
      >
        {{ t('view_more') }}
        <MIcon name="chevron-right" />
      </FlotoAnchorLink>
    </div>
    <div class="flex min-w-0 flex-1 flex-col px-5 pb-5" :class="BODY_TOP[headSpacing]">
      <slot />
    </div>
  </div>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import IconTile from '@/components/icon-tile.vue'

defineOptions({ name: 'RemoteDeploymentAnalyticsCard' })

defineProps({
  icon: { type: String, default: '' },
  title: { type: String, required: true },
  /** One line under the title, e.g. the count the card breaks down. */
  subtitle: { type: String, default: '' },
  /** Accent for the leading icon chip, tinted to 10% behind it. */
  color: { type: String, default: 'var(--primary)' },
  /** sm/md share the section card's heading; lg is the larger section title. */
  /** Only the icon/title gap varies; the title is always the section card's .detail-title. */
  titleSize: { type: String, default: 'sm' },
  /** The header gradient and hairline; off for a tile nested inside another banded card. */
  banded: { type: Boolean, default: true },
  /** `none`: the body brings its own top margin; any other value pads it fully. */
  headSpacing: { type: String, default: 'none' },
  /** Id of the tab the "View more" link jumps to; omitted renders no link. */
  viewMoreTab: { type: String, default: undefined },
})

const emit = defineEmits(['view-more'])

const { t } = useI18n()

// The breakdown cards set the icon/title gap a touch wider than the snapshot row's.
const HEAD_GAP = { sm: 'gap-2', md: 'gap-2.5', lg: 'gap-2' }

// Bodies under a `none` head start with their own mt-2…3, so 8px tops them up to 20.
const BODY_TOP = { none: 'pt-2', sm: 'pt-5', md: 'pt-5', lg: 'pt-5' }
</script>
