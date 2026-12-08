<template>
  <div>
    <template v-for="(part, index) in notificationParts" :key="index">
      <FlotoLink v-if="part.link" :key="part.text" target="_blank" :to="part.link">
        {{ part.text }}
      </FlotoLink>
      <FlotoUserDrawer v-else-if="part.user" :user="part.user" />
      <FlotoTaskDrawer v-else-if="part.task" :task-id="part.task.id" disabled>
        <template v-slot:trigger="{ open }">
          <FlotoAnchorLink @click="open">
            {{ part.text }}
          </FlotoAnchorLink>
        </template>
      </FlotoTaskDrawer>
      <FlotoAnchorLink
        v-else-if="part.externalLink"
        :key="part.text"
        :href="part.externalLink"
        target="_blank"
      >
        {{ part.text }}
      </FlotoAnchorLink>
      <template v-else>
        {{ part.text }}
      </template>
    </template>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import Replace from 'lodash/replace'
import { getDetailLinkForModule } from '@utils/get-module-detail-link'
import { useModulesStore } from '@state/modulesStore'

defineOptions({
  name: 'NotificationTitle',
})

// Props
const props = defineProps({
  text: { type: String, required: true },
  links: {
    type: Array,
    default() {
      return []
    },
  },
})

// Inject modules store
const modulesStore = useModulesStore()

// Titles like "Your approval 'Approval Required for - INC-1' on Request INC-1" repeat the id
// inside quoted subject text; the record reference comes last, so link the last whole-token match.
function markLastLinkText(source, linkText) {
  const padded = ` ${source}`
  let index = padded.lastIndexOf(` ${linkText}`)
  // Skip prefix matches so "INC-1" never links inside "INC-10"
  while (index !== -1 && /\w/.test(padded.charAt(index + linkText.length + 1))) {
    index = index === 0 ? -1 : padded.lastIndexOf(` ${linkText}`, index - 1)
  }
  if (index === -1) {
    return padded
  }
  return `${padded.slice(0, index)} ##${linkText}## ${padded.slice(index + linkText.length + 1)}`
}

// Computed properties
const notificationParts = computed(() => {
  if ((props.links || []).length) {
    const markedString = props.links.reduce((result, link) => {
      // Raw substring count on purpose: "INC-10" must count toward "INC-1" so it never gets prefix-linked
      const occurrences = ` ${result}`.split(` ${link.text}`).length - 1
      if (occurrences > 1) {
        return markLastLinkText(result, link.text)
      }
      return Replace(` ${result}`, ` ${link.text}`, ` ##${link.text}## `)
    }, props.text)
    const notificationParts = markedString
      .split('##')
      .filter(Boolean)
      .map((part) => {
        let obj = { text: part }
        const linkPart = props.links.find(({ text }) => text === part)
        if (linkPart) {
          obj = {
            ...obj,
            ...getDetailLinkForModule(linkPart.model, linkPart.id, modulesStore, linkPart.type),
          }
        }
        return obj
      })
    return notificationParts
  }
  return [{ text: props.text }]
})
</script>
