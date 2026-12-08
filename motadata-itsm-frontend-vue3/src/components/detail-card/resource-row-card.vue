<template>
  <div
    class="rrc group rounded-[10px] transition-[border-color,background] duration-150 mb-2"
    :class="[
      noBorder
        ? 'rrc--flat border-none bg-[var(--detail-surface)]'
        : { 'resource-row-card': true, 'rrc--interactive': interactive },
      {
        'rrc--activatable': activatable,
        'rrc--hover-tint': activatable && hoverTint,
        'rrc--stacked': stacked,
        'rrc--hover-actions': hoverActions,
        'is-open': open,
        'hover:bg-[var(--detail-segment-active-bg)]': noBorder && activatable && hoverTint,
      },
    ]"
  >
    <!-- Plain divs, not MListItem: its fixed meta + extraContent can't express
         the pill-over-title, trailing chip or body. (Keep note inside root.) -->
    <!-- Activation on the head, not the root, so clicks in an expanded #body
         don't collapse it. :focus-visible — focus-within held the tint on. -->
    <div
      class="rrc__head flex items-center gap-2.5"
      :class="[
        noBorder ? 'px-3 py-2.5' : 'p-3',
        { 'cursor-pointer': activatable },
        noBorder && activatable
          ? 'focus-visible:rounded-[10px] focus-visible:bg-[var(--detail-segment-active-bg)] focus-visible:outline-none'
          : '',
      ]"
      :role="activatable ? 'link' : undefined"
      :tabindex="activatable ? 0 : undefined"
      @click="activate"
      @keydown.enter="activate"
    >
      <span v-if="icon || $slots.leading" class="rrc__leading flex shrink-0 items-center">
        <slot name="leading">
          <IconTile :icon="icon" :tone="iconTone" :size="36" />
        </slot>
      </span>

      <div class="rrc__main flex min-w-0 flex-1 flex-col">
        <div
          class="rrc__line flex justify-between gap-2"
          :class="stacked ? 'items-start' : 'items-center'"
        >
          <div
            class="rrc__id min-w-0 flex-1"
            :class="{ 'rrc__id--inline flex items-center gap-2': pillPlacement === 'inline' }"
          >
            <!-- #pill / #status / #title replace their prop rendering outright,
                 like #leading: the consumer wants its own chrome, not the chip. -->
            <slot v-if="$slots.pill" name="pill" />
            <span
              v-else-if="pill"
              class="rrc__pill inline-block rounded bg-[var(--detail-pill-bg)] px-2 py-px text-[length:var(--text-micro)] font-medium leading-4 text-[var(--detail-pill-text)]!"
              :class="pillPlacement === 'inline' ? 'mb-0' : 'mb-1'"
              >{{ pill }}</span
            >
            <!-- Title and inline status need their own flex line: as siblings in
                 .rrc__id a pill-less card wrapped the chip onto the next line. -->
            <div class="rrc__title-line flex min-w-0 flex-1 items-center gap-2">
              <MTooltip placement="top" :disabled="titleWrap || !title">
                <template #trigger>
                  <span :class="titleClass"
                    ><slot name="title">{{ title || '---' }}</slot></span
                  >
                </template>
                {{ title }}
              </MTooltip>
              <template v-if="hasStatus && statusPlacement === 'inline'">
                <slot name="status">
                  <DetailTagPill
                    class="rrc__status shrink-0"
                    size="sm"
                    :label="status.text"
                    :tone="status.tone"
                    :color="status.color"
                  />
                </slot>
              </template>
            </div>
          </div>

          <div
            v-if="
              $slots.actions ||
              $slots.trailing ||
              (hasStatus && statusPlacement === 'trailing') ||
              chevron
            "
            class="rrc__aside flex shrink-0 items-center gap-2"
          >
            <!-- @click.stop: row actions aren't another way to open the record.
                 opacity-100 needs `!` — unlayered `.opacity-0` in utils.less wins. -->
            <span
              v-if="$slots.actions"
              class="rrc__actions inline-flex items-center"
              :class="{
                'opacity-0 transition-opacity duration-150 group-hover:opacity-100! group-focus-within:opacity-100!':
                  hoverActions,
              }"
              @click.stop
            >
              <slot name="actions" />
            </span>
            <!-- No @click.stop, unlike #actions: passive trailing text must not
                 carve a dead zone out of the head's activate target. -->
            <span
              v-if="$slots.trailing"
              class="rrc__trailing inline-flex shrink-0 items-center whitespace-nowrap text-[length:var(--text-caption)] text-[var(--detail-text-muted)]"
              ><slot name="trailing"
            /></span>
            <template v-if="hasStatus && statusPlacement === 'trailing'">
              <slot name="status">
                <DetailTagPill
                  class="rrc__status"
                  shape="round"
                  size="sm"
                  :label="status.text"
                  :tone="status.tone"
                  :color="status.color"
                />
              </slot>
            </template>
            <MIcon
              v-if="chevron"
              name="lucide-chevron-right"
              size="lg"
              class="rrc__chevron shrink-0 text-[var(--detail-text-secondary)] transition-transform duration-150 ease-in-out"
              :class="{ 'rotate-90': open }"
            />
          </div>
        </div>

        <span
          v-if="subtitle || $slots.subtitle"
          class="rrc__subtitle flex items-center gap-1.5 overflow-hidden text-ellipsis whitespace-nowrap text-[length:var(--text-sm)] text-neutral-darker"
        >
          <slot name="subtitle">{{ subtitle }}</slot>
        </span>
      </div>
    </div>

    <div
      v-if="open && $slots.body"
      class="rrc__body flex flex-col gap-2 border-t border-[var(--detail-border)] px-3 pb-3 pt-2.5"
    >
      <slot name="body" />
    </div>
  </div>
