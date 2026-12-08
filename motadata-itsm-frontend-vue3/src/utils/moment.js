/**
 * Moment.js with Java Date Format (JDF) support.
 *
 * Vue 2: main.js imports moment-java-format-parser; no utils/moment.js.
 * Vue 3: Re-exports moment after parser extends it (parser uses ESM import, no require).
 */
import moment from 'moment'
import '../moment-java-format-parser'

export default moment
