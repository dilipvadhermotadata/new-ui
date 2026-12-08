<template>
  <!-- The dc-head* class names carry no styling any more — they are kept as
       stable hooks for consumers and tests to query. -->
  <span class="dc-head flex min-w-0 flex-1 items-center gap-2">
    <!-- size="md", matching the Ticket Properties panel's own card headers
         (panel-properties.vue renders those through #header rather than this
         component, so the two only agree if the size is kept in step). -->
    <MIcon
      v-if="icon"
      :name="icon"
      size="md"
      class="dc-head__icon shrink-0 text-[var(--page-text-color)]"
    />
    <span
      v-if="pill"
      class="dc-head__pill shrink-0 rounded-[4px] bg-[var(--detail-pill-bg)] px-1.5 py-0.5 text-[length:var(--text-caption)] leading-[16.5px] font-semibold text-[var(--detail-pill-text)]"
    >
      {{ pill }}
    </span>
    <!-- The one real shape difference between the prototype's cards: a task or
         relation row puts its id pill and subject on a single line, while an
         approval or SLA card stacks a title over a "Created by X • date"
         subline. A ternary, not two classes — `flex-col` and `items-baseline`
         would otherwise both apply and leave the winner to Tailwind's own
         output order. -->
    <span
      class="dc-head__text flex min-w-0"
      :class="titlePlacement === 'stacked' ? 'flex-col' : 'items-baseline gap-2'"
    >
      <MTooltip placement="top" :disabled="!title">
        <template #trigger>
          <span
            class="dc-head__title truncate text-[length:var(--text-body)] leading-[19.5px] font-semibold text-[var(--detail-text)]"
            >{{ title }}</span
          >
        </template>
        {{ title }}
      </MTooltip>
      <span
        v-if="subtitle"
        class="dc-head__subtitle text-[length:var(--text-sm)] leading-[18px] font-normal text-[var(--detail-text-muted)]"
        >{{ subtitle }}</span
      >
    </span>
    <span
      v-if="count !== undefined && count !== null"
      class="dc-head__count inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[var(--neutral-lightest,var(--neutral-lighter))] px-[5px] text-[length:var(--text-caption)] font-medium text-[var(--page-text-color)]"
      >{{ count }}</span
    >
    <!-- !m-0 rather than m-0: Ant injects its own `margin-inline-end` on
         .ant-tag from an unlayered stylesheet, which a layered utility loses
         to unless it is flagged. -->
    <MTag
      v-if="status"
      class="dc-head__status !m-0 shrink-0 leading-[18px]"
      :variant="status.tone || 'neutral-lighter'"
      :closable="false"
      :confirmable="false"
    >
      {{ status.text }}
    </MTag>
  </span>
</template>

<script setup>
defineOptions({
  name: 'DetailCardHeader',
})

defineProps({
  icon: { type: String, default: undefined },
  pill: { type: String, default: undefined },
  title: { type: String, default: undefined },
  subtitle: { type: String, default: undefined },
  count: { type: Number, default: undefined },
  status: { type: Object, default: undefined },
  titlePlacement: { type: String, default: 'inline' },
})
</script>