</template>

<script setup>
import { computed, useSlots } from 'vue'
import DetailTagPill from './detail-tag-pill.vue'
import IconTile from '@/components/icon-tile.vue'

defineOptions({ name: 'ResourceRowCard' })

const props = defineProps({
  /** Leading glyph. Optional — a card can lead with a #leading avatar or a pill instead. */
  icon: { type: String, default: undefined },
  /** IconTile tone for the leading glyph. */
  iconTone: { type: String, default: 'primary' },
  title: { type: String, default: undefined },
  subtitle: { type: String, default: undefined },
  /** Short identifier above (or before) the title — REQ-8901, KB-1024. */
  pill: { type: String, default: undefined },
  /** Stacked puts the pill on its own line above the title. */
  pillPlacement: { type: String, default: 'stacked' },
  /**
   * Default chip: `{ text, color }` for a tenant colour, or `{ text, tone }`
   * for a --detail-tag-* ramp. Pass #status for anything else.
   */
  status: { type: Object, default: undefined },
  /** Far right of the row (suggestions) vs. straight after the title (users). */
  statusPlacement: { type: String, default: 'trailing' },
  /** Hover accent on the border — matches DetailCard's `interactive` prop. */
  interactive: { type: Boolean, default: true },
  /**
   * Emits `activate` on click/Enter and takes a pointer + tab stop. Separate
   * from `interactive`: a patch file preview row is a card but not a link.
   */
  activatable: { type: Boolean, default: false },
  /** Reveals #actions only on hover/focus, as every row action in the reference does. */
  hoverActions: { type: Boolean, default: false },
  /**
   * Lifts the fill on hover. Turn off for a card that only expands in place
   * (the notification card) — nothing is being navigated to.
   */
  hoverTint: { type: Boolean, default: true },
  /** Drives both the #body region and the chevron's rotation. */
  open: { type: Boolean, default: false },
  chevron: { type: Boolean, default: false },
  /** File names wrap instead of truncating — long names stay fully readable. */
  titleWrap: { type: Boolean, default: false },
  /** Soft fill instead of the bordered card — the chrome for sidebar panel lists. */
  noBorder: { type: Boolean, default: false },
})

const emit = defineEmits(['activate'])

const slots = useSlots()

// A #status slot without the prop is a valid card: the chip is then the
// consumer's markup, but the aside that holds it still has to render.
const hasStatus = computed(() => !!props.status || !!slots.status)

const titleClass = computed(() => [
  'rrc__title min-w-0 text-[length:var(--text-body)] font-medium leading-[18px] text-[var(--detail-text)]!',
  props.titleWrap
    ? 'rrc__title--wrap break-words'
    : 'overflow-hidden text-ellipsis whitespace-nowrap',
])

// A pill above the title makes the row two blocks tall on its first line, so
// the status chip and actions align to the top edge instead of the centre.
const stacked = computed(() => !!(props.pill || slots.pill) && props.pillPlacement === 'stacked')

function activate() {
  if (props.activatable) emit('activate')
}
</script>

<style scoped>
/* Not expressible as a utility — it reaches into Ant's avatar. The reference
   uses a 4px-radius square avatar on these rows, not Ant's circle. */
.rrc__subtitle :deep(.ant-avatar),
.rrc__leading :deep(.ant-avatar) {
  border-radius: 4px;
}
</style>
