# EtherNode.UI

A professional visual workflow editor for AI-powered content generation. Build complex AI workflows through an intuitive node-based interface.

## Overview

EtherNode.UI enables users to create, edit, and execute AI workflows without writing code. The application provides a visual canvas where users can connect different AI services and data processing nodes to automate content generation tasks.

## Features

### Visual Workflow Editor
- Drag-and-drop node-based interface powered by ReactFlow
- Real-time connection validation and type checking
- Multi-selection with box selection and keyboard shortcuts
- Copy, paste, and cut operations for nodes
- Canvas panning with middle mouse button
- Zoom controls with mouse wheel and UI buttons

### AI Integration
- OpenAI GPT models for text generation
- DALL-E for image generation
- Google Gemini for multimodal tasks
- GRS AI for specialized image processing

### Node Types
| Node | Description |
|------|-------------|
| Text Input | Static text input for prompts or data |
| Image Input | Upload and reference images |
| AI Chat | Text generation via LLM APIs |
| AI Image | DALL-E image generation |
| Gemini Image | Google Gemini image generation |
| GRS AI Image | GRS AI image processing |
| String Join | Concatenate multiple text inputs |
| Prompt Template | Template-based prompt construction |
| Output | Display and export results |

### Project Management
- Organize workflows into projects
- Persistent storage of workflow definitions
- File upload and management
- Real-time execution monitoring

## Architecture

```
EtherNode.UI
├── Frontend (React + TypeScript)
│   ├── ReactFlow for visual editing
│   ├── Zustand for state management
│   ├── Tailwind CSS for styling
│   └── Radix UI for components
│
└── Backend (Python + FastAPI)
    ├── REST API for CRUD operations
    ├── WebSocket for real-time updates
    ├── Multi-provider AI client
    └── Local file storage
```

## Installation

### Prerequisites
- Node.js 18+ and npm
- Python 3.10+
- API keys for AI providers (optional)

### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables (optional)
export OPENAI_API_KEY="your-key"
export GEMINI_API_KEY="your-key"
export GRS_AI_API_KEY="your-key"

# Start server
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## API Documentation

### REST Endpoints

#### Projects
- `GET /api/projects` - List all projects
- `POST /api/projects` - Create project
- `GET /api/projects/{id}` - Get project details
- `DELETE /api/projects/{id}` - Delete project

#### Workflows
- `GET /api/projects/{id}/workflows` - List workflows
- `POST /api/projects/{id}/workflows` - Create workflow
- `GET /api/projects/{id}/workflows/{wid}` - Get workflow
- `PUT /api/projects/{id}/workflows/{wid}` - Update workflow
- `DELETE /api/projects/{id}/workflows/{wid}` - Delete workflow

#### Execution
- `POST /api/workflow/execute` - Execute workflow
- `WebSocket /ws/workflow/{project_id}` - Real-time execution updates

## Development

### Frontend Development

```bash
cd frontend

# Type checking
npm run typecheck

# Linting
npm run lint

# Build
npm run build
```

### Backend Development

```bash
cd backend

# Run with auto-reload
python -m uvicorn app.main:app --reload

# Run tests
pytest
```

## Project Structure

```
.
├── backend/
│   ├── app/
│   │   ├── api/          # API route handlers
│   │   ├── core/         # Core utilities
│   │   ├── models/       # Pydantic models
│   │   └── main.py       # Application entry
│   ├── projects/         # Project data storage
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── components/   # React components
│   │   ├── lib/          # Utilities
│   │   ├── stores/       # Zustand stores
│   │   └── types/        # TypeScript definitions
│   └── package.json
│
├── LICENSE
├── README.md
└── CONTRIBUTING.md
```

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| Ctrl + C | Copy selected nodes |
| Ctrl + V | Paste nodes |
| Ctrl + X | Cut selected nodes |
| Delete | Remove selected nodes |
| Escape | Clear selection |
| Middle Drag | Pan canvas |
| Left Drag (empty) | Box selection |
| Right Drag | Cut connections |

## Configuration

### Environment Variables

Create a `.env` file in the backend directory:

```env
# AI Provider API Keys
OPENAI_API_KEY=sk-...
GEMINI_API_KEY=...
GRS_AI_API_KEY=...

# Server Configuration
HOST=0.0.0.0
PORT=8000
```

## Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.

## License

This project is licensed under the GNU Affero General Public License v3.0 (AGPL-3.0). See [LICENSE](LICENSE) for details.

## Support

For issues and feature requests, please use the GitHub issue tracker.
