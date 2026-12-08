<template>
  <MCard :shadow="shadow" type="inner">
    <template v-slot:header>
      <MTooltip>
        <template v-slot:trigger>
          {{ title }}
        </template>
        {{ title }}
      </MTooltip>
    </template>
    <div class="px-2">
      <MRow class="text-center">
        <MCol
          v-if="countTotal > 0"
          class="mx-1 py-2 rounded count-container"
          :class="{
            active: activeNode.type === boxNode.type && activeNode.status === undefined,
          }"
          @click="handleClick(boxNode.type, undefined)"
        >
          <MTooltip>
            <template v-slot:trigger>
              <div class="flex items-center justify-around">
                <MIcon name="equals" type="fas" class="text-secondary-red mr-2" size="lg" />
                <small class="font-semibold">{{ countTotal }}</small>
              </div>
            </template>
            {{ t('total_count') }}
          </MTooltip>
        </MCol>
        <MCol
          class="mx-1 py-2 rounded count-container"
          :class="{
            active: activeNode.type === boxNode.type && activeNode.status === true,
          }"
          @click="handleClick(boxNode.type, true)"
        >
          <MTooltip>
            <template v-slot:trigger>
              <div class="flex items-center justify-center">
                <MIcon name="check-circle" type="fas" class="text-secondary-green mr-2" size="lg" />
                <small class="font-semibold">{{ countSuccess }}</small>
              </div>
            </template>
            {{ t('success_count') }}
          </MTooltip>
        </MCol>
        <MCol
          class="mx-1 py-2 rounded count-container"
          :class="{
            active: activeNode.type === boxNode.type && activeNode.status === false,
          }"
          @click="handleClick(boxNode.type, false)"
        >
          <MTooltip>
            <template v-slot:trigger>
              <div class="flex items-center justify-center">
                <MIcon name="times-circle" type="fas" class="text-secondary-red mr-2" size="lg" />
                <small class="font-semibold">{{ countFailed }}</small>
              </div>
            </template>
            {{ t('failed_count') }}
          </MTooltip>
        </MCol>
      </MRow>
    </div>
  </MCard>
</template>

<script setup>
import { useI18n } from '@/composables/useI18n'

defineOptions({ name: 'CountBoxNode' })

const { t } = useI18n()

defineProps({
  title: { type: String, required: true },
  // eslint-disable-next-line
  shadow: { type: Boolean, default: true },
  countTotal: { type: [Number, String], default: 0 },
  countSuccess: { type: [Number, String], default: 0 },
  countFailed: { type: [Number, String], default: 0 },
  activeNode: {
    type: Object,
    default() {
      return {}
    },
  },
  boxNode: { type: Object, required: true },
})

const emit = defineEmits(['select-node'])

function handleClick(type, status) {
  emit('select-node', {
    type,
    status,
  })
}
</script>

<style lang="less" scoped>
.active {
  outline: 1px solid var(--primary);
}

.count-container {
  color: var(--page-text-color);
  cursor: pointer;
  background-color: var(--grid-header-bg);
  display: flex;
  align-items: center;
  justify-content: center;
}
</style>
