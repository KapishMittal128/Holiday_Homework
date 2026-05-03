# STATE.md — Project Memory

## Project Identity

| Field                 | Value                                     |
| --------------------- | ----------------------------------------- |
| **Project name**      | WinCore                                   |
| **Type**              | web app (landing page)                    |
| **Primary language**  | JavaScript                                |
| **Framework**         | Vite + React                              |
| **Database**          | none                                      |
| **Auth**              | none                                      |
| **Deployment target** | Vercel                                    |

## Active Tech Decisions
- **Styling**: Tailwind CSS v3
- **Animations**: Framer Motion v11
- **Scroll Engine**: Lenis for smooth locomotive-style scrolling
- **Theme**: Huashu Brutalist Light mode (stark white/gray, massive typographic contrast, harsh black borders, #FF3300 accent)

## Current Architecture
- Client-side React application (Vite SPA)
- Component hierarchy: App -> Navbar, Hero, Cinematic, Features, Closing, Footer
- Centralized content in `src/constants/content.js`

## Work In Progress
- Recreating `string-tune.fiddle.digital` layout and animations.

## Known Constraints & Gotchas
- Must ensure Framer Motion `useScroll` works smoothly with Lenis `requestAnimationFrame` loop.
- Horizontal pinning section requires `overflow: hidden` on parent and `x` translation mapped to scroll progress.

## Decisions That Need Revisiting
- Placeholder images currently used for features and cinematic sections. May need actual SVG generation later.
