import MIcon from './Icon.vue'
import { library } from '@fortawesome/fontawesome-svg-core'

export { MLucideLibrary, lucideRegistry } from './lucide-registry'

// Export MIconLibrary for icon registration
export const MIconLibrary = {
  add: (...icons) => {
    // Filter out any undefined or null icons
    const validIcons = icons.filter(icon => icon && typeof icon === 'object')
    if (validIcons.length > 0) {
      library.add(...validIcons)
    }
  }
}

export default MIcon
