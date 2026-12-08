<template>
  <!-- `tile`: the new detail UI's flat stat block (Overview cards, Meter tab).
       Styling comes from .overview-tile in asset-overview.less, so this and the
       Overview layout's own tiles stay one definition. -->
  <div v-if="variant === 'tile'" class="overview-tile">
    <MTooltip>
      <template #trigger>
        <div class="overview-tile-label text-ellipsis">{{ title }}</div>
      </template>
      {{ title }}
    </MTooltip>
    <slot name="box-count">
      <MTooltip>
        <template #trigger>
          <div class="overview-tile-value text-ellipsis">
            <!-- nosemgrep: semgrep.no-value-in-template -->
            {{ count }}
          </div>
        </template>
        {{ count }}
      </MTooltip>
    </slot>
  </div>
  <MCard v-else :shadow="shadow" type="inner">
    <template #header>
      <MTooltip>
        <template #trigger>
          {{ title }}
        </template>
        {{ title }}
      </MTooltip>
    </template>
    <slot name="box-count">
      <MTooltip>
        <template #trigger>
          <div class="text-ellipsis min-w-0">
            <b>{{ count }}</b>
          </div>
        </template>
        {{ count }}
      </MTooltip>
    </slot>
  </MCard>
</template>

<script setup>
defineOptions({ name: 'BoxNode' })

const props = defineProps({
  title: { type: String, required: true },
  shadow: { type: Boolean, default: true },
  count: { type: [Number, String], default: 0 },
  /** 'card' keeps the bordered MCard; 'tile' is the new detail UI's flat block. */
  variant: {
    type: String,
    default: 'card',
    validator: (value) => ['card', 'tile'].includes(value),
  },
})
</script>
