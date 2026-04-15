# EtherNode.UI Backend

FastAPI backend for EtherNode.UI workflow editor.

## Features

- RESTful API for workflow management
- WebSocket for real-time execution updates
- Multi-provider AI integration
- Project file management

## API Endpoints

### Projects
- `GET /api/projects` - List all projects
- `POST /api/projects` - Create new project
- `GET /api/projects/{id}` - Get project details
- `DELETE /api/projects/{id}` - Delete project

### Workflows
- `GET /api/projects/{id}/workflows` - List workflows
- `POST /api/projects/{id}/workflows` - Create workflow
- `GET /api/projects/{id}/workflows/{wid}` - Get workflow
- `PUT /api/projects/{id}/workflows/{wid}` - Update workflow
- `DELETE /api/projects/{id}/workflows/{wid}` - Delete workflow

### Execution
- `POST /api/workflow/execute` - Execute workflow
- `WebSocket /ws/workflow/{project_id}` - Real-time updates

## Environment Variables

```env
OPENAI_API_KEY=your_key_here
GEMINI_API_KEY=your_key_here
GRS_AI_API_KEY=your_key_here
```

## Development

```bash
# Install dependencies
pip install -r requirements.txt

# Run development server
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Run with auto-reload
python -m uvicorn app.main:app --reload
```

## Project Structure

```
app/
├── api/           # API routes
├── core/          # Core utilities
├── models/        # Data models
└── main.py        # Application entry
```
