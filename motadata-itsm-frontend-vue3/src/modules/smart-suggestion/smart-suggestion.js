import BaseModule from '../baseModules'
import routes from './smart-suggestion-routes'
import config from './config'

class SmartSuggestionsModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }
}

export default SmartSuggestionsModule
