// The library's MIcon defaults to the Font Awesome *Light* ("fal") set, which is Pro-only.
// For the preview we re-register free solid icons under the "fal" prefix so every
// component renders its built-in icons, and also register the regular solid set ("fas").
import { MIconLibrary } from '@/index.js'
import { fas } from '@fortawesome/free-solid-svg-icons'
import { far } from '@fortawesome/free-regular-svg-icons'
import {
  faCheck, faXmark, faCircleExclamation, faCircleInfo, faChevronDown, faChevronRight,
  faClock, faCalendarDays, faMagnifyingGlass, faSpinner, faCircleXmark, faUser, faBell,
  faGear, faTicket, faHouse, faChartLine, faPlus, faTrash, faPen, faDownload, faUpload,
  faEllipsisVertical, faStar, faHeart, faFilter, faInbox, faServer, faLaptop, faShieldHalved,
} from '@fortawesome/free-solid-svg-icons'

const as = (def, iconName, prefix = 'fal') => {
  const [w, h, , unicode, path] = def.icon
  return { prefix, iconName, icon: [w, h, [], unicode, path] }
}

const map = {
  check: faCheck, times: faXmark, 'exclamation-circle': faCircleExclamation,
  'info-circle-outline': faCircleInfo, 'info-circle': faCircleInfo,
  'chevron-down': faChevronDown, 'chevron-right': faChevronRight, clock: faClock,
  'calendar-alt': faCalendarDays, search: faMagnifyingGlass, 'spinner-third': faSpinner,
  'times-circle': faCircleXmark, user: faUser, bell: faBell, cog: faGear, ticket: faTicket,
  home: faHouse, 'chart-line': faChartLine, plus: faPlus, trash: faTrash, pen: faPen,
  download: faDownload, upload: faUpload, 'ellipsis-v': faEllipsisVertical, star: faStar,
  heart: faHeart, filter: faFilter, inbox: faInbox, server: faServer, laptop: faLaptop,
  shield: faShieldHalved,
}

export function registerIcons() {
  MIconLibrary.add(...Object.entries(map).map(([name, def]) => as(def, name)))
  MIconLibrary.add(...Object.values(fas), ...Object.values(far))
}
