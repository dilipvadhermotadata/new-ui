# AI Platform Architecture

Comprehensive documentation for the AI features in Motadata ITSM, including AI Governance, Knowledge Collection, and AI Chatbot.

## Table of Contents
- [Platform Overview](#platform-overview)
- [AI Governance](#ai-governance)
- [AI Knowledge Collection](#ai-knowledge-collection)
- [AI Chatbot](#ai-chatbot)
- [Integration & Data Flow](#integration--data-flow)

---

# Platform Overview

The AI Platform consists of three integrated pillars:

1. **AI Governance** - Controls, policies, and analytics for AI usage
2. **AI Knowledge Collection** - Document indexing, web crawling, and knowledge base management
3. **AI Chatbot** - User-facing AI assistant with context-aware responses

```
┌─────────────────────────────────────────────────────────────────┐
│                     AI Platform Architecture                     │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌──────────────────┐  ┌────────────────┐  ┌────────────────┐  │
│  │  AI Governance   │  │   Knowledge    │  │   AI Chatbot   │  │
│  │                  │  │   Collection   │  │                │  │
│  │  • Analytics     │  │  • Folders     │  │  • Sessions    │  │
│  │  • Settings      │  │  • Collections │  │  • Streaming   │  │
│  │  • Similarity    │  │  • Sources     │  │  • RAG         │  │
│  │  • Vector Store  │  │  • Indexing    │  │  • Tools       │  │
│  └────────┬─────────┘  └────────┬───────┘  └────────┬───────┘  │
│           │                     │                    │           │
│           └─────────────────────┴────────────────────┘           │
│                                 │                                │
│                       ┌─────────▼─────────┐                      │
│                       │   AI Backend      │                      │
│                       │  (Agno/FastAPI)   │                      │
│                       │                   │                      │
│                       │  • Agent Runtime  │                      │
│                       │  • Vector DB      │                      │
│                       │  • LLM Gateway    │                      │
│                       └───────────────────┘                      │
└──────────────────────────────────────────────────────────────────┘
```

---

# AI Governance

## Overview

Manage AI configurations, policies, and monitor usage across the platform.

**Location**: `src/modules/ai-management/views/governance/`

## Features

### 1. Analytics Tab
Monitor AI usage, token consumption, and performance metrics.

**Component**: `governance/components/analytics-tab.vue`

### 2. General Tab
Configure global AI settings and policies.

**Component**: `governance/components/general-tab.vue`

**Settings**:
- **Global AI Control**: Enable/disable AI agents globally
- **Portal Selection**: Choose where AI is available
- **Memory Retention**: Configure retention period (30/60/90/custom days)
- **Chat History Retention**: Configure history retention
- **Model Access Policy**: 
  - Blocked mode: Block specific models
  - Allowed mode: Allow only specific models
- **PII Configuration**: Detect and mask sensitive data
- **Content Restrictions**: Blocked words, topics, guardrails

### 3. Similarity Tab
Configure AI-powered similarity detection for duplicate prevention.

**Component**: `governance/components/similarity-tab.vue`

**Features**:
- Enable/disable similarity detection
- Select AI model for embeddings
- Configure similarity score threshold
- Set result count
- Choose modules to apply

### 4. Vector Store Tab
Manage vector database configuration and indexing.

**Component**: `governance/components/configuration-tab.vue`

**Features**:
- Embedding history
- Re-index documents
- Vector store statistics

## API Endpoints

```javascript
// Governance Configuration
GET    /ai_studio/ai_governance_config
POST   /ai_studio/ai_governance_config

// Similarity Configuration
GET    /ai_studio/ai_similarity_config
POST   /ai_studio/ai_similarity_config
POST   /ai_studio/ai_similarity_config/toggle

// Embedding/Vector Store
POST   /ai_studio/regenerate_embeddings
GET    /ai_studio/embedding_history
```

## Data Transformers

**File**: `src/data/ai-management.js`

```javascript
transformAiGovernanceConfig(data)
transformAiGovernanceConfigForServer(data)
transformPiiSupportedData(data)
transformEmbeddingHistory(data)
```

---

# AI Knowledge Collection

## Overview

Manage knowledge bases that AI agents use to provide contextual responses.

**Location**: `src/modules/ai-management/views/knowledge/`

## Architecture

```
AI Knowledge Collection (Hierarchical)
│
├── Folders (Organizational Units)
│   ├── Folder 1
│   │   ├── Knowledge Set 1
│   │   │   ├── File Source (PDF, DOCX, etc.)
│   │   │   ├── Website Source
│   │   │   │   ├── Page 1 (indexed)
│   │   │   │   └── Page 2 (indexed)
│   │   │   └── KB Article Source
│   │   └── Knowledge Set 2
│   └── Folder 2
```

## Components

### Main Views

**[knowledge.vue](../../../modules/ai-management/views/knowledge/knowledge.vue)** - Folder List
- Grid/List view toggle
- Search and filter
- Create/Edit/Delete folders

**[knowledge-detail.vue](../../../modules/ai-management/views/knowledge/knowledge-detail.vue)** - Knowledge Sets
- Shows all knowledge sets in a folder
- Create/Edit/Delete knowledge sets

**[collection-element-view.vue](../../../modules/ai-management/views/knowledge/collection-element-view.vue)** - Sources
- Tabbed view: Files / Websites / KB Articles
- Add/Delete sources
- View indexing status

### Key Components

#### Folders
**Component**: `knowledge/components/create-folder-drawer.vue`

**Features**:
- Name and description
- Access control (public, company, user group, user)
- Shows knowledge set count

#### Knowledge Sets
**Component**: `knowledge/components/create-collection-drawer.vue`

**Features**:
- Name and description
- Belongs to a folder
- Statistics (files, websites, KB articles, size, agent count)

#### Knowledge Sources

**File Upload**: `knowledge/components/add-file-modal.vue`
- Supported: PDF, DOCX, TXT, etc.
- Configurable chunking (size, overlap)

**Website Crawling**: Multi-step wizard
1. `website-crawling/Step1URL.vue` - Enter URL, configure crawl
2. `website-crawling/Step2Crawl.vue` - Real-time progress (WebSocket)
3. `website-crawling/Step3Index.vue` - Select pages to index

**KB Articles**: `knowledge/components/add-article-drawer.vue`

## Workflow: Adding a Website

```
1. User enters URL + crawl settings
   │
   ▼
2. POST createAiKnowledgeSourceApi()
   │
   ▼
3. Backend starts crawling
   │
   ▼
4. WebSocket sends progress updates
   │
   ▼
5. User selects pages to index
   │
   ▼
6. POST bulkIndexAiKnowledgeSourceApi()
   │
   ▼
7. Vector DB indexes selected pages
   │
   ▼
8. Source marked as "Indexed"
```

## API Endpoints

```javascript
// Folders
POST   /ai_studio/ai_knowledge_set_folder
POST   /ai_studio/ai_knowledge_set_folder/search/byqual
GET    /ai_studio/ai_knowledge_set_folder/{id}
PATCH  /ai_studio/ai_knowledge_set_folder/{id}
DELETE /ai_studio/ai_knowledge_set_folder/{id}

// Knowledge Sets
POST   /ai_studio/ai_knowledge_set
POST   /ai_studio/ai_knowledge_set/search/byqual
GET    /ai_studio/ai_knowledge_set/{id}
PATCH  /ai_studio/ai_knowledge_set/{id}
DELETE /ai_studio/ai_knowledge_set/{id}
GET    /ai_studio/ai_knowledge_set/tree

// Knowledge Sources
POST   /ai_studio/ai_knowledge_source
POST   /ai_studio/ai_knowledge_source/bulk
POST   /ai_studio/ai_knowledge_source/search/byqual
DELETE /ai_studio/ai_knowledge_source/{id}
POST   /ai_studio/ai_knowledge_source/bulk/delete
GET    /ai_studio/ai_knowledge_source/{id}/chunks
GET    /ai_studio/ai_knowledge_source/chunk/{id}

// Website Crawling
POST   /ai_studio/website/crawl
GET    /ai_studio/website/{docId}/pages
POST   /ai_studio/website/{docId}/index
```

## Data Transformers

**File**: `src/data/ai-management.js`

```javascript
transformAiFolder(folder)
transformAiFolderForServer(folder)
transformAiKnowledgeSet(data)
transformAiKnowledgeSetForServer(data)
transformAiKnowledgeSource(data)
transformAiKnowledgeSetTree(data)
```

---

# AI Chatbot

## Overview

User-facing AI assistant for help and automation, built with Vue 3 Composition API and integrated with Agno AI framework.

**Location**: `src/components/ai-chatbot/`

## Directory Structure

```
src/components/ai-chatbot/
├── index.js                    # Public API exports
├── api.js                      # API client for AI backend
├── AiChatProvider.vue          # Context provider
├── AiChatbot.vue               # Main container
│
├── components/
│   ├── ChatWindow.vue          # Window container
│   ├── ChatHeader.vue          # Header with actions
│   ├── ChatBody.vue            # Messages container
│   ├── ChatInput.vue           # Text input
│   ├── MessageList.vue         # Message renderer
│   ├── FloatingButton.vue      # Floating button
│   ├── SessionHistory.vue      # Sessions list
│   │
│   └── messages/
│       ├── UserMessage.vue
│       ├── AssistantMessage.vue
│       ├── StreamingMessage.vue
│       ├── ToolCallMessage.vue
│       ├── ToolResultMessage.vue
│       ├── SourcesRenderer.vue  # Shows knowledge sources
│       └── WelcomeMessage.vue
│
├── composables/
│   ├── useAiChat.js            # Inject context
│   ├── useAiChatState.js       # State management
│   ├── useAiChatActions.js     # Chat actions
│   ├── useToolCalls.js         # Tool handling
│   ├── useAiWebSocket.js       # WebSocket
│   ├── usePageContext.js       # Page context for RAG
│   └── actions/
│       ├── eventHandlers.js    # SSE event handlers
│       └── sessionActions.js   # Session CRUD
│
├── services/
│   ├── sse-service.js          # Server-Sent Events
│   └── websocket-service.js    # WebSocket client
│
└── utils/
    └── markdown.js             # Markdown rendering
```

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                  AiChatProvider.vue                     │
│  (Context via provide/inject)                           │
├─────────────────────────────────────────────────────────┤
│                                                          │
│  ┌───────────────┐  ┌──────────────┐  ┌─────────────┐  │
│  │ ChatState     │  │ ChatActions  │  │ WebSocket   │  │
│  │ PageContext   │  │ ToolCalls    │  │ HumanLoop   │  │
│  └───────┬───────┘  └──────┬───────┘  └──────┬──────┘  │
│          │                  │                 │          │
│          └──────────────────┴─────────────────┘          │
│                             │                            │
│                      inject(AI_CHAT_KEY)                 │
│                             │                            │
├─────────────────────────────┼────────────────────────────┤
│                             ▼                            │
│  ┌──────────────────────────────────────────────────┐   │
│  │              AiChatbot.vue                       │   │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────────┐   │   │
│  │  │ Header   │  │   Body   │  │    Input     │   │   │
│  │  └──────────┘  │ Messages │  └──────────────┘   │   │
│  │                └──────────┘                      │   │
│  └──────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────┘
```

## Core Composables

### useAiChatState.js
Central reactive state:
```javascript
{
  messages,              // Chat messages
  streamingContent,      // Current stream
  streamingState,        // IDLE | STREAMING | COMPLETED
  isOpen, isMinimized,   // UI state
  currentSessionId,      // Active session
  selectedAgentUuid      // Selected agent/team
}
```

### useAiChatActions.js
Business logic:
```javascript
sendMessage(message)     // Send message, start SSE
stopGeneration()         // Abort stream
loadSession(sessionId)   // Load history
clearChat()              // Reset state
```

### usePageContext.js
Extract page context for RAG:
```javascript
{
  module_name,    // Current module
  record_id,      // Record ID
  page_url,       // Page URL
  page_title      // Page title
}
```

## Data Flow

### Sending a Message with RAG

```
User types message
       │
       ▼
1. Extract page context (module, record)
       │
       ▼
2. Add user message to state
       │
       ▼
3. POST /api/ai/v1/agents/{id}/runs (SSE)
   Body: { user_message, page_context }
       │
       ▼
4. Backend retrieves relevant knowledge
   - Generate query embedding
   - Search vector DB
   - Top K chunks selected
       │
       ▼
5. LLM generates response with context
       │
       ▼
6. Stream response via SSE events:
   - RunContent → append to stream
   - ToolCallStarted → show tool chip
   - ToolCallCompleted → show result
   - Sources → show attribution
       │
       ▼
7. Display with source pills
```

### Source Attribution

**Component**: `messages/SourcesRenderer.vue`

Groups sources by `document_id` and `content_type`, displays as pills with icons:

```vue
<div class="sources-section">
  <div class="sources-header">
    <MIcon name="link" />
    <span>Sources ({{ uniqueSources.length }})</span>
  </div>
  
  <div class="sources-pills">
    <MTooltip v-for="source in uniqueSources">
      <div class="source-pill">
        <MIcon :name="getSourceIcon(source.content_type)" />
        <span>{{ source.source_name }}</span>
      </div>
    </MTooltip>
  </div>
</div>
```

## Key Features

### 1. Real-time Streaming
- Server-Sent Events (SSE) for efficient streaming
- Character-by-character typing effect
- Graceful abort handling

### 2. RAG (Retrieval Augmented Generation)
- Page context extraction
- Knowledge collection integration
- Source attribution for transparency

### 3. Tool Calls
- Visual status chips
- Specialized result renderers
- Error handling

### 4. Session Management
- Persistent chat history
- Session search and management
- Rename/delete sessions

### 5. Human-in-Loop
- Form-based user input
- Timeout handling
- WebSocket integration

## API Endpoints

```javascript
// Sessions
GET    /api/ai/v1/sessions
GET    /api/ai/v1/sessions/{id}
DELETE /api/ai/v1/sessions/{id}
POST   /api/ai/v1/sessions/{id}/rename
GET    /api/ai/v1/sessions/{id}/runs

// Agent Runs (SSE)
POST   /api/ai/v1/agents/{id}/runs
POST   /api/ai/v1/agents/{id}/runs/{runId}/cancel

// Team Runs (SSE)
POST   /api/ai/v1/teams/{id}/runs
POST   /api/ai/v1/teams/{id}/runs/{runId}/cancel

// WebSocket
GET    /api/ai/v1/ws/socket/handshake-token
WS     /api/ai/v1/ws
```

## Message Types

| Type | Component | Description |
|------|-----------|-------------|
| `TEXT` (user) | `UserMessage.vue` | User input |
| `TEXT` (assistant) | `AssistantMessage.vue` | AI response with markdown |
| `STREAMING` | `StreamingMessage.vue` | Live streaming |
| `TOOL_CALL` | `ToolCallMessage.vue` | Tool execution status |
| `TOOL_RESULT` | `ToolResultMessage.vue` | Tool result |
| `WELCOME` | `WelcomeMessage.vue` | Initial welcome |
| `SYSTEM` | `SystemMessage.vue` | System notifications |

## Usage Example

```vue
<template>
  <AiChatProvider
    :agent-id="agentId"
    :page-context="currentPageContext"
  >
    <AiChatbot title="ServiceOps AI" />
  </AiChatProvider>
</template>

<script setup>
import { AiChatProvider, AiChatbot } from '@/components/ai-chatbot'

const agentId = 'agent-uuid'
const currentPageContext = {
  module_name: 'ticket',
  record_id: '12345'
}
</script>
```

---

# Integration & Data Flow

## RAG (Retrieval Augmented Generation) Flow

```
1. User asks question
   │
   ▼
2. Extract page context (module, record)
   │
   ▼
3. Send to AI service with context
   │
   ▼
4. AI service generates query embedding
   │
   ▼
5. Search vector database
   │
   ▼
6. Retrieve relevant chunks from knowledge collections
   │
   ▼
7. Rank by similarity score (configurable threshold)
   │
   ▼
8. Select Top K chunks (configurable)
   │
   ▼
9. Construct prompt with chunks as context
   │
   ▼
10. LLM generates response
   │
   ▼
11. Stream response to frontend with sources
   │
   ▼
12. Display with source attribution pills
```

## Knowledge Indexing Flow

```
1. Upload file / Add website / Link KB article
   │
   ▼
2. Create Knowledge Source record
   │
   ▼
3. Extract text content
   │
   ▼
4. Split into chunks (configurable size/overlap)
   │
   ▼
5. Generate embeddings for each chunk
   │
   ▼
6. Store vectors in vector database
   │
   ▼
7. Update knowledge set statistics
   │
   ▼
8. Mark source as "Indexed"
```

## Agent/Team Configuration

**Location**: `src/modules/ai-management/views/ai-studio/`

Agents and teams can be configured with:
- **Knowledge Collections**: Selected from hierarchical tree
- **Top K Results**: Number of chunks to retrieve
- **Vector Score Threshold**: Minimum similarity score
- **Tools**: Actions the agent can perform

**Component**: `ai-management/components/knowledge-tools-section.vue`

## Module-Specific Integration

Each module can embed the chatbot with specific context:

```vue
<!-- In Ticket Module -->
<AiChatbot
  :agent-id="ticketAgentId"
  :page-context="{
    module_name: 'ticket',
    record_id: ticket.id
  }"
/>

<!-- In Incident Module -->
<AiChatbot
  :agent-id="incidentAgentId"
  :page-context="{
    module_name: 'incident',
    record_id: incident.id
  }"
/>
```

---

## Related Files

### AI Management Module
- `src/modules/ai-management/ai-management-api.js` - All API functions
- `src/modules/ai-management/ai-management-routes.js` - Route definitions
- `src/modules/ai-management/config.js` - Module configuration
- `src/data/ai-management.js` - Data transformers

### AI Chatbot
- `src/components/ai-chatbot/api.js` - Chatbot API client
- `src/data/ai-chat.js` - Chat data transformers
- `src/locale/en/ai-chatbot.json` - i18n translations
- `src/composables/useAiPanelMode.js` - Global panel state

### State Management
- `src/state/license.js` - License checks for AI features
- `src/state/preference.js` - User preferences

---

## External Dependencies

- **Agno Framework** - AI agent orchestration backend
- **FastAPI** - Python backend for AI services
- **Vector Database** - Stores document embeddings
- **LLM Gateway** - Routes to various AI models
- **SSE (Server-Sent Events)** - Real-time streaming
- **WebSocket** - Bidirectional communication
- **Marked.js** - Markdown parsing
- **Highlight.js** - Code syntax highlighting

---

## Contributing

When adding new features:

### Governance
1. Update governance config transformers in `src/data/ai-management.js`
2. Add new API functions to `ai-management-api.js`
3. Create new tab components in `governance/components/`

### Knowledge Collection
1. Add new source types to `transformAiKnowledgeSource()`
2. Create source-specific components in `knowledge/components/`
3. Update chunking logic if needed

### AI Chatbot
1. Keep streaming and session history code paths in sync
2. Add new message types to both `MessageList.vue` and `types/index.js`
3. Update SSE event handlers in `composables/actions/eventHandlers.js`
4. Document architectural changes in this file

---

## Key Takeaways

✅ **Centralized Governance** - Control AI usage, PII protection, content restrictions  
✅ **Flexible Knowledge Management** - Hierarchical organization with multiple source types  
✅ **RAG-Powered Chatbot** - Context-aware responses with source attribution  
✅ **Real-time Streaming** - SSE for smooth user experience  
✅ **Comprehensive Access Control** - Public, company, group, and user-level permissions  
✅ **Scalable Architecture** - Modular design for easy extension
