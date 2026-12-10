/**
 * Rules for Placeholder (MPlaceholder) — DEV SUGGESTED and CODE SUGGESTED.
 *
 * Naming: the product's MPlaceholder is a LOADING SKELETON (animated bars from
 * vue-content-loader), not a placeholder for missing content. Mature design systems
 * call this a Skeleton (Carbon SkeletonText / SkeletonPlaceholder, Polaris
 * SkeletonBodyText, Atlassian Skeleton, Base Web Skeleton, MUI Skeleton); Bootstrap
 * is the one that calls it "placeholders". Static, empty or missing content is a
 * different component everywhere: Empty state (FlotoNoData → EmptyState) and the
 * upload area (MUpload → FileUpload dropzone). The suggested system therefore names
 * it Skeleton and keeps "Placeholder" only as the old product name.
 *
 * Product use (motadata-itsm-frontend-vue3/src, 2026-12-10): 6 uses of MPlaceholder:
 * 5 under charts that are still loading (with a "Building Chart..." heading),
 * 1 for "Load more" at the end of a list (crud container, 200px).
 */
import { h } from 'vue'
import { usesOf, today, variants } from './helpers'
import DsSkeleton from './DsSkeleton.vue'
import DsEmptyState from './DsEmptyState.vue'
import DsFileUpload from './DsFileUpload.vue'

const frame = (w, render) => () => h('div', { style: `width:${w}px;max-width:100%;padding:12px;border:1px solid var(--border-color);border-radius:8px;background:var(--page-background-color)` }, [render()])
const withHeading = (render, text) => () => h('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:4px;width:100%' }, [render(), h('h5', { style: 'margin:0' }, text)])
const sk = (props) => () => h(DsSkeleton, props)

const NAMING =
  'Despite its name, MPlaceholder is a loading skeleton (animated grey shapes), not a placeholder for missing content.'

export const DEV_P = {
  Placeholder: {
    component: '<MPlaceholder>',
    summary:
      'MPlaceholder draws grey animated bars while content loads, a skeleton, despite its name. The product uses it 6 times: 5 under charts that are still loading and once for "Load more" at the end of a list. The developers’ site has no page for it. DEV SUGGESTED keeps it for those two cases only, with the library’s own presets and colours, and points empty content and upload areas to their own components.',
    today: '20 text bars by default · list / bullets presets · per-screen colours · a heading under it on charts',
    suggested: 'charts: FlotoContentLoader skeleton="chart" (as the 3 other chart loads) · load more: MPlaceholder type="list" with the theme colours · no text under it',
    useCases: [
      {
        title: 'Chart still loading',
        where: 'Dashboard widgets, report detail, chart and survey renderers (5 uses)',
        today: frame(260, withHeading(today('MPlaceholder', { lines: 5 }), 'Building Chart...')),
        use: frame(260, today('FlotoContentLoader', { loading: true, skeleton: 'chart' }, () => 'loaded')),
        code: '<FlotoContentLoader :loading="!options.series.length" skeleton="chart">\n  <Chart :options="options" />\n</FlotoContentLoader>',
        avoid: 'text bars for a chart; a "Building Chart..." heading under the bars',
        count: 5,
      },
      {
        title: 'Loading more rows at the end of a list',
        where: 'Lists with "Load more" (crud container)',
        today: frame(260, today('MPlaceholder', { width: '100%', height: 200 })),
        use: frame(260, today('MPlaceholder', { type: 'list', primaryColor: 'var(--loader-primary-color)', secondaryColor: 'var(--loader-secondary-color)' })),
        code: '<MPlaceholder v-if="loadingMore" type="list"\n  primary-color="var(--loader-primary-color)" secondary-color="var(--loader-secondary-color)" />',
        avoid: 'a 200px block of bars; the default hex colours (they stay light in the dark theme)',
        count: 1,
      },
      {
        title: 'Nothing to show (not a placeholder)',
        where: 'Empty list, no search results',
        today: frame(260, today('FlotoNoData', { size: 'small' })),
        use: frame(260, today('FlotoNoData', { size: 'small' })),
        code: '<FlotoNoData size="small" />',
        avoid: 'MPlaceholder: it says "loading" for ever',
        count: usesOf('FlotoNoData'),
      },
    ],
    retire: [
      { from: 'MPlaceholder under a chart + <h5>Building Chart...</h5>', to: 'FlotoContentLoader skeleton="chart"', count: 5 },
      { from: ':height="200" (a fixed block)', to: 'type="list" in the shape of the rows', count: 1 },
      { from: 'MPlaceholder with the default colours (fixed light hex)', to: 'primary-color / secondary-color = var(--loader-primary-color) / var(--loader-secondary-color)' },
    ],
    rules: [
      NAMING,
      'Show it only while the data loads; swap it for the content (or the empty state) as soon as the answer arrives.',
      'Charts use FlotoContentLoader skeleton="chart"; lists use MPlaceholder type="list". Match the shape of what is coming.',
      'No text in or under it. Pass the theme colours (var(--loader-primary-color) / var(--loader-secondary-color)); the defaults are fixed light-theme hex.',
      'Nothing to show is FlotoNoData; a place to add a file is the upload area (MUpload), never MPlaceholder.',
    ],
  },
}

export const CODE_P = {
  Placeholder: {
    component: '<Skeleton>',
    useCases: [
      {
        title: 'Chart still loading',
        where: 'Dashboard widgets, report detail, chart renderers',
        use: frame(260, sk({ preset: 'chart', label: 'Building chart' })),
        code: '<Skeleton v-if="!options.series.length" preset="chart" label="Building chart" />\n<Chart v-else :options="options" />',
        avoid: 'text bars for a chart; visible "Building Chart..." text',
        count: 5,
      },
      {
        title: 'Loading more rows at the end of a list',
        where: 'Lists with "Load more"',
        use: frame(260, sk({ preset: 'list', rows: 2, label: 'Loading more requests' })),
        code: '<Skeleton v-if="loadingMore" preset="list" :rows="2" label="Loading more requests" />',
        avoid: 'a fixed 200px block',
        count: 1,
      },
      {
        title: 'Nothing to show (not a skeleton)',
        where: 'Empty list, no search results',
        use: frame(260, () => h(DsEmptyState, { size: 'sm', variant: 'no-results', title: 'No requests match', description: 'Try another filter.' })),
        code: '<EmptyState size="sm" variant="no-results" title="No requests match" description="Try another filter." />',
        avoid: 'a skeleton that never ends',
        count: usesOf('FlotoNoData'),
      },
      {
        title: 'A place to add a file (not a skeleton)',
        where: 'Attachments, imports',
        use: frame(260, () => h(DsFileUpload, { variant: 'dropzone', help: 'PDF or image, up to 10 MB' })),
        code: '<FileUpload variant="dropzone" help="PDF or image, up to 10 MB" />',
        avoid: 'a dashed box drawn per screen',
      },
    ],
    rules: [
      'Placeholder is the old product name. In the suggested system it is Skeleton: grey shapes, a soft shimmer, no text, shown only while data loads.',
      'Pick the preset in the shape of what is coming: chart, list, table, form, card, text or avatar. rows sets how many.',
      'Give it a label for screen readers ("Building chart"); it shows no visible text.',
      'Replace it with the content, or with an EmptyState, as soon as the answer arrives.',
      'Static, empty or missing content is EmptyState; a place to add a file is FileUpload. Never a skeleton.',
      'One shimmer and one colour from the theme; it stops for people who turn off motion.',
    ],
  },
}
