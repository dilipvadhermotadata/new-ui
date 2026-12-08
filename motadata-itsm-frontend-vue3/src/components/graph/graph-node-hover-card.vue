<template>
  <!-- Hover card for a Vue Flow node. Rendered as a child of the node so the
       host's node-mouse-leave only fires once the pointer leaves card and node
       alike; counter-scaled so it reads at the same size at any canvas zoom. -->
  <div
    v-if="open"
    class="graph-node-hover-card nodrag nopan absolute left-1/2 top-full z-10 mt-2 w-[280px] cursor-default rounded-xl border border-[color:var(--border-color)] bg-[var(--page-background-color)] px-3 py-2.5 text-left"
    :style="cardStyle"
    data-test="node-card"
    @click.stop
  >
    <div class="flex items-start gap-2.5">
      <IconTile :color="color" :radius="6" :size="28">
        <slot name="icon" />
      </IconTile>
      <div class="min-w-0 flex-1">
        <span v-if="id" class="resource-name-pill">{{ id }}</span>
        <MTooltip v-if="title">
          <template #trigger>
            <div
              class="mt-1 line-clamp-3 break-words text-[length:var(--text-body)] font-semibold leading-snug text-[color:var(--detail-text)]"
              data-test="node-card-title"
            >
              {{ title }}
            </div>
          </template>
          {{ title }}
        </MTooltip>
      </div>
      <MTooltip v-if="canOpen">
        <template #trigger>
          <MButton
            variant="transparent"
            class="small-icon-button shrink-0"
            data-test="node-card-open"
            @click.stop="emit('open')"
          >
            <MIcon name="external-link" size="xs" />
          </MButton>
        </template>
        {{ t('open') }}
      </MTooltip>
    </div>

    <div
      v-if="rows.length || loading"
      class="mt-2 border-t border-[color:var(--border-color)] pt-1"
    >
      <FieldRow
        v-for="row in rows"
        :key="row.key"
        :label="row.label"
        dense
        :data-test="`node-card-row-${row.key}`"
      >
        <FlotoUserDrawer v-if="row.userId" show-avatar :user-id="row.userId" :disabled="true" />
        <ReadonlyDotValue v-else-if="row.color" :text="row.value" :color="row.color" />
        <ReadonlyFieldValue v-else :text="row.value" />
      </FieldRow>
      <div v-if="loading" class="flex items-center justify-center py-1">
        <MIcon name="spinner-third" class="fa-spin" size="xs" />
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { useVueFlow } from '@vue-flow/core'
import IconTile from '@/components/icon-tile.vue'
import FieldRow from '@/components/detail-field-row/field-row.vue'
import ReadonlyFieldValue from '@/components/detail-field-row/readonly-field-value.vue'
import ReadonlyDotValue from '@/components/detail-field-row/readonly-dot-value.vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'GraphNodeHoverCard' })

defineProps({
  open: { type: Boolean, default: false },
  /** Display id shown as a pill; omit to hide the pill. */
  id: { type: String, default: '' },
  title: { type: String, default: '' },
  /** Icon tile colour (any CSS colour / var). */
  color: { type: String, default: 'var(--neutral-regular)' },
  /** [{ key, label, value, color?, userId? }] — a dot value when `color` is set, a user when `userId` is. */
  rows: { type: Array, default: () => [] },
  loading: { type: Boolean, default: false },
  canOpen: { type: Boolean, default: false },
})

const emit = defineEmits(['open'])
const { t } = useI18n()
const { viewport } = useVueFlow()

const cardStyle = computed(() => ({
  transform: `translateX(-50%) scale(${1 / (viewport.value?.zoom || 1)})`,
  transformOrigin: 'top center',
}))
</script>

<style scoped>
.graph-node-hover-card {
  box-shadow: var(--shadow-feature-card);
}
</style>
