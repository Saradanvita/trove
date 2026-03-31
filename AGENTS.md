# AGENTS.md

## Project Overview

This is a multi-service application with three components:
- **frontend/**: React application
- **ai-pipeline/**: Python-based AI/ML pipeline
- **routing-engine/**: Go-based routing service

---

## Build, Lint, and Test Commands

### Frontend (React)

```bash
# Install dependencies
npm install

# Development
npm run dev          # Start development server
npm start            # Start production server (if configured)

# Build
npm run build        # Production build

# Testing
npm test             # Run all tests
npm test -- --watch  # Run tests in watch mode
npm test -- <file>   # Run a specific test file
npm test -- -t "<name>"  # Run tests matching name pattern

# Linting
npm run lint         # Run ESLint
npm run lint:fix     # Fix linting errors automatically

# Type checking (if TypeScript)
npx tsc --noEmit     # Type check without emitting files
```

### AI Pipeline (Python)

```bash
# Install dependencies
pip install -r requirements.txt
# or with virtual environment
python -m venv venv && source venv/bin/activate && pip install -r requirements.txt

# Testing
pytest                    # Run all tests
pytest tests/             # Run tests in specific directory
pytest -v                 # Verbose output
pytest -k "<pattern>"     # Run tests matching pattern
pytest <file.py>          # Run specific test file
pytest --cov=<package>    # Run with coverage

# Linting and Formatting
ruff check .              # Lint Python code
ruff check --fix .        # Fix linting errors
black .                   # Format code
isort .                   # Sort imports

# Combined pre-commit (if configured)
pre-commit run --all-files
```

### Routing Engine (Go)

```bash
# Install dependencies
go mod download
go mod tidy

# Build
go build ./...     # Build all packages
go build -o <name> # Build to specific binary

# Testing
go test ./...              # Run all tests
go test -v ./...           # Verbose output
go test -run "<pattern>"   # Run tests matching pattern
go test -cover ./...       # Run with coverage
go test -race ./...        # Run with race detector

# Linting and Formatting
go fmt ./...           # Format code
gofmt -s -w .          # Format and write changes
golangci-lint run     # Run linter (if installed)
```

---

## Code Style Guidelines

### General Principles

- Write self-documenting code with clear variable/function names
- Keep functions small and focused (single responsibility)
- Avoid premature optimization; prioritize readability
- Handle errors explicitly; never silently ignore errors
- Use meaningful commit messages

---

### Frontend (React/JavaScript)

**Imports**
```javascript
// Group imports by type, ordered: external → internal → relative
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components';
import { API } from '../utils';

// Use named exports for utilities, default exports for React components
export function Utility() { ... }
export default function Component() { ... }
```

**Formatting**
- Use 2 spaces for indentation
- Use single quotes for strings
- Use semicolons
- Maximum line length: 100 characters
- Use template literals for string interpolation
- Destructure props and state

**Types**
- Prefer TypeScript for new code
- Use PropTypes for runtime validation in JS files
- Define interfaces for component props

**Naming**
- Components: PascalCase (`UserProfile`)
- Functions/Variables: camelCase (`getUserData`, `isLoading`)
- Constants: SCREAMING_SNAKE_CASE (`API_BASE_URL`)
- Files: kebab-case for utilities (`api-utils.js`), PascalCase for components (`UserCard.jsx`)

**Error Handling**
```javascript
try {
  const data = await fetchData();
  setState(data);
} catch (error) {
  console.error('Failed to fetch data:', error);
  setError(error.message);
}
```

---

### AI Pipeline (Python)

**Imports**
```python
# Standard library
import os
import sys
from typing import Optional, List, Dict, Any

# Third-party
import pandas as pd
import numpy as np
from pydantic import BaseModel, Field

# Local application
from .models import User
from .utils import helper_function
```

**Formatting**
- Follow PEP 8
- Use 4 spaces for indentation
- Maximum line length: 88 characters (Black default)
- Use type hints for function signatures

**Types**
```python
def process_data(
    items: List[Dict[str, Any]],
    threshold: float = 0.5
) -> Optional[pd.DataFrame]:
    ...
```

**Naming**
- Classes: PascalCase (`DataProcessor`)
- Functions/Variables: snake_case (`load_dataset`, `model_accuracy`)
- Constants: SCREAMING_SNAKE_CASE (`MAX_BATCH_SIZE`)
- Private members: prefix with underscore (`_internal_state`)

**Error Handling**
```python
try:
    result = risky_operation()
except SpecificError as e:
    logger.error(f"Operation failed: {e}")
    raise CustomException("User-friendly message") from e
finally:
    cleanup_resources()
```

**ML Code Specifics**
- Log hyperparameters and metrics
- Set random seeds for reproducibility
- Document data preprocessing steps
- Separate training/validation/test data

---

### Routing Engine (Go)

**Imports**
```go
import (
    "context"
    "encoding/json"
    "fmt"
    "time"

    "github.com/package/project/pkg/utils"
    "github.com/package/project/internal/models"
)
```

**Formatting**
- Use `gofmt` or `go fmt` (enforces standard)
- Group imports: standard library → third-party → internal
- Use tabs for indentation

**Types**
```go
// Use struct tags for serialization
type Route struct {
    ID       string    `json:"id"`
    Origin   string    `json:"origin"`
    Dest     string    `json:"destination"`
    Distance float64   `json:"distance"`
}

// Interfaces for testability
type Solver interface {
    Solve(ctx context.Context, problem Problem) (Solution, error)
}
```

**Naming**
- Packages: lowercase, short, no underscores (`route`, `solver`)
- Types: PascalCase (`RoutingEngine`)
- Functions/Variables: camelCase (`CalculatePath`)
- Constants: PascalCase (`MaxRetries`)
- Error variables: prefix with `Err` (`ErrNoPathFound`)

**Error Handling**
```go
// Return errors, don't panic
result, err := operation()
if err != nil {
    return fmt.Errorf("operation failed: %w", err)
}

// Wrap errors with context
return nil, fmt.Errorf("routingEngine.solve: %w", err)

// For critical failures, log and exit gracefully
if err != nil {
    log.Fatalf("Fatal error: %v", err)
}
```

**Concurrency**
- Use `context.Context` for cancellation
- Avoid sharing memory; communicate by passing data
- Use `sync.WaitGroup` for coordinating goroutines
- Check for race conditions with `go test -race`

---

## Project Structure

```
trove/
├── frontend/              # React application
│   ├── src/
│   │   ├── components/   # Reusable UI components
│   │   ├── pages/        # Page components
│   │   ├── hooks/        # Custom React hooks
│   │   ├── utils/        # Utility functions
│   │   └── api.js        # API client
│   └── package.json
├── ai-pipeline/          # Python ML pipeline
│   ├── models/           # Data models
│   ├── extractors/       # Data extractors
│   ├── processors/       # Data processors
│   ├── requirements.txt
│   └── main.py
├── routing-engine/       # Go routing service
│   ├── internal/
│   │   ├── solver/       # Routing algorithms
│   │   ├── cluster/      # Clustering logic
│   │   └── reroute/      # Rerouting logic
│   └── main.go
├── docker-compose.yml
├── AGENTS.md
└── README.md
```

---

## Environment Variables

Never commit secrets. Use `.env` files (already in `.gitignore`):
- `frontend/.env` - Frontend environment variables
- Copy example: `.env.example` → `.env`

Required variables (see each service for specifics):
- API endpoints and base URLs
- Database connection strings
- API keys and secrets
- Feature flags

---

## Development Workflow

1. **Branch naming**: `feature/<description>`, `fix/<issue>`, `refactor/<area>`
2. **Commits**: Clear, descriptive messages following conventional commits
3. **PRs**: Include description, testing steps, and screenshots (if UI changes)
4. **Reviews**: Address all comments before merging
5. **Testing**: All new features should have tests

---

## Docker

```bash
# Build and run all services
docker-compose up --build

# Run specific service
docker-compose up --build <service-name>

# Stop services
docker-compose down

# View logs
docker-compose logs -f <service-name>
```
