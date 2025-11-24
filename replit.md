# UNO Multiplayer Card Game

## Overview

A real-time multiplayer UNO card game built with React, Express, and WebSockets. Players can create or join game rooms, play the classic UNO card game with 2-6 players, and enjoy a modern, animated interface inspired by digital board game platforms like Board Game Arena.

The application features a lobby system for room management, real-time game state synchronization, and a spatial game table layout that adapts across mobile, tablet, and desktop devices.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Technology Stack**: React with TypeScript, using Vite as the build tool and development server.

**UI Framework**: Shadcn UI component library built on Radix UI primitives, with Tailwind CSS for styling. Uses the "new-york" style variant with neutral base colors and CSS variables for theming.

**State Management**: TanStack Query (React Query) for server state management, with local component state for UI interactions. WebSocket connection managed through React hooks with manual state updates.

**Routing**: Wouter for lightweight client-side routing. Single-page application with routes for home/lobby and 404 handling.

**Animation**: Framer Motion for card animations, transitions, and interactive elements throughout the game interface.

**Design System**: Custom design tokens defined in CSS variables for colors, spacing, shadows, and typography. Playful aesthetic using rounded sans-serif fonts (Quicksand/Fredoka) for game elements and Inter for UI controls.

### Backend Architecture

**Server Framework**: Express.js with TypeScript, running on Node.js. Separate entry points for development (with Vite middleware) and production (serving static files).

**Real-time Communication**: WebSocket server using the `ws` library, mounted at `/ws` path on the HTTP server. Bidirectional communication for game state updates, room management, and player actions.

**Game Logic**: Centralized `GameManager` class maintains all active game rooms and states in memory. `UnoGameLogic` utility handles deck creation, shuffling, card dealing, and game rule validation.

**Session Management**: In-memory storage pattern with Map-based data structures. No database persistence - all game state is ephemeral and lost on server restart.

**Development Setup**: Hot module replacement with Vite in development mode. Custom middleware for request logging and error handling.

### Data Storage

**Storage Strategy**: In-memory only using JavaScript Maps and objects. No persistent database or external data store.

**Game State**: All rooms, players, and game states stored in `GameManager` class properties. Player-to-room mappings tracked separately for quick lookups.

**User Management**: Placeholder `MemStorage` class exists for user CRUD operations, but not currently integrated with the game flow. Players identified by UUID generated on room join.

**Data Models**: Zod schemas and TypeScript interfaces defined in `shared/schema.ts` for type safety across client and server. Includes Card, Player, GameRoom, and GameState types.

**Rationale**: In-memory storage chosen for simplicity and low latency in a multiplayer game context. Acceptable for proof-of-concept and small-scale deployments where game persistence isn't required.

### External Dependencies

**UI Components**: Radix UI primitives (@radix-ui/*) for accessible, unstyled component foundations including dialogs, popovers, tooltips, dropdowns, and form controls.

**Styling**: Tailwind CSS with PostCSS for utility-first styling. Class Variance Authority (CVA) for variant-based component styling patterns.

**Forms**: React Hook Form with Zod resolvers for form validation, though not extensively used in current implementation.

**Utilities**: 
- `clsx` and `tailwind-merge` for conditional class name composition
- `date-fns` for date formatting
- `nanoid` for unique ID generation

**Database (Configured but Unused)**: 
- Drizzle ORM configured with PostgreSQL dialect
- Neon Database serverless driver included
- Connection setup exists but no actual database interactions in current codebase
- Schema file exists but contains only type definitions, no database tables

**WebSocket**: Native `ws` library for WebSocket server implementation.

**Development Tools**: 
- Replit-specific plugins for runtime error overlays, cartographer, and dev banner
- ESBuild for production bundling
- TSX for TypeScript execution in development

**Future Consideration**: The Drizzle/PostgreSQL setup suggests planned features for user accounts, game history, or persistent room state, but these are not currently implemented.