<template>
  <!-- The #footer must carry real content: an empty <template #footer /> does
       NOT suppress MModal's default Cancel/Ok (its `v-if="$slots.footer"` reads
       a truly-empty template as "no slot provided" and falls through to Ant's
       own default). -->
  <MModal
    :open="open"
    :closable="true"
    :width="width"
    overlay-class-name="sidebar-fields-modal"
    @cancel="close"
  >
    <!-- Title row carries the field search, as the reference does. It lives in
         the header slot rather than the body so it stays put while the body
         scrolls. -->
    <template #title>
      <div class="flex min-w-0 items-center gap-3 mr-6">
        <span class="min-w-0 flex-1 truncate">{{ title }}</span>
        <MInput
          v-if="searchable"
          :model-value="search"
          :placeholder="t('search_fields')"
          class="w-[240px]! shrink-0 font-normal"
          allow-clear
          @update:model-value="emit('update:search', $event)"
        >
          <template #prefix>
            <MIcon name="lucide-search" size="sm" class="text-[var(--neutral-regular)]" />
          </template>
        </MInput>
      </div>
    </template>

    <!-- Actions live in the real footer, outside the scrolling body. Update
         drives the host's form through its exposed submit() — a `type="submit"`
         button could not reach the form from out here. Update before Cancel,
         matching the reference's order. -->
    <template #footer>
      <div class="sidebar-fields-modal__actions">
        <MButton :loading="updating" :disabled="submitDisabled" @click="emit('submit')">{{
          t('update')
        }}</MButton>
        <MButton variant="default" @click="close">{{ t('cancel') }}</MButton>
      </div>
    </template>

    <!-- Count strip, only while searching — an empty body then reads as
         "nothing matched" rather than "nothing here". Pinned above the scroller. -->
    <p v-if="searchTerm && visibleCount" class="sidebar-fields-modal__search-count">
      {{ t('showing_fields_count', { visible: visibleCount, total: totalCount }) }}
    </p>

    <!-- Pickers default to the nearest .ps, and this one sits inside the body's
         overflow:hidden box, so their popups were clipped at its edge. They are
         sent to body instead (see provide below); the directive keeps them
         tracking the scroll. -->
    <FlotoScrollView v-floto-popup-scroll class="min-h-0 flex-auto" suppress-x>
      <div class="px-3 py-4">
        <!-- The form stays mounted underneath (its hidden fields still validate
             on Update); only the empty state is visible when nothing matches. -->
        <DetailEmptyState
          v-if="searchTerm && !visibleCount"
          size="small"
          icon="lucide-search"
          :title="t('no_fields_match', { term: searchTerm })"
          :subtitle="t('no_search_results_subtitle')"
        />
        <slot />
      </div>
    </FlotoScrollView>
  </MModal>
</template>

<script setup>
import { computed, provide } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { popupAtBody, POPUP_CONTAINER_KEY } from '@/utils/popup'
import DetailEmptyState from '@/components/detail-empty-state/detail-empty-state.vue'

defineOptions({ name: 'FieldsFormModal' })

/**
 * The "open full form" dialog every detail sidebar's custom-fields card expands
 * into: a titled, searchable, body-scrolling modal with an Update / Cancel
 * footer. The host supplies the form itself in the default slot and wires
 * `@submit` to that form's exposed submit(), so ticket's AdditionalInfo and
 * asset's CustomFieldsSection share one shell instead of each rebuilding it.
 * Chrome lives on `.sidebar-fields-modal` (detail-v2-sidebar-panel.less).
 */
const props = defineProps({
  open: { type: Boolean, default: false },
  title: { type: String, default: '' },
  /** v-model:search — the host owns it so it can reset on open. */
  search: { type: String, default: '' },
  searchable: { type: Boolean, default: true },
  updating: { type: Boolean, default: false },
  submitDisabled: { type: Boolean, default: false },
  /** For the "showing N of M" strip while searching. */
  visibleCount: { type: Number, default: 0 },
  totalCount: { type: Number, default: 0 },
  /** The reference dialog: full width capped at 840px. */
  width: { type: Number, default: 1080 },
})

const emit = defineEmits(['update:open', 'update:search', 'submit'])

const { t } = useI18n()

provide(POPUP_CONTAINER_KEY, popupAtBody)

const searchTerm = computed(() => props.search.trim())

const close = () => emit('update:open', false)
</script>
