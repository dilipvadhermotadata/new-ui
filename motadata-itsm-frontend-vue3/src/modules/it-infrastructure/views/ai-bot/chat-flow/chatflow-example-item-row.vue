<template>
  <MRow :gutter="0">
    <MCol :size="11">
      <div class="flex flex-col">
        <FlotoFormItem
          :id="`example-${guid}`"
          v-model="item.example"
          type="textarea"
          :label="tc('example')"
          :vid="`${item.guid}-example`"
          rules="required"
        />
      </div>
    </MCol>
    <MCol :size="1" class="flex items-center">
      <div class="mx-1 mt-2">
        <FlotoAnchorLink :aria-label="tc('delete')" @click="remove">
          <MTooltip>
            <template v-slot:trigger>
              <MIcon name="trash-alt" class="text-secondary-red" />
            </template>
            {{ t('delete') }}
          </MTooltip>
        </FlotoAnchorLink>
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'
import { generateId } from '@/utils/id'

defineOptions({ name: 'ChatFlowExampleItemRow' })

const props = defineProps({
  item: {
    type: Object,
    default() {
      return {}
    },
  },
  update: { type: Function, default: undefined },
  remove: { type: Function, default: undefined },
})

const { t, tc } = useI18n()

const guid = generateId()
</script>
