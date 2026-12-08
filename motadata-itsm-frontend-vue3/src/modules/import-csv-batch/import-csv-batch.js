import BaseModule from '../baseModules'
import routes from './import-csv-batch-routes'
import config from './config'

class ImportCsvBatchModule extends BaseModule {
  constructor() {
    super('import-csv-batch', config)
    this.routes = routes
  }
}

export default ImportCsvBatchModule
