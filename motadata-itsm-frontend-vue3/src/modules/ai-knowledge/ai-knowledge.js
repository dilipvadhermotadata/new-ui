import BaseModule from '../baseModules'
import routes from './ai-knowledge-routes.js'
import config from './config'

class AiKnowledgeModule extends BaseModule {
  constructor() {
    super(config.name, config)
    this.routes = routes
  }

  // Routes for this module are attached under the Setting module routes.
  // Avoid registering standalone routes here to prevent duplicate paths.
  getRoutes() {
    return []
  }
}

export default AiKnowledgeModule
