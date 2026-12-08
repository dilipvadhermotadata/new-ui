import { lucideRegistry } from '@ui/components/Icon'

/**
 * Storybook loader: the product registers Lucide glyphs asynchronously
 * (`src/assets/icons/index.js`, `lucide.js` last). An `MIcon` that renders before
 * that finishes falls back to Font Awesome and logs "Could not find icon".
 * Add `loaders: [waitForIcons]` to a story/meta that renders Lucide-only names.
 */
export async function waitForIcons(timeout = 20000) {
  const start = Date.now()
  while (!lucideRegistry['lucide-plus'] && Date.now() - start < timeout) {
    await new Promise((r) => setTimeout(r, 25))
  }
  console.log('ICONWAIT', Date.now() - start, Object.keys(lucideRegistry).length)
  return {}
}
