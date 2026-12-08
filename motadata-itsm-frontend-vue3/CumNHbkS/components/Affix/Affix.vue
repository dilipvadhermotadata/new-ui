<template>
    <AAffix
      :offsetBottom="offsetBottom"
      :offsetTop="offsetTop"
      :target="getContainer"
      @change="change"
    >
      <slot />
    </AAffix>
  </template>

  <script setup>
  import { Affix as AAffix } from 'ant-design-vue'

  defineOptions({
    name: 'MAffix'
  })
  // Define props
  const props = defineProps({
    offsetBottom: {
      type: Number
    },
    offsetTop: {
      type: Number
    },
    getAffixContainer: {
      type: Function
    }
  })

  // Define emits
  const emit = defineEmits(['change'])

  // Methods
  const getContainer = () => {
    // If a custom container function is provided, use it
    if (props.getAffixContainer) {
      return props.getAffixContainer()
    }

    // Try to find the scrollable container
    // First look for .__panel (legacy support)
    let element = document.querySelector('.__panel')

    // If not found, look for the perfect scrollbar container
    if (!element) {
      element = document.querySelector('.ps-container')
    }

    // If still not found, look for the main detail scroll container
    if (!element) {
      element = document.querySelector('.main-detail-scroll')
    }

    // Return the found element or default to document.body
    return element || document.body
  }

  const change = (affixed) => {
    emit('change', affixed)
  }
  </script>
  