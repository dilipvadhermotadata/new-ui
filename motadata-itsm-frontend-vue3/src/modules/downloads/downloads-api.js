import api from '@api'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'
import { portalPrefix } from '@utils/portal-path'

const getQualifications = (filters) => {
  const qualDetails = []

  if (filters.createdById) {
    qualDetails.push(
      buildRelationalQualificationStructure(
        'createdById',
        'in',
        [filters.createdById],
        'long',
        'db'
      )
    )
  }

  if (filters.fromDate && filters.toDate) {
    qualDetails.push(
      buildRelationalQualificationStructure(
        'triggeredTime',
        'between',
        [filters.fromDate, filters.toDate],
        'long',
        'db'
      )
    )
  }

  return qualDetails
}

export function getDownloadHistoryAPi(filters, searchCriteria, limit, offset) {
  const qualDetails = [...((searchCriteria || {}).quals || []), ...getQualifications(filters)]
  return api
    .post(
      `/downloadhistory/search/byqual`,
      {
        qualDetails: qualDetails.length ? buildFlatQualificationStructure(qualDetails) : undefined,
      },
      {
        params: {
          offset: offset || 0,
          size: limit === undefined ? 20 : limit,
          sort_by: 'createdTime',
        },
        notify: false,
      }
    )
    .then((data) => {
      return {
        items: data.objectList || [],
        total: data.totalCount,
      }
    })
}

export function reDownloadApi(id, downloadSource) {
  // Patch re-downloads are served outside the analytics service; every other
  // module routes through /analytics/downloadhistory/redownload/...
  const url =
    downloadSource === 'analytics'
      ? `/analytics${portalPrefix()}/downloadhistory/redownload/${id}`
      : `${portalPrefix()}/downloadhistory/redownload/${id}`
  return api
    .get(url, {
      responseType: 'blob',
      notify: false,
      isResponseHeader: true,
      timeout: 0,
    })
    .then(({ data, fileName }) => {
      return import('file-saver').then((FS) => {
        return FS.saveAs(data, fileName)
      })
    })
}

export function cancelDownloadApi(id, downloadSource) {
  // Patch cancel requests are served outside the analytics service; every
  // other module routes through /analytics/downloadhistory/cancel/...
  const url =
    downloadSource === 'analytics'
      ? `/analytics/downloadhistory/cancel/${id}`
      : `/downloadhistory/cancel/${id}`
  return api.post(url, {
    notify: true,
  })
}
