import { registerMockHandlers } from 'mock-api'
import { hostHandlers } from './handlers'

registerMockHandlers('host', hostHandlers)
