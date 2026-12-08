import { ref, onBeforeUnmount } from 'vue'
import { getSslCertificateApplyStatusApi } from '../ssl-certificate-api'

const DEFAULT_INTERVAL_MS = 2000
const DEFAULT_MAX_CONSECUTIVE_FAILURES = 3

// `state: 'partial'` means the new certificate IS live on at least one service — it is
// NOT a failure and must never be treated as one. Only `'failed'` means nothing went live.
export function useSslCertificateApplyStatusPoll({
  intervalMs = DEFAULT_INTERVAL_MS,
  maxConsecutiveFailures = DEFAULT_MAX_CONSECUTIVE_FAILURES,
} = {}) {
  const status = ref(null)
  const polling = ref(false)
  const expired = ref(false)
  const pollError = ref(false)

  let timer = null
  let consecutiveFailures = 0

  function stop() {
    if (timer) {
      clearInterval(timer)
      timer = null
    }
    polling.value = false
  }

  function tick(applyUuid) {
    // The api layer throws synchronously for some failures (a rejected permission check, for one),
    // and `start` calls this before it schedules the interval. Letting that throw escape leaves
    // `polling` true with no timer running, and the modal hides its close button while polling —
    // the user is then stuck on "applying" forever. Starting from a resolved promise routes a
    // synchronous throw into the same failure counter as a rejection.
    Promise.resolve()
      .then(() => getSslCertificateApplyStatusApi(applyUuid))
      .then((data) => {
        consecutiveFailures = 0
        if (data === null) {
          expired.value = true
          stop()
          return
        }
        status.value = data
        if (data.state !== 'applying') {
          stop()
        }
      })
      .catch(() => {
        consecutiveFailures += 1
        if (consecutiveFailures >= maxConsecutiveFailures) {
          pollError.value = true
          stop()
        }
      })
  }

  function start(applyUuid) {
    stop()
    expired.value = false
    pollError.value = false
    consecutiveFailures = 0
    polling.value = true
    tick(applyUuid)
    timer = setInterval(() => tick(applyUuid), intervalMs)
  }

  function reset() {
    stop()
    status.value = null
    expired.value = false
    pollError.value = false
  }

  onBeforeUnmount(stop)

  return { status, polling, expired, pollError, start, stop, reset }
}
