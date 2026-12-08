<template>
  <FlotoScrollView>
    <MRow
      v-for="(row, rowIndex) in rows"
      :key="rowIndex"
      :gutter="0"
      class="entity-card-grid-row"
      :class="{ 'mt-4': rowIndex > 0 }"
    >
      <MCol v-for="item in row" :key="item.id" :size="colSize" class="entity-card-grid-col">
        <slot :item="item" />
      </MCol>
    </MRow>
  </FlotoScrollView>
</template>

<script setup>
import { computed } from 'vue'
import Chunk from 'lodash/chunk'

// Wraps any list of cards (EntityCardItem or otherwise) in a real MRow/MCol
// grid — MCol only computes its column width when it is an actual Vue child
// of MRow (they talk via provide/inject), so a caller can't build this grid
// through a plain per-item slot the way a table row renders one <tr> at a
// time. This component owns exactly that chunking; per-card content is the
// caller's via the default scoped slot, so it stays reusable across modules
// (computer, asset, software, …) instead of baking in one module's fields.
defineOptions({ name: 'EntityCardGrid' })

const props = defineProps({
  items: { type: Array, required: true },
  // Cards per row — 3 matches the reference prototype's card grid.
  perRow: { type: Number, default: 3 },
})

const colSize = computed(() => 12 / props.perRow)
const rows = computed(() => Chunk(props.items, props.perRow))
</script>

<style lang="less" scoped>
// gutter="0" on MRow avoids its negative left/right margin (which bled past
// the scroll container and caused a horizontal scrollbar) — this replaces
// that gutter with plain padding between columns instead, which doesn't
// need matching container padding to stay flush.
.entity-card-grid-col:not(:last-child) {
  padding-right: 1rem;
}
</style>
