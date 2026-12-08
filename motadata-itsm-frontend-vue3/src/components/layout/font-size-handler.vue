<template>
  <MPopover trigger="hover" placement="bottom">
    <template #trigger>
      <MButton id="font-size-btn" class="text-neutral-light admin-page-link" variant="transparent">
        <template #icon>
          <MIcon name="font-size-alt" size="lg" />
        </template>
      </MButton>
    </template>
    <template #content>
      <div class="flex flex-1">
        <div class="font-handler" @click="setValueToVariables('decrease')">A-</div>
        <div class="font-handler" @click="setValueToVariables('reset')">A</div>
        <div class="font-handler" @click="setValueToVariables('increase')">A+</div>
      </div>
    </template>
  </MPopover>
</template>

<script setup>
import { ref } from 'vue'

defineOptions({
  name: 'FontSizeHandler',
})

// Constants
const topupValue = 0.25
const supportedVariables = [
  { key: '--text-lg', defaultValue: 1.5 },
  { key: '--text-regular', defaultValue: 1 },
  { key: '--text-sm', defaultValue: 0.8 },
  { key: '--text-xs', defaultValue: 0.6 },
]

// Methods
const setValueToVariables = (action) => {
  if (!action) {
    return
  }
  const r = document.querySelector(':root')
  const rs = getComputedStyle(r)
  supportedVariables.forEach((variable) => {
    if (action === 'reset') {
      r.style.setProperty(variable.key, `${variable.defaultValue}rem`)
      return
    }
    const prevValue = +rs.getPropertyValue(variable.key).replace('rem', '')
    let newValue
    if (action === 'increase') {
      newValue = prevValue + topupValue
    } else if (action === 'decrease') {
      newValue = prevValue - topupValue
    }
    r.style.setProperty(variable.key, `${newValue}rem`)
  })
}
</script>

<style lang="less" scoped>
.font-handler {
  display: flex;
  justify-content: center;
  padding: 0.25rem 0.5rem;
  margin: 0 0.25rem;
  border-radius: 0.25rem;
  border: 1px solid var(--neutral-lighter);
  cursor: pointer;

  min-width: 30px !important;
  user-select: none;
}
</style>
