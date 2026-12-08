<template>
  <MPopover
    :open="open"
    placement="bottomRight"
    :arrow="false"
    overlay-class-name="popover-overlay"
    @update:open="$emit('update:open', $event)"
  >
    <template #trigger>
      <!-- native title, not MTooltip: see the time range picker's trigger -->
      <MButton
        variant="outline"
        :shadow="false"
        :title="t('groups_nav_hint')"
        aria-haspopup="menu"
      >
        <MIcon name="layout-grid" size="md" />
        <span>{{ tc('group') }}</span>
        <MIcon name="chevron-down" size="md" class="text-muted" />
      </MButton>
    </template>
    <template #content>
      <div class="flex flex-col w-70 p-1.5">
        <MInput
          v-if="entries.length > 6"
          ref="searchRef"
          v-model="searchTerm"
          class="mb-1.5"
          :placeholder="t('find_a_group')"
          @keydown.enter="filtered[0] && pick(filtered[0].id)"
        >
          <template #prefix>
            <MIcon name="search" size="xs" />
          </template>
        </MInput>
        <MMenu class="max-h-75 overflow-y-auto !border-0" :selectable="false">
          <!-- outside a dropdown MMenu is a plain vertical menu: 40px rows, 4px margins -->
          <MMenuItem
            v-for="entry in filtered"
            :key="entry.id"
            class="!h-8 !m-0 !px-2.5 !w-full !leading-8"
            @click="pick(entry.id)"
          >
            <span class="flex items-center gap-2">
              <span
                class="flex-none size-1.5 rounded-full"
                :class="entry.id === current ? 'bg-[var(--primary)]' : 'bg-transparent'"
              />
              <span class="flex-1 truncate" :class="{ 'font-semibold': entry.id === current }">
                {{ entry.name }}
              </span>
              <span class="text-xs text-muted tabular-nums">{{ entry.count }}</span>
            </span>
          </MMenuItem>
        </MMenu>
        <p v-if="!filtered.length" class="m-0 px-3 py-2 text-sm text-muted">
          {{ t('no_group_matches', { term: searchTerm }) }}
        </p>
        <div class="flex items-center mt-1 pt-1 border-t border-(--field-border-color)">
          <MButton variant="transparent" size="small" @click="$emit('collapse-all', !allCollapsed)">
            <MIcon :name="allCollapsed ? 'chevron-down' : 'chevron-up'" size="sm" class="mr-1" />
            {{ allCollapsed ? t('expand_all') : t('collapse_all') }}
          </MButton>
          <span class="ml-auto pr-2 text-xs text-muted">G · Alt+↑/↓</span>
        </div>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'GroupsNav' })

const props = defineProps({
  open: { type: Boolean, default: false },
  // { id, name, count }
  entries: { type: Array, required: true },
  current: { type: String, default: null },
  allCollapsed: { type: Boolean, default: false },
})

const emit = defineEmits(['update:open', 'jump', 'collapse-all'])

const { t,tc } = useI18n()

const searchTerm = ref('')
const searchRef = ref(null)

const filtered = computed(() => {
  const term = searchTerm.value.trim().toLowerCase()
  return term ? props.entries.filter((e) => e.name.toLowerCase().includes(term)) : props.entries
})

const pick = (id) => {
  emit('update:open', false)
  emit('jump', id)
}

watch(
  () => props.open,
  (open) => {
    if (!open) return
    searchTerm.value = ''
    nextTick(() => searchRef.value?.focus?.())
  }
)
</script>
