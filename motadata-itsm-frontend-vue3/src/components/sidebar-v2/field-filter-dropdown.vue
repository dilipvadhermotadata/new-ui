<template>
  <MDropdown :options="options" :placement="placement" @change="emit('change', $event)">
    <template #trigger>
      <MTooltip>
        <template #trigger>
          <MButton
            variant="neutral-lighter"
            shape="circle"
            :shadow="false"
            class="group shrink-0"
            :aria-label="tc('filter')"
          >
            <!-- Primary on hover and while a filter is applied. On the glyph, via
                 the plain helpers: the button's own colour is pinned by its variant. -->
            <MIcon
              name="lucide-filter"
              size="md"
              :class="{ 'text-primary': modelValue !== 'all' }"
            />
          </MButton>
        </template>
        {{ tc('filter') }}
      </MTooltip>
    </template>
    <template #menu-item="{ item, selectItem }">
      <a
        href="javascript:;"
        class="flex items-center justify-between gap-6"
        :class="{ 'text-primary': item.key === modelValue }"
        @click="selectItem(item)"
      >
        <span class="flex items-center gap-2">
          <MIcon v-if="item.icon" :name="item.icon" size="sm" />
          {{ item.text }}
        </span>
        <MIcon v-if="item.key === modelValue" name="lucide-check" size="sm" />
      </a>
    </template>
  </MDropdown>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

// The "all / …" single-choice filter behind a toolbar funnel button, shared so
// every sidebar panel and the conversation thread mark the active choice the same way.
defineOptions({ name: 'FieldFilterDropdown' })

defineProps({
  /** `{ key, text, icon? }`; the `all` key is the unfiltered state. */
  options: { type: Array, default: () => [] },
  modelValue: { type: String, default: 'all' },
  placement: { type: String, default: 'bottomLeft' },
})

const emit = defineEmits(['change'])

const { tc } = useI18n()
</script>
