<template>
  <!-- draggable only once a press lands off the controls, so the rename input keeps
       its own text selection.
       -m-px lays the header over the card's 1px border so both curves share one radius.
       The colour lives on :after over a square page-coloured :before that also reaches up
       through the 8px sticky gap, so content scrolling under the stuck header can't show
       through the gap or its rounded top corners. -->
  <header
    class="group/gh sticky top-2 z-[3] flex items-center gap-2 min-h-10 -mx-px -mt-px pl-2 pr-10 text-[var(--grp-ink)] before:absolute before:inset-x-0 before:-top-2 before:h-[calc(50%+8px)] before:-z-20 before:bg-page-bg after:absolute after:inset-0 after:-z-10 after:rounded-t-lg after:bg-[var(--grp-bg)]"
    :class="{ '-mb-px after:rounded-b-lg': group.collapsed, 'cursor-grab': !disabled }"
    :draggable="armed"
    @mousedown="armed = !disabled && !$event.target.closest('button, input')"
    @dragstart="$emit('drag-start', $event)"
    @dragend="armed = false"
  >
    <MButton
      shape="circle"
      variant="transparent"
      :shadow="false"
      size="small"
      class="!text-[var(--grp-ink)]"
      :aria-label="group.collapsed ? t('expand') : t('collapse')"
      @click="$emit('toggle')"
    >
      <MIcon :name="group.collapsed ? 'chevron-right' : 'chevron-down'" size="md" />
    </MButton>

    <div class="flex flex-1 min-w-0 items-center gap-1.5 [justify-content:var(--grp-align)]">
      <InlineEdit
        :model-value="group.name"
        :field="t('name')"
        :rules="{ required: true }"
        :disabled="disabled"
        :can-delete="false"
        save-on-blur
        input-size="small"
        @update:modelValue="$emit('rename', $event)"
      >
        <template #item-renderer="{ edit }">
          <span
            class="block truncate font-semibold text-[length:var(--grp-title-size)] leading-tight"
            :class="{ 'cursor-text': !disabled }"
            @click="!disabled && edit()"
          >
            {{ group.name }}
          </span>
        </template>
      </InlineEdit>
      <MTooltip v-if="isPrivate">
        <template #trigger>
          <MIcon name="lock" size="sm" class="flex-none opacity-75" />
        </template>
        {{ t('private_group_hint') }}
      </MTooltip>
    </div>

    <!-- out of flow, with pr-10 holding room for the calendar alone: the hover buttons
         widening this block must not shift a centred title -->
    <div class="absolute inset-y-0 right-2 flex items-center gap-1">
      <!-- without a window of its own the group shows the board's, and picking one gives it its own -->
      <!-- Bug B3: a viewer's date change saved the whole board; read-only gets a disabled icon -->
      <FlotoTimeRangePicker
        v-if="!disabled"
        :model-value="filters"
        @change="$emit('date-change', $event)"
      >
        <template #header>
          <div
            class="px-4 py-2.5 border-b border-line rounded-t-md text-sm text-[var(--primary)] bg-[var(--border-color-light)]"
          >
            {{ t('group_date_filter_hint', { count: tileCount, name: group.name }) }}
          </div>
        </template>
        <template #trigger="{ resolvedRange }">
          <MButton
            shape="circle"
            variant="transparent"
            :shadow="false"
            size="small"
            class="!text-[var(--grp-ink)]"
            :title="resolvedRange"
            :aria-label="t('date_filter')"
          >
            <MIcon name="calendar" size="md" />
          </MButton>
        </template>
      </FlotoTimeRangePicker>
      <MButton
        v-else
        shape="circle"
        variant="transparent"
        :shadow="false"
        size="small"
        disabled
        class="!text-[var(--grp-ink)]"
        :aria-label="t('date_filter')"
      >
        <MIcon name="calendar" size="md" />
      </MButton>
      <!-- zero-width until hover, so the calendar sits at the edge and slides over to make room.
           opacity-[0], not opacity-0: the UI library ships an unlayered `.opacity-0` that
           outranks every layered Tailwind variant, so group-hover never revealed these -->
      <div
        v-if="!disabled"
        class="flex items-center gap-1 overflow-hidden transition-[max-width] duration-200 group-hover/gh:max-w-20 focus-within:max-w-20"
        :class="menuOpen ? 'max-w-20' : 'max-w-0'"
      >
        <MTooltip>
          <template #trigger>
            <MButton
              shape="circle"
              variant="transparent"
              :shadow="false"
              size="small"
              class="!text-[var(--grp-ink)] opacity-[0] group-hover/gh:opacity-100 focus-visible:opacity-100"
              :aria-label="t('add_widget')"
              @click="$emit('add-widget')"
            >
              <MIcon name="plus" size="md" />
            </MButton>
          </template>
          {{ t('add_widget_to_group') }}
        </MTooltip>
        <MDropdown v-model:open="menuOpen" placement="bottomRight">
          <template #trigger>
            <MButton
              shape="circle"
              variant="transparent"
              :shadow="false"
              size="small"
              class="!text-[var(--grp-ink)] group-hover/gh:opacity-100 focus-visible:opacity-100"
              :class="menuOpen ? 'opacity-100' : 'opacity-[0]'"
              :aria-label="t('group_actions')"
            >
              <MIcon name="ellipsis-v" size="md" />
            </MButton>
          </template>
          <template #menu>
            <MMenu class="p-1" :selectable="false">
              <MMenuItem key="edit" @click="run('edit')">
                <span class="flex gap-2.5 items-center">
                  <MIcon name="pencil" size="md" />
                  {{ t('edit_group') }}
                </span>
              </MMenuItem>
              <MMenuItem key="clone" @click="run('clone')">
                <span class="flex gap-2.5 items-center">
                  <MIcon name="copy" size="md" />
                  {{ t('clone_group') }}
                </span>
              </MMenuItem>
              <MMenuItem key="ungroup" @click="run('ungroup')">
                <span class="flex gap-2.5 items-center">
                  <MIcon name="folder-minus" size="md" />
                  {{ t('ungroup') }}
                </span>
              </MMenuItem>
              <MMenuItem key="delete">
                <FlotoDeleteBtn
                  :message="t('delete_group_confirm', { count: tileCount })"
                  @confirm="$emit('delete')"
                >
                  <span class="flex gap-2.5 items-center">
                    <MIcon name="trash-alt" size="md" />
                    {{ t('delete_group') }}
                  </span>
                </FlotoDeleteBtn>
              </MMenuItem>
            </MMenu>
          </template>
        </MDropdown>
      </div>
    </div>
  </header>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import InlineEdit from '@/components/inline-edit/inline-edit.vue'
import { groupStyleOf } from '../../composables/useDashboardGroups'

defineOptions({ name: 'GroupHeader' })

const props = defineProps({
  group: { type: Object, required: true },
  filters: { type: Object, required: true },
  tileCount: { type: Number, default: 0 },
  disabled: { type: Boolean, default: false },
})

const emit = defineEmits([
  'toggle',
  'rename',
  'date-change',
  'add-widget',
  'edit',
  'clone',
  'ungroup',
  'delete',
  'drag-start',
])

const { t } = useI18n()

const menuOpen = ref(false)

const run = (action) => {
  menuOpen.value = false
  emit(action)
}
const armed = ref(false)
const isPrivate = computed(() => groupStyleOf(props.group).share === 'private')
</script>
