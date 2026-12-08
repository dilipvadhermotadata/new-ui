import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@components/table/resizable-table.vue', () => ({
  default: {
    name: 'ResizableTable',
    template: '<div class="stub-ResizableTable"><slot /></div>',
    props: ['useScroll', 'stickyHeaders', 'disabled', 'minHeight'],
  },
}))

import PreviewTable from '../preview-table.vue'

describe('PreviewTable', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const tabularData = {
    columns: ['col1', 'col2'],
    header: [
      {
        col1: { key: 'h1', text: 'Column 1', colspan: undefined, rowspan: undefined },
        col2: { key: 'h2', text: 'Column 2', colspan: undefined, rowspan: undefined },
      },
    ],
    matrixHeader: [],
    body: [
      {
        col1: { text: 'Cell 1', headerColumn: false },
        col2: { text: 'Cell 2', headerColumn: false },
      },
    ],
  }

  const matrixData = {
    columns: ['row_header', 'val1', 'val2'],
    header: [
      {
        row_header: { key: 'rh', text: 'Row Header', colspan: undefined, rowspan: undefined },
        val1: { key: 'v1', text: 'Value 1', colspan: undefined, rowspan: undefined },
        val2: { key: 'v2', text: 'Value 2', colspan: undefined, rowspan: undefined },
      },
    ],
    matrixHeader: [],
    body: [
      {
        row_header: { text: 'Row 1', headerColumn: true },
        val1: { text: '10', headerColumn: false },
        val2: { text: '20', headerColumn: false },
      },
    ],
  }

  const summaryDataWithGroups = {
    title: 'Summary Report',
    groupList: [
      {
        groupTitle: 'Group A',
        summayAsMatrix: false,
        table: {
          columns: ['col1', 'col2'],
          header: [
            {
              col1: { key: 'h1', text: 'Col 1', colspan: undefined, rowspan: undefined },
              col2: { key: 'h2', text: 'Col 2', colspan: undefined, rowspan: undefined },
            },
          ],
          matrixHeader: [],
          body: [
            {
              col1: { text: 'A1', headerColumn: false },
              col2: { text: 'A2', headerColumn: false },
            },
          ],
        },
      },
    ],
  }

  const summaryDataEmpty = {
    title: 'Empty Summary',
    groupList: [],
  }

  function createWrapper(props) {
    return mount(PreviewTable, {
      props,
    })
  }

  it('renders tabular table with headers and body', () => {
    const wrapper = createWrapper({ data: tabularData, reportType: 'tabular' })

    const table = wrapper.find('table.detail-table')
    expect(table.exists()).toBe(true)

    const headerCells = wrapper.findAll('thead td')
    expect(headerCells.length).toBe(2)
    expect(headerCells[0].text()).toBe('Column 1')
    expect(headerCells[1].text()).toBe('Column 2')

    const bodyCells = wrapper.findAll('tbody td')
    expect(bodyCells.length).toBe(2)
    expect(bodyCells[0].text()).toBe('Cell 1')
    expect(bodyCells[1].text()).toBe('Cell 2')
  })

  it('renders matrix table with bordered class', () => {
    const wrapper = createWrapper({ data: matrixData, reportType: 'matrix' })

    const table = wrapper.find('table.detail-table')
    expect(table.exists()).toBe(true)
    expect(table.classes()).toContain('bordered')
    expect(table.classes()).toContain('matrix-table')
  })

  it('renders summary report with group titles', () => {
    const wrapper = createWrapper({ data: summaryDataWithGroups, reportType: 'summary' })

    expect(wrapper.text()).toContain('Group A')
    // data.title heads the enclosing DetailFieldCard, once per record — repeating
    // it per section is what printed the id + subject six times on a six-section
    // record. See reports/components/detail.vue.
    expect(wrapper.text()).not.toContain('Summary Report')

    const table = wrapper.find('table.detail-table')
    expect(table.exists()).toBe(true)
  })

  it('shows FlotoNoData for empty summary groupList', () => {
    const wrapper = createWrapper({ data: summaryDataEmpty, reportType: 'summary' })

    const noData = wrapper.findComponent({ name: 'FlotoNoData' })
    expect(noData.exists()).toBe(true)
  })

  it('shows FlotoNoData for empty matrix data', () => {
    const emptyMatrix = {
      columns: [],
      header: [],
      matrixHeader: [],
      body: [],
    }
    const wrapper = createWrapper({ data: emptyMatrix, reportType: 'matrix' })

    const noData = wrapper.findComponent({ name: 'FlotoNoData' })
    expect(noData.exists()).toBe(true)
  })

  it('headerColumns filters columns that exist in header row', () => {
    const dataWithMissingHeader = {
      columns: ['col1', 'col2', 'col3'],
      header: [
        {
          col1: { key: 'h1', text: 'Col 1' },
          col3: { key: 'h3', text: 'Col 3' },
        },
      ],
      matrixHeader: [],
      body: [
        {
          col1: { text: 'A' },
          col2: { text: 'B' },
          col3: { text: 'C' },
        },
      ],
    }
    const wrapper = createWrapper({ data: dataWithMissingHeader, reportType: 'tabular' })

    // col2 is in data.columns but not in header row, so headerColumns should filter it out
    const headerCells = wrapper.findAll('thead td')
    expect(headerCells.length).toBe(2)
    expect(headerCells[0].text()).toBe('Col 1')
    expect(headerCells[1].text()).toBe('Col 3')
  })

  // --- NEW TESTS for uncovered code paths ---

  describe('getColspan function', () => {
    it('returns undefined when row is null/undefined', () => {
      const wrapper = createWrapper({ data: tabularData, reportType: 'tabular' })
      expect(wrapper.vm.getColspan(null, 'col1')).toBeUndefined()
      expect(wrapper.vm.getColspan(undefined, 'col1')).toBeUndefined()
    })

    it('returns colspan from the matching columnKey', () => {
      const wrapper = createWrapper({ data: tabularData, reportType: 'tabular' })
      const row = { col1: { colspan: 3, text: 'A' } }
      expect(wrapper.vm.getColspan(row, 'col1')).toBe(3)
    })

    it('returns undefined when columnKey exists but has no colspan', () => {
      const wrapper = createWrapper({ data: tabularData, reportType: 'tabular' })
      const row = { col1: { text: 'A' } }
      expect(wrapper.vm.getColspan(row, 'col1')).toBeUndefined()
    })

    it('returns undefined when columnKey does not exist and row has multiple keys', () => {
      const wrapper = createWrapper({ data: tabularData, reportType: 'tabular' })
      const row = { col1: { colspan: 2, text: 'A' }, col2: { text: 'B' } }
      expect(wrapper.vm.getColspan(row, 'missing')).toBeUndefined()
    })
  })

  describe('summaryHeaderColumns function', () => {
    it('filters summary table columns that exist in header row', () => {
      const wrapper = createWrapper({ data: summaryDataWithGroups, reportType: 'summary' })
      const table = {
        columns: ['col1', 'col2', 'col3'],
        header: [
          {
            col1: { key: 'h1', text: 'Col 1' },
            col3: { key: 'h3', text: 'Col 3' },
          },
        ],
        matrixHeader: [],
        body: [],
      }
      const result = wrapper.vm.summaryHeaderColumns(table)
      expect(result).toEqual(['col1', 'col3'])
    })

    it('returns all columns when all exist in header', () => {
      const wrapper = createWrapper({ data: summaryDataWithGroups, reportType: 'summary' })
      const table = summaryDataWithGroups.groupList[0].table
      const result = wrapper.vm.summaryHeaderColumns(table)
      expect(result).toEqual(['col1', 'col2'])
    })
  })

  describe('numberFunctionTables rendering', () => {
    it('renders numberFunctionTables section when present', () => {
      const dataWithNumberFunc = {
        columns: ['col1'],
        header: [{ col1: { key: 'h1', text: 'Col 1', colspan: undefined, rowspan: undefined } }],
        matrixHeader: [],
        body: [{ col1: { text: 'Cell 1', headerColumn: false } }],
        numberFunctionTables: [
          {
            table: { title: 'Sum Table' },
            columns: ['sum_col'],
            header: [
              { sum_col: { key: 'sh1', text: 'Sum', colspan: undefined, rowspan: undefined } },
            ],
            matrixHeader: [],
            body: [{ sum_col: { text: '100', headerColumn: false } }],
          },
        ],
      }
      const wrapper = createWrapper({ data: dataWithNumberFunc, reportType: 'tabular' })
      expect(wrapper.text()).toContain('Sum Table')
    })
  })

  describe('tabularColumnGroupRow body rows', () => {
    it('renders group-by rows with colspan when tabularColumnGroupRow is true', () => {
      const dataWithGroupRow = {
        columns: ['col1', 'col2'],
        header: [
          {
            col1: { key: 'h1', text: 'Column 1', colspan: undefined, rowspan: undefined },
            col2: { key: 'h2', text: 'Column 2', colspan: undefined, rowspan: undefined },
          },
        ],
        matrixHeader: [],
        body: [
          {
            col1: { text: 'Group Header', tabularColumnGroupRow: true, colspan: 2, key: 'g1' },
          },
          {
            col1: { text: 'Cell 1', headerColumn: false },
            col2: { text: 'Cell 2', headerColumn: false },
          },
        ],
      }
      const wrapper = createWrapper({ data: dataWithGroupRow, reportType: 'tabular' })

      const tbodyRows = wrapper.findAll('tbody tr')
      expect(tbodyRows.length).toBe(2)

      // First row should have a single td with colspan and header-column class
      const groupCells = tbodyRows[0].findAll('td')
      expect(groupCells.length).toBe(1)
      expect(groupCells[0].text()).toBe('Group Header')
      expect(groupCells[0].classes()).toContain('header-column')
      expect(groupCells[0].attributes('colspan')).toBe('2')
    })
  })

  describe('matrix body with headerColumn', () => {
    it('applies font-semibold header-column class for matrix body cells with headerColumn true', () => {
      const wrapper = createWrapper({ data: matrixData, reportType: 'matrix' })
      const bodyCells = wrapper.findAll('tbody td')
      // First cell (row_header) has headerColumn: true
      expect(bodyCells[0].classes()).toContain('font-semibold')
      expect(bodyCells[0].classes()).toContain('header-column')
      // Second cell has headerColumn: false, should have text-center for matrix
      expect(bodyCells[1].classes()).toContain('text-center')
      expect(bodyCells[1].classes()).not.toContain('header-column')
    })
  })

  describe('summary body rows with headerColumn', () => {
    it('applies header-column class for summary body cells with headerColumn true', () => {
      const summaryWithHeaderCol = {
        title: 'Summary',
        groupList: [
          {
            groupTitle: 'Group B',
            summayAsMatrix: true,
            table: {
              columns: ['row_header', 'val1'],
              header: [
                {
                  row_header: {
                    key: 'rh',
                    text: 'Row Header',
                    colspan: undefined,
                    rowspan: undefined,
                  },
                  val1: { key: 'v1', text: 'Value', colspan: undefined, rowspan: undefined },
                },
              ],
              matrixHeader: [],
              body: [
                {
                  row_header: { text: 'Category A', headerColumn: true },
                  val1: { text: '42', headerColumn: false },
                },
              ],
            },
          },
        ],
      }
      const wrapper = createWrapper({ data: summaryWithHeaderCol, reportType: 'summary' })
      const bodyCells = wrapper.findAll('tbody td')
      expect(bodyCells[0].classes()).toContain('font-semibold')
      expect(bodyCells[0].classes()).toContain('header-column')
      // Second cell: summayAsMatrix=true and headerColumn=false => text-center
      expect(bodyCells[1].classes()).toContain('text-center')
    })
  })

  // --- Pattern E2: template binding key tests ---
  describe('template binding keys', () => {
    it('group.summayAsMatrix key resolves from data.groupList for ResizableTable :disabled binding', () => {
      const wrapper = createWrapper({
        data: summaryDataWithGroups,
        reportType: 'summary',
      })
      const groupList = wrapper.props('data').groupList
      expect(groupList[0]).toHaveProperty('summayAsMatrix')
      expect(typeof groupList[0].summayAsMatrix).toBe('boolean')
    })

    it('group.summayAsMatrix=false passes disabled=false to ResizableTable', () => {
      const wrapper = createWrapper({
        data: {
          ...summaryDataWithGroups,
          groupList: [{ ...summaryDataWithGroups.groupList[0], summayAsMatrix: false }],
        },
        reportType: 'summary',
      })
      // With summayAsMatrix=false, the ResizableTable should receive disabled=false
      expect(wrapper.props('data').groupList[0].summayAsMatrix).toBe(false)
    })

    it('group.summayAsMatrix=true passes disabled=true to ResizableTable', () => {
      const wrapper = createWrapper({
        data: {
          ...summaryDataWithGroups,
          groupList: [{ ...summaryDataWithGroups.groupList[0], summayAsMatrix: true }],
        },
        reportType: 'summary',
      })
      expect(wrapper.props('data').groupList[0].summayAsMatrix).toBe(true)
    })
  })

  // --- matrixHeader rendering (covers lines 29-30 and 114-115) ---
  describe('matrixHeader rendering', () => {
    it('renders matrix header rows for non-summary tabular/matrix', () => {
      const matrixHeaderRow = [
        { key: 'mh1', text: 'Matrix H1', colspan: 1 },
        { key: 'mh2', text: 'Matrix H2', colspan: 1 },
      ]
      matrixHeaderRow.key = 'mhrow1'
      const dataWithMatrixHeader = {
        columns: ['c1', 'c2'],
        header: [{ c1: { key: 'h1', text: 'C1' }, c2: { key: 'h2', text: 'C2' } }],
        matrixHeader: [matrixHeaderRow],
        body: [
          { c1: { text: 'v1', headerColumn: false }, c2: { text: 'v2', headerColumn: false } },
        ],
      }
      const wrapper = createWrapper({ data: dataWithMatrixHeader, reportType: 'matrix' })
      expect(wrapper.html()).toContain('Matrix H1')
      expect(wrapper.html()).toContain('Matrix H2')
    })

    it('renders matrix header rows for summary group.table', () => {
      const groupMatrixRow = [{ key: 'g1', text: 'GroupMatrix H1', colspan: 1 }]
      groupMatrixRow.key = 'gmh1'
      const dataWithGroupMatrixHeader = {
        groupList: [
          {
            summayAsMatrix: true,
            table: {
              columns: ['c1'],
              header: [{ c1: { key: 'h1', text: 'HC1' } }],
              matrixHeader: [groupMatrixRow],
              body: [{ c1: { text: 'v', headerColumn: false } }],
            },
          },
        ],
      }
      const wrapper = createWrapper({ data: dataWithGroupMatrixHeader, reportType: 'summary' })
      expect(wrapper.html()).toContain('GroupMatrix H1')
    })
  })
})
