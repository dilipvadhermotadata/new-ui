<template>
  <MCard
    class="entity-card-item m-interactive-card group"
    :class="{ 'is-highlighted': isSelected }"
    :hoverable="false"
  >
    <template #header>
      <div class="!flex items-center gap-3">
        <MCheckbox
          v-if="selectable"
          class="entity-card-checkbox !inline-flex items-center m-0 shrink-0"
          :checked="isSelected"
          @change="emit('toggle-select')"
        />
        <!-- Without an icon or a status dot the badge is an empty tinted tile,
             so a card that has neither skips it entirely. -->
        <span v-if="$slots.icon || statusColor" class="!flex items-center justify-center shrink-0">
          <slot name="icon">
            <EntityIconBadge :status-color="statusColor" />
          </slot>
        </span>
        <div class="!flex flex-col items-start min-w-0">
          <!-- max-w-full + ellipsis: a long id (or a caller passing a name as
               the id) must truncate here rather than run under the #status chip. -->
          <!-- The pill owns the link (as list views' id columns do) and the
               title stays plain; only a card without a pill links its title. -->
          <component
            :is="pillIsLink ? 'a' : 'span'"
            v-if="displayId"
            :href="pillIsLink ? hrefLink : undefined"
            :target="pillIsLink ? '_blank' : undefined"
            class="resource-name-pill max-w-full text-ellipsis"
            :title="displayId"
          >
            {{ displayId }}
          </component>
          <component
            :is="titleIsLink ? 'a' : 'span'"
            :href="titleIsLink ? hrefLink : undefined"
            :target="titleIsLink ? '_blank' : undefined"
            class="entity-card-title block font-semibold text-ellipsis mt-1 max-w-full text-body text-primary"
            :class="{ 'hover:underline hover:text-primary!': titleIsLink }"
            :title="title"
          >
            {{ title || '---' }}
          </component>
          <div
            v-if="$slots.subtitle"
            class="entity-card-subtitle text-ellipsis max-w-full mt-0.5 text-caption text-neutral-regular"
          >
            <slot name="subtitle" />
          </div>
        </div>
        <!-- Reveal utilities carry `!` for the same reason resource-row-card's do:
             the UI kit's unlayered .opacity-0 outranks layered utilities. -->
        <span
          v-if="$slots.status"
          class="!flex items-center gap-1 ml-auto shrink-0"
          :class="{
            'opacity-0 transition-opacity duration-150 group-hover:opacity-100! group-focus-within:opacity-100!':
              hoverActions,
          }"
        >
          <slot name="status" />
        </span>
      </div>
    </template>

    <!-- A highlighted record the card is "about" (e.g. the package a deployment
         command installs) sits between the header and the field grid. -->
    <div v-if="$slots['before-fields']" class="mb-3 border-b border-line pb-3">
      <slot name="before-fields" />
    </div>

    <div v-if="columns.length" class="card-fields grid grid-cols-2 gap-x-3 gap-y-2">
      <div v-for="column in columns" :key="column.key" class="min-w-0">
        <div class="detail-label text-ellipsis">{{ column.name }}</div>
        <!-- A custom field slot renders a resolved label (user name, remote
             office tag) while item[key] is only its id, so no native title. -->
        <div
          class="detail-value text-ellipsis"
          :title="$slots[`field-${column.key}`] ? undefined : textValue(column.key)"
        >
          <slot :name="`field-${column.key}`" :item="item" :value="item[column.key]">
            {{ textValue(column.key) }}
          </slot>
        </div>
      </div>
    </div>

    <div v-if="$slots.footer" class="mt-3">
      <slot name="footer" />
    </div>

    <div v-if="$slots.actions" class="card-actions mt-3 flex justify-end">
      <slot name="actions" />
    </div>
  </MCard>
</template>

<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'

defineOptions({ name: 'EntityCardItem' })

const props = defineProps({
  item: { type: Object, required: true },
  // Same column descriptors the table view uses ({ name, key }), so both
  // views stay in sync without this component knowing any module's fields.
  columns: { type: Array, default: () => [] },
  displayId: { type: String, default: '' },
  title: { type: String, default: '' },
  // Route-location object (modulesStore.getModuleRoute() shape), resolved to a
  // URL below, or an already-built href string used as-is. '' means "no link".
  link: { type: [Object, String], default: undefined },
  // Falls back to a status dot when the caller has no #icon slot content.
  statusColor: { type: String, default: '' },
  selectable: { type: Boolean, default: false },
  isSelected: { type: Boolean, default: false },
  /** Reveals #status only on hover/focus — for edit/delete controls, as the reference's cards do. */
  hoverActions: { type: Boolean, default: false },
})

const emit = defineEmits(['toggle-select'])

const router = useRouter()
const hrefLink = computed(() => {
  if (!props.link) return ''
  return typeof props.link === 'object' ? router.resolve(props.link).href : props.link
})
const pillIsLink = computed(() => Boolean(props.link && props.displayId))
const titleIsLink = computed(() => Boolean(props.link && !props.displayId))

const textValue = (key) => {
  const value = props.item[key]
  if (value === undefined || value === null || value === '') return '---'
  if (Array.isArray(value)) return value.length ? value.join(', ') : '---'
  return value
}
</script>

<style lang="less" scoped>
.entity-card-item {
  // Scoped so it outranks the un-layered .ant-card-bordered border-color, and
  // .m-interactive-card's hover lift: detail-tab cards only darken their border.
  &:hover {
    border-color: var(--border-color-hover);
    box-shadow: none;
  }

  :deep(.ant-card-head) {
    padding: 12px 16px;
  }

  :deep(.ant-card-head-wrapper) {
    align-items: center;
  }

  // Card pills run a size under the list/header pill, as the reference has them.
  .resource-name-pill {
    padding: 2px 8px;
    font-size: var(--text-caption);
  }

  // The global `a:hover` outranks .resource-name-pill, so a linked pill would
  // flip to the page-link colour; keep it a pill and darken its tint instead.
  a.resource-name-pill,
  a.resource-name-pill:hover {
    color: var(--primary);
  }

  a.resource-name-pill:hover {
    background-color: color-mix(in srgb, var(--primary) 18%, transparent);
  }
}

.entity-card-checkbox {
  :deep(.ant-checkbox) {
    top: 0;
  }
}

.card-fields {
  /* A read-only picker renders as `.dropdown-pill-trigger`, whose 6px inline
     padding pushed its dot/text out of line with the plain-text values. */
  :deep(.dropdown-pill-trigger.disabled) {
    padding-inline: 0;

    .dot {
      margin-right: 0 !important;
    }
  }
}
</style>
