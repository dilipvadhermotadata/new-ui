import BaseModule from '../baseModules'
import routes from './custom-rules-routes'
import config from './config'

class CustomRulesModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default CustomRulesModule
