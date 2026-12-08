<template>
  <MTimeline mode="left" class="!pl-2 audit-timeline">
    <template v-for="group in groups" :key="group.dayKey">
      <li class="audit-day-divider">
        <span class="audit-day-label">{{ group.label }}</span>
        <span class="audit-day-line" />
      </li>
      <Audit
        v-for="item in group.items"
        :key="item.id"
        :parent-id="parentId"
        :module-name="moduleName"
        v-bind="item"
      >
        <!-- Audit renders a separator before this slot, so only forward it when
             the consumer actually provides one. -->
        <template v-if="$slots.action" v-slot:action>
          <slot name="action" :item="item" />
        </template>
      </Audit>
    </template>
  </MTimeline>
</template>

<script setup>
import { computed } from 'vue'
import Moment from 'moment'
import datetime from '@/filters/datetime'
import Audit from './audit.vue'

defineOptions({ name: 'AuditTimeline' })

const props = defineProps({
  items: { type: Array, default: () => [] },
  parentId: { type: Number, required: true },
  moduleName: { type: String, required: true },
})

// Groups consecutive entries that fall on the same calendar day, mirroring the
// day-divider grouping used by the AI chatbot message list (MessageList.vue).
const groups = computed(() => {
  const result = []
  ;(props.items || []).forEach((item) => {
    const dayKey = Moment(item.createdAt).format('YYYY-MM-DD')
    const lastGroup = result[result.length - 1]
    if (lastGroup && lastGroup.dayKey === dayKey) {
      lastGroup.items.push(item)
    } else {
      result.push({
        dayKey,
        label: datetime(item.createdAt, 'ddd, MMM DD, YYYY', false),
        items: [item],
      })
    }
  })
  return result
})
</script>

<style lang="less" scoped>
.audit-day-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 0 12px;

  &:first-child {
    padding-top: 0;
  }
}
.audit-day-label {
  flex-shrink: 0;
  font-size: var(--text-sm);
  font-weight: 600;
  color: var(--neutral-regular);
  white-space: nowrap;
}
.audit-day-line {
  flex: 1;
  height: 1px;
  background: var(--border-color);
}

// The app-wide timeline style (src/design/general.less) forces a dashed
// connecting line on every ant-design Timeline; the prototype's audit trail
// uses a solid line, so override it scoped to just this timeline instead of
// changing that global rule.
.audit-timeline {
  :deep(.ant-timeline-item-tail) {
    border-left-style: solid !important;
  }
}
</style>
