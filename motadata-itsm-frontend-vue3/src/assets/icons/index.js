import { MIconLibrary, MLucideLibrary } from '@ui/components/Icon'

export const addIcons = (...icons) => MIconLibrary.add(...icons)

import('./regular').then((i) => addIcons(...(i.default || i)))
import('./light').then((i) => addIcons(...(i.default || i)))
import('./duotone').then((i) => addIcons(...(i.default || i)))
import('./solid').then((i) => addIcons(...(i.default || i)))

// Chained, not four independent imports: these files share glyph names with each
// other and with lucide.js, and the winner used to be fixed by registration order
// in the FontAwesome library. Left to separate import() calls, whichever chunk
// landed first would decide instead. Order below is that old order — lucide.js
// last, still shadowing every same-named custom glyph.
const add = (i) => MLucideLibrary.add(i.default || i)

import('./lucide-custom')
  .then(add)
  .then(() => import('./ai-icons'))
  .then(add)
  .then(() => import('./workflow'))
  .then(add)
  .then(() => import('./lucide'))
  .then(add)
