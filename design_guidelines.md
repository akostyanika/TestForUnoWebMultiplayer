# UNO Multiplayer Game - Design Guidelines

## Design Approach

**Reference-Based**: Drawing inspiration from modern digital board game platforms (Board Game Arena, Tabletopia) and popular card game interfaces. Focus on creating an immersive tabletop experience that translates the physical UNO game into an engaging digital format.

**Core Principle**: Spatial clarity meets playful energy - players should instantly understand the game state while enjoying a vibrant, animated experience.

## Layout System

### Spatial Organization
- **Central Game Table**: Oval/circular play area occupying 60-70% of viewport
- **Player Positions**: Arranged around perimeter (2-6 players supported)
  - Current player at bottom (always visible, larger hand display)
  - Opponents distributed clockwise around table
- **Spacing Units**: Tailwind scale of 1, 2, 4, 6, 8 for consistent rhythm

### Viewport Strategy
- Full-screen game board (min-height: 100vh) - players immersed in game
- Fixed positions for UI elements (no scrolling during gameplay)
- Responsive breakpoints:
  - Mobile (sm): Compact vertical stack
  - Tablet (md): Condensed circular layout
  - Desktop (lg+): Full spatial game table

## Typography

**Font Stack**:
- **Primary**: "Fredoka" or "Quicksand" (Google Fonts) - rounded, playful, perfect for casual gaming
- **Secondary**: Inter for UI controls and chat

**Hierarchy**:
- Game Title/Logo: 3xl-4xl, bold
- Player Names: lg, medium
- Card Numbers: 2xl-3xl, bold (high contrast for quick recognition)
- Action Text: base, medium
- Chat/System Messages: sm

## Component Library

### Game Table Components

**Card Display**:
- Dimensions: 80-100px width, 1.4:1 aspect ratio (portrait)
- Border radius: rounded-lg
- Shadow: Deep drop-shadow for 3D effect (shadow-2xl)
- Hover state: Scale to 105%, lift shadow (transform transition-transform)

**Player Hand**:
- Current player: Fanned arc at bottom (overlapping cards with -ml-8)
- Opponents: Stacked representation showing card count (3-5 cards visible max)
- Spacing: Negative margin overlap for realistic hand appearance

**Discard Pile & Draw Deck**:
- Centered on table
- Slight rotation (rotate-2, -rotate-1) for organic feel
- Draw deck shows card back, discard shows top card

**Direction Indicator**:
- Circular arrow around table perimeter
- Animated rotation on direction change

### UI Controls

**Room/Lobby Screen**:
- Grid layout (grid-cols-1 md:grid-cols-2) for room list
- Card-style room containers with player count, status
- Create/Join buttons: Large, prominent (px-8 py-4)

**Action Bar** (during game):
- Fixed bottom position for mobile, side panel for desktop
- "Draw Card" button (large, always accessible)
- "UNO!" button (appears when 1 card left, pulsing animation)
- "Challenge" button (when applicable)

**Color Picker Modal** (for Wild cards):
- 4-quadrant grid showing game suit options
- Large touch targets (min 80px squares)
- Centered overlay with backdrop blur

**Chat Panel**:
- Collapsible sidebar (w-64 lg:w-80)
- Message bubbles with player avatars
- Quick emoji reactions

### Status Indicators

**Turn Timer**:
- Circular progress ring around active player
- Countdown number in center

**Player Status Badges**:
- Small circular indicators (h-8 w-8) showing:
  - Active turn (pulsing ring)
  - Card count
  - Connection status

**Game Events Notifications**:
- Toast-style messages (top-right, slide-in)
- Action text ("+2 drawn", "Reverse!", "Skip!")

## Animations

**Card Actions** (critical for UNO experience):
- **Play Card**: Smooth arc from hand to discard (300ms ease-out)
- **Draw Card**: Slide from deck to hand (400ms)
- **Shuffle**: Quick rotation flurry on game start
- **Special Cards**: 
  - Skip: Swipe-through motion
  - Reverse: 180° table rotation indicator
  - +2/+4: Cascade animation to target player

**Transitions**:
- All card movements: transform + translate3d for GPU acceleration
- Stagger delays for multi-card actions (50ms per card)
- Spring physics for hand rearrangement

**Micro-interactions**:
- Card hover: Lift + subtle glow
- Button press: Scale down to 95%
- Turn change: Gentle spotlight shift to active player

## Icons

**Library**: Heroicons (via CDN) for UI controls
- Play/Pause, Settings, Chat bubble, User icons
- Exit/Close modals
- Plus/Minus for card counts

**Game-Specific Icons**:
- Directional arrows for rotation
- Bell/Alert for notifications

## Accessibility

- Card numbers: Large, high-contrast text
- Keyboard navigation: Tab through playable cards, Enter to select
- Screen reader: Announce turn changes, card plays, game events
- Focus indicators: 2px visible ring on interactive elements
- Color-blind mode toggle: Pattern overlays on card suits

## Images

**Card Faces**: 
- Custom UNO card designs (number cards 0-9, special action cards)
- Minimal, flat illustrations with clear numbers/symbols
- Card backs: Repeating UNO logo pattern

**Player Avatars**:
- Circular placeholders (h-12 w-12 for opponents, h-16 w-16 for current player)
- Default geometric patterns if no custom avatar

**Background**:
- Subtle felt texture or wood grain for table surface (low opacity overlay)
- Minimal distraction - keep focus on cards

No large hero images - this is a full-screen game interface.