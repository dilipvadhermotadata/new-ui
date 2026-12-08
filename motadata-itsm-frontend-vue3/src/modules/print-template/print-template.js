import BaseModule from '../baseModules'
import routes from './print-template-routes'
import config from './config'

class PrintTemplateModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default PrintTemplateModule
