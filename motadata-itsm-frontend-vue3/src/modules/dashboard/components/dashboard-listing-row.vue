<template>
  <!-- text-base: MIcon sizes in em, and the pinned row sits outside the menu that gives
       list rows 14px, so without a base of its own its icons render smaller -->
  <div
    class="db-row group flex h-8.5 text-base cursor-pointer items-center gap-2 rounded pr-2 hover:bg-[var(--neutral-lightest)]"
    :class="[isDefault && showAsPinned ? 'pl-2' : 'pl-6']"
    role="option"
    tabindex="0"
    :aria-selected="active"
    @click="$emit('select', dashboard)"
    @keydown.enter.prevent="$emit('select', dashboard)"
    @keydown.space.prevent="$emit('select', dashboard)"
    @mouseenter="hovered = true"
    @mouseleave="hovered = false"
  >
    <MIcon
      :name="isDefault && showAsPinned ? 'house' : kindMeta.icon"
      size="md"
      class="flex-none text-(--neutral-regular)!"
      :title="t(kindMeta.label)"
    />

    <span
      class="db-row__name min-w-0 overflow-hidden text-ellipsis whitespace-nowrap text-[length:var(--text-sm)] ms-0!"
      :class="[
        active ? 'font-semibold! text-primary' : 'text-regular',
        isDefault && showAsPinned ? 'flex-1 font-bold!' : 'flex-[0_1_auto]',
      ]"
      :title="dashboard.name"
    >
      {{ dashboard.name }}
    </span>

    <MIcon
      v-if="isDefault && !showAsPinned"
      name="house"
      size="sm"
      class="flex-none text-primary"
      :title="t('default_dashboard')"
    />
    <MIcon
      name="star"
      size="sm"
      class="ml-auto flex-none"
      :class="
        isFavourite
          ? 'text-secondary-yellow! opacity-100 [&_svg]:fill-current'
          : 'text-(--neutral-light)! opacity-0 group-hover:opacity-100!'
      "
      :title="isFavourite ? t('remove_from_favourite') : t('add_to_favourite')"
      @click.stop="$emit('favourite', dashboard)"
    />
    <div
      class="db-row__actions transition-opacity duration-100 group-hover:opacity-100!"
      :class="menuOpen ? 'opacity-100' : 'opacity-0'"
      @click.stop
    >
      <!-- mounted on hover only — see the tooltip note above -->
      <MDropdown
        v-if="canManage && (hovered || menuOpen)"
        v-model:open="menuOpen"
        placement="bottomRight"
      >
        <template #trigger>
          <MButton
            shape="circle"
            variant="transparent"
            :shadow="false"
            size="small"
            :aria-label="t('action')"
          >
            <MIcon name="ellipsis-v" size="sm" />
          </MButton>
        </template>
        <template #menu>
          <MMenu class="p-1" :selectable="false">
            <MMenuItem
              v-if="dashboard.updatebleOob !== false && dashboard.canEdit !== false"
              key="edit"
              @click="$emit('action', { type: 'edit', dashboard })"
            >
              <span class="flex gap-2.5 items-center">
                <MIcon name="pencil" size="md" class="flex-none text-center" />
                {{ t('edit') }}
              </span>
            </MMenuItem>
            <MMenuItem key="clone" @click="$emit('action', { type: 'clone', dashboard })">
              <span class="flex gap-2.5 items-center">
                <MIcon name="copy" size="md" />
                {{ t('clone') }}
              </span>
            </MMenuItem>
            <MMenuItem
              v-if="!isDefault"
              key="default"
              @click="$emit('action', { type: 'default', dashboard })"
            >
              <span class="flex gap-2.5 items-center">
                <MIcon name="house" size="md" class="flex-none text-center" />
                {{ markDefaultLabel }}
              </span>
            </MMenuItem>
            <!-- A predefined dashboard cannot be deleted: the action is absent, not
                 disabled — there is nothing the user could do to enable it. -->
            <MMenuItem
              v-if="dashboard.deleteableOob !== false && dashboard.canDelete !== false"
              key="delete"
            >
              <FlotoDeleteBtn
                :message="t('confirm_remove_item', { item: tc('dashboard') })"
                @confirm="$emit('action', { type: 'delete', dashboard })"
              >
                <span class="flex gap-2.5 items-center">
                  <MIcon name="trash-alt" size="md" class="flex-none text-center" />
                  {{ t('remove') }}
                </span>
              </FlotoDeleteBtn>
            </MMenuItem>
          </MMenu>
        </template>
      </MDropdown>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'DashboardListingRow' })

const props = defineProps({
  dashboard: { type: Object, required: true },
  active: { type: Boolean, default: false },
  isDefault: { type: Boolean, default: false },
  canManage: { type: Boolean, default: false },
  showAsPinned: { type: Boolean, default: false },
  isFavourite: { type: Boolean, default: false },
})

defineEmits(['select', 'action', 'favourite'])

const { t, tc, te } = useI18n()

const hasT = (key) => typeof te === 'function' && te(key)

const hovered = ref(false)
// keeps the dropdown mounted while it is open, after the pointer has left the row
const menuOpen = ref(false)

// The sidebar recycles row instances as it scrolls, so an open menu would otherwise
// stay open over whichever dashboard landed in that slot next.
watch(
  () => props.dashboard.id,
  () => {
    menuOpen.value = false
    hovered.value = false
  }
)

// the same three glyphs the group headers use, so a row and its group read as one thing
const KIND_META = {
  predefined: { icon: 'predefined-dashboard', label: 'predefined' },
  mine: { icon: 'created-dashboard', label: 'created_by_me' },
  shared: { icon: 'shared-dashboard', label: 'shared_with_me' },
}

// Predefined wins over ownership: it means *locked* — it cannot be deleted — and the
// icon has to say so. You cannot have authored a board that ships with the product.
const kindMeta = computed(() => {
  if (props.dashboard.deleteableOob === false) return KIND_META.predefined
  if (props.dashboard.updatebleOob !== false) return KIND_META.mine
  return KIND_META.shared
})

const markDefaultLabel = computed(() =>
  hasT('mark_as_default') ? t('mark_as_default') : t('default_dashboard')
)
</script>

<style lang="less" scoped>
// MButton renders the trigger, so its colors are only reachable from here
.db-row__actions :deep(.@{ant-prefix}-btn) {
  color: var(--neutral-light);

  &:hover {
    color: var(--page-text-color);
    background: var(--common-widget-bg);
  }
}
</style>
