# EtherNode.UI Frontend

React + TypeScript frontend for EtherNode.UI workflow editor.

## Features

- Visual node-based workflow editor
- Real-time execution preview
- Multi-select and clipboard operations
- Responsive design with Tailwind CSS

## Tech Stack

- React 18
- TypeScript
- Vite
- Tailwind CSS
- ReactFlow
- Zustand
- Radix UI

## Development

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build

# Type checking
npm run typecheck

# Linting
npm run lint
```

## Project Structure

```
src/
├── components/    # React components
│   ├── layout/    # Layout components
│   ├── nodes/     # Node components
│   └── ui/        # UI primitives
├── lib/           # Utilities
├── stores/        # Zustand stores
├── types/         # TypeScript types
└── App.tsx        # Main application
```

## Node Types

- `text` - Text input node
- `image` - Image input node
- `ai_chat` - AI chat completion
- `ai_image` - DALL-E image generation
- `gemini_image` - Gemini image generation
- `grsai_image` - GRS AI image generation
- `string_join` - String concatenation
- `prompt_template` - Prompt templating
- `output` - Output display
