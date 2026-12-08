<template>
  <div class="db-tile-actions" :class="{ 'is-open': open }">
    <MTooltip v-if="showRefresh">
      <template #trigger>
        <MButton
          shape="circle"
          variant="transparent"
          :shadow="false"
          size="small"
          :aria-label="__t('refresh')"
          @click="run('refresh')"
        >
          <MIcon name="sync" size="md" />
        </MButton>
      </template>
      {{ __t('refresh') }}
    </MTooltip>

    <MDropdown v-model:open="open" placement="bottomRight">
      <template #trigger>
        <MButton
          shape="circle"
          variant="transparent"
          :shadow="false"
          size="small"
          :aria-label="t('action')"
        >
          <MIcon name="ellipsis-v" size="md" />
        </MButton>
      </template>
      <template #menu>
        <MMenu class="p-1 db-widget-menu" :selectable="false">
          <MMenuItem v-if="showEdit" key="edit" @click="run('edit')">
            <!-- always "Edit": a predefined item opens the same modal, read-only with a note -->
            <MIcon name="pencil" size="md" fixed-width class="mr-2" />
            {{ t('edit') }}
          </MMenuItem>
          <MSubMenu v-if="chartTypes.length" menu-key="chart-type">
            <template #title>
              <span class="flex items-center w-full">
                <MIcon name="dashboard-bar-chart" size="md" fixed-width class="mr-2" />
                {{ t('chart_type') }}
                <MIcon name="chevron-right" size="sm" class="ml-auto pl-4" />
              </span>
            </template>
            <MMenuItem
              v-for="type in chartTypes"
              :key="type.value"
              @click="run('chart-type', type.value)"
            >
              <MIcon :name="type.icon" size="md" fixed-width class="mr-2" />
              {{ type.text }}
              <MIcon
                v-if="type.value === currentChartType"
                name="check"
                size="md"
                fixed-width
                class="ml-2"
              />
            </MMenuItem>
          </MSubMenu>

          <MMenuItem key="fullscreen" @click="run('fullscreen')">
            <MIcon name="maximize-2" size="md" fixed-width class="mr-2" />
            {{ t('full_screen') }}
          </MMenuItem>
          <MMenuItem v-if="canDuplicate" key="duplicate" @click="run('duplicate')">
            <MIcon name="copy" size="md" fixed-width class="mr-2" />
            {{ t('duplicate') }}
          </MMenuItem>

          <MSubMenu v-if="moveTargets.length" menu-key="move-to-group">
            <template #title>
              <span class="flex items-center w-full">
                <MIcon name="arrow-right" size="md" fixed-width class="mr-2" />
                {{ inGroup ? t('move_to_another_group') : t('move_to_group') }}
                <MIcon name="chevron-right" size="sm" class="ml-auto pl-4" />
              </span>
            </template>
            <MMenuItem
              v-for="group in moveTargets"
              :key="group.id"
              @click="run('move-to-group', group.id)"
            >
              <span class="flex items-center gap-4 w-full">
                <span class="flex-1 truncate">{{ group.name }}</span>
                <span class="text-xs text-muted tabular-nums">{{ group.count }}</span>
              </span>
            </MMenuItem>
          </MSubMenu>

          <MMenuDivider v-if="exportFormats.length" />
          <MSubMenu v-if="exportFormats.length" menu-key="export">
            <template #title>
              <span class="flex items-center w-full">
                <MIcon name="download" size="md" fixed-width class="mr-2" />
                {{ tc('export') }}
                <MIcon name="chevron-right" size="sm" class="ml-auto pl-4" />
              </span>
            </template>
            <MMenuItem
              v-for="format in exportFormats"
              :key="format.key"
              @click="run('export', format.key)"
            >
              {{ format.text }}
            </MMenuItem>
            <template v-if="canEmailPdf">
              <MMenuDivider />
              <MMenuItem key="email-pdf" @click="run('export', 'email-pdf')">
                {{ t('email_as_pdf') }}
              </MMenuItem>
            </template>
          </MSubMenu>

          <template v-if="canRemove">
            <MMenuDivider />
            <MMenuItem key="remove" @click="run('remove')">
              <MIcon name="trash-alt" size="md" fixed-width class="mr-2 text-secondary-red" />
              <span class="text-secondary-red">{{ t('remove') }}</span>
            </MMenuItem>
          </template>
        </MMenu>
      </template>
    </MDropdown>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'WidgetActionMenu' })

defineProps({
  canEdit: { type: Boolean, default: false },
  showEdit: { type: Boolean, default: true },
  showRefresh: { type: Boolean, default: true },
  canRemove: { type: Boolean, default: false },
  canDuplicate: { type: Boolean, default: false },
  exportFormats: { type: Array, default: () => [] },
  canEmailPdf: { type: Boolean, default: false },
  chartTypes: { type: Array, default: () => [] },
  currentChartType: { type: String, default: undefined },
  // { id, name, count } — groups the tile can move to; empty hides the entry
  moveTargets: { type: Array, default: () => [] },
  inGroup: { type: Boolean, default: false },
})

const emit = defineEmits([
  'refresh',
  'edit',
  'chart-type',
  'fullscreen',
  'duplicate',
  'export',
  'move-to-group',
  'remove',
])

const { t, tc, __t } = useI18n()

const open = ref(false)

const run = (action, payload) => {
  open.value = false
  emit(action, payload)
}
</script>
