<template>
  <tr class="cursor-pointer hover:bg-neutral-lightest" @click="onRowClick(item)">
    <td v-if="selectable" class="checkbox sticky !page-background-color" @click.stop>
      <MCheckbox
        :checked="selectedItemIds.indexOf(item.id) >= 0"
        @change="toggleSelectItem(item)"
      />
    </td>
    <td
      v-for="(column, i) in columns"
      :key="column.key"
      class="text-ellipsis max-w-0"
      :style="{ width: `${columnWidths[i]}px` }"
    >
      <div v-if="column.key === 'action'" class="flex items-center gap-2">
        <MTooltip>
          <template #trigger>
            <MIcon name="pencil" class="text-primary cursor-pointer" @click.stop="edit(item)" />
          </template>
          {{ t('edit') }}
        </MTooltip>
        <MTooltip v-if="showClone">
          <template #trigger>
            <MIcon name="copy" class="text-primary cursor-pointer" @click.stop="clone(item)" />
          </template>
          {{ t('clone') }}
        </MTooltip>
        <FlotoDeleteBtn
          only-icon
          size="md"
          :message="t('confirm_delete_item', { item: item.name })"
          @confirm="remove(item)"
        />
      </div>
      <div v-else-if="column.key === 'enabled'" @click.stop>
        <MSwitch
          :checked="item.enabled"
          @update:model-value="
            update({
              ...item,
              enabled: $event,
            })
          "
        />
      </div>
      <span
        v-else-if="column.key === 'name'"
        class="!text-[var(--page-text-color)] cursor-pointer"
        @click.stop="edit(item)"
      >
        {{ item.name }}
      </span>
      <span v-else-if="column.key === 'provider'">
        {{ t(providerName) }}
      </span>
      <span v-else>
        {{ item[column.key] }}
      </span>
    </td>
  </tr>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from '@/composables/useI18n'
import { useDigitalSignatureStore } from '@/state/digital-signature'

const props = defineProps({
  item: { type: Object, required: true },
  columns: { type: Array, required: true },
  columnWidths: { type: Array, default: () => [] },
  selectable: { type: Boolean, default: false },
  selectedItemIds: { type: Array, default: () => [] },
  toggleSelectItem: { type: Function, default: () => {} },
  onRowClick: { type: Function, default: () => {} },
  update: { type: Function, required: true },
  remove: { type: Function, required: true },
  edit: { type: Function, required: true },
  clone: { type: Function, default: () => {} },
  showClone: { type: Boolean, default: true },
})

const { t } = useI18n()
const digitalSignatureStore = useDigitalSignatureStore()

const providerName = computed(() => digitalSignatureStore.getProviderName(props.item.provider))
</script>
