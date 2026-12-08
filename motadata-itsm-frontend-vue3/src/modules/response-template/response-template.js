import BaseModule from '../baseModules'
import routes from './response-template-routes'
import config from './config'

class ResponseTemplateModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default ResponseTemplateModule
