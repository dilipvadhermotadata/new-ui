<template>
  <MRow :gutter="0" class="flex items-start">
    <MCol :sm="5" :size="12" class="mr-2">
      <div>
        <FlotoFormItem
          :id="`objKey-${guid}`"
          v-model="item.objKey"
          :label="tc('key')"
          :vid="`${item.guid}-objKey`"
          rules="max:55|required"
        />
      </div>
    </MCol>
    <MCol :sm="6" :size="12" class="!flex items-center">
      <FlotoFormItem
        :id="`objValue-${guid}`"
        v-model="item.objValue"
        class="flex-1"
        :label="tc('value')"
        :vid="`${item.guid}-objValue`"
        rules="max:55|required"
      />

      <div class="ml-2 !mt-4">
        <FlotoAnchorLink :aria-label="tc('delete')" @click="remove">
          <MTooltip>
            <template v-slot:trigger>
              <MIcon name="trash-alt" class="text-secondary-red" />
            </template>
            {{ tc('delete') }}
          </MTooltip>
        </FlotoAnchorLink>
      </div>
    </MCol>
  </MRow>
</template>

<script setup>
import { generateId } from '@/utils/id'
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'UserStaticChoiceItemRow' })

const { tc } = useI18n()

defineProps({
  item: {
    type: Object,
    default() {
      return {}
    },
  },
  remove: { type: Function, default: undefined },
})

const guid = generateId()
</script>
