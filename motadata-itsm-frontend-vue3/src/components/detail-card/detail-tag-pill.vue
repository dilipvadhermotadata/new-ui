<template>
  <!-- Confirm-before-close (spam) needs a popconfirm around the ✕ alone, not
       the whole pill — clicking the pill body must never arm a destructive
       action. Both branches render the same chip. -->
  <span
    class="dtp inline-flex cursor-default items-center gap-1 px-2 py-0.5 font-medium whitespace-nowrap"
    :class="[
      `dtp--${shape}`,
      `dtp--${size}`,
      color ? 'dtp--tinted' : `dtp--${tone}`,
      {
        'dtp--clickable cursor-pointer hover:brightness-[0.96] focus-visible:outline-2 focus-visible:outline-[var(--primary)] focus-visible:outline-offset-1':
          clickable,
      },
    ]"
    :style="color ? { '--dtp-color': color } : undefined"
    :role="clickable ? 'button' : undefined"
    :tabindex="clickable ? 0 : undefined"
    @click="clickable && emit('click')"
    @keydown.enter.space.prevent="clickable && emit('click')"
  >
    <MIcon
      v-if="icon"
      :name="icon"
      class="dtp-icon inline-flex shrink-0 text-caption leading-none"
      size="sm"
    />
    <span class="dtp-label min-w-0">
      <slot>{{ label }}</slot>
    </span>
    <FlotoDeleteBtn
      v-if="closable && confirmMessage"
      :message="confirmMessage"
      @confirm="emit('close')"
    >
      <template #trigger>
        <span
          class="dtp-close inline-flex shrink-0 cursor-pointer text-caption leading-none -mr-0.5"
          @click.stop
        >
          <MIcon name="lucide-x" />
        </span>
      </template>
    </FlotoDeleteBtn>
    <span
      v-else-if="closable"
      class="dtp-close inline-flex shrink-0 cursor-pointer text-caption leading-none -mr-0.5"
      @click.stop="emit('close')"
    >
      <MIcon name="lucide-x" />
    </span>
  </span>
</template>

<script setup>
defineOptions({ name: 'DetailTagPill' })

defineProps({
  label: { type: String, default: '' },
  /** success | danger | warning | info | neutral — see --detail-tag-* in variable.less. */
  tone: {
    type: String,
    default: 'neutral',
    validator: (v) => ['success', 'danger', 'warning', 'info', 'neutral'].includes(v),
  },
  /**
   * A tenant-defined status colour, mixed into the fill. Wins over `tone`:
   * the two are mutually exclusive, and a tone class under an inline colour
   * would leave the winner to stylesheet order.
   */
  color: { type: String, default: '' },
  /** square = the 4px tag; round = the capsule a row card's status chip uses. */
  shape: {
    type: String,
    default: 'square',
    validator: (v) => ['square', 'round'].includes(v),
  },
  /** sm is the 10px chip on a row card; md the 11px tag on the meta row. */
  size: {
    type: String,
    default: 'md',
    validator: (v) => ['sm', 'md'].includes(v),
  },
  /** Leading glyph, e.g. 'lucide-triangle-alert'. */
  icon: { type: String, default: '' },
  clickable: { type: Boolean, default: false },
  closable: { type: Boolean, default: false },
  /** Set to ask before closing (spam is a decision, not a stray click). */
  confirmMessage: { type: String, default: '' },
})

const emit = defineEmits(['click', 'close'])
</script>

<style scoped>
/* Kept in CSS: the UI kit's un-layered .opacity-* classes beat layered hover utilities. */
.dtp-close {
  opacity: 0.65;
}
.dtp-close:hover {
  opacity: 1;
}

/* Reference geometry, identical for every tone: 11px/500 label, 1px 6px inset,
   4px radius, 11px leading glyph 4px off the text. */
.dtp--md {
  font-size: var(--text-caption);
}

/* The row-card chip reads a notch smaller than the meta-row tag. */
.dtp--sm {
  font-size: var(--text-micro);
}

.dtp--square {
  border-radius: 4px;
}

.dtp--round {
  border-radius: 9999px;
}

.dtp--danger {
  background: var(--detail-tag-danger-bg);
  color: var(--detail-tag-danger-text);
}
.dtp--warning {
  background: var(--detail-tag-warning-bg);
  color: var(--detail-tag-warning-text);
}
.dtp--info {
  background: var(--detail-tag-info-bg);
  color: var(--detail-tag-info-text);
}
.dtp--neutral {
  background: var(--detail-tag-neutral-bg);
  color: var(--detail-tag-neutral-text);
}
.dtp--success {
  background: var(--detail-tag-success-bg);
  color: var(--detail-tag-success-text);
}

/* No border, unlike FlotoPill's filled variant — on the detail surfaces a
   status reads as a tint of its own colour, not an outlined tag. */
.dtp--tinted {
  background: color-mix(in srgb, var(--dtp-color) 12%, transparent);
  color: var(--dtp-color);
}
</style>
