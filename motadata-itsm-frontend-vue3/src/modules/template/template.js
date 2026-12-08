import BaseModule from '../baseModules'
import routes from './template-routes'
import config from './config'

class TemplatesModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default TemplatesModule
