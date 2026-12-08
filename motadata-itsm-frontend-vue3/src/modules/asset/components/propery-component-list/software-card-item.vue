<template>
  <EntityCardItem
    class="software-card"
    :item="item"
    :columns="fields"
    :title="item.softwareName"
    :link="link"
  >
    <template #icon>
      <!-- FA glyph through the slot: the badge's own `icon` prop resolves via
           CustomIcon, which has no window-maximize and rendered an empty tile. -->
      <EntityIconBadge>
        <MIcon name="app-window" size="lg" />
      </EntityIconBadge>
    </template>

    <template v-if="item.manufacturerId" #subtitle>
      <ManufacturerPicker
        :key="item.manufacturerId"
        :model-value="item.manufacturerId"
        as-input
        text-only
        disabled
        placeholder="---"
      />
    </template>

    <template v-if="canEdit || canDelete" #status>
      <MTooltip v-if="canEdit">
        <template v-slot:trigger>
          <MButton
            :id="`edit-software-${item.id}`"
            variant="outline"
            shape="circle"
            :shadow="false"
            :aria-label="t('edit')"
            @click="emit('edit', item)"
          >
            <MIcon name="lucide-square-pen" size="sm" />
          </MButton>
        </template>
        {{ t('edit') }}
      </MTooltip>
      <FlotoDeleteBtn
        v-if="canDelete"
        :id="`delete-software-${item.id}`"
        :message="t('confirm_remove_item', { item: __tc('software') })"
        @confirm="emit('remove', item)"
      >
        <MTooltip>
          <template v-slot:trigger>
            <MButton
              variant="outline"
              shape="circle"
              danger
              :shadow="false"
              :aria-label="t('delete')"
            >
              <MIcon name="lucide-trash-2" size="sm" />
            </MButton>
          </template>
          {{ t('delete') }}
        </MTooltip>
      </FlotoDeleteBtn>
    </template>
  </EntityCardItem>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import datetime from '@/filters/datetime'
import EntityCardItem from '@components/entity-card-item.vue'
import EntityIconBadge from '@/components/entity-icon-badge.vue'
import ManufacturerPicker from '@components/data-picker/manufacturer-picker.vue'

defineOptions({
  name: 'SoftwareCardItem',
})

const props = defineProps({
  item: { type: Object, required: true },
  fieldDetails: { type: Object, required: true },
  // Route-location object — same shape modulesStore.getModuleRoute() returns.
  // '' means "no link".
  link: { type: [Object, String], default: '' },
  canEdit: { type: Boolean, default: false },
  canDelete: { type: Boolean, default: false },
})

const emit = defineEmits(['edit', 'remove'])

const { t, __tc } = useI18n()

// ponytail: card shows the same 3 fields as the design; the rest stay in list view / edit form
const CARD_FIELDS = ['version', 'installDate', 'installLocation']

const fields = computed(() =>
  (props.fieldDetails.fields || [])
    .filter((f) => CARD_FIELDS.includes(f.paramName))
    .map((f) => ({ name: f.name, key: f.paramName }))
)

const item = computed(() => ({
  ...props.item,
  installDate: props.item.installDate ? datetime(props.item.installDate, undefined, false) : '',
}))
</script>

<style lang="less" scoped>
// The reference keeps the software name in primary even though it links.
.software-card :deep(.entity-card-title) {
  color: var(--primary);
}
</style>
