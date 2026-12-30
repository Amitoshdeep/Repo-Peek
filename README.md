# RepoPeek

RepoPeek is a small learning project for exploring Next.js with Go Route Handlers.

Enter a GitHub repository URL to view a quick snapshot of its name, description, stars, forks, language, and open issues.

## Tech Stack

- Next.js 16
- React 19
- TypeScript
- Tailwind CSS
- Go
- GitHub REST API

## Getting Started

### Prerequisites

- Node.js
- pnpm
- Go 1.24 or newer

### Run Locally

```bash
pnpm install
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

The frontend is in `src/app/page.tsx`. The Go API handler is in `src/app/api/repo/route.go`.

## How It Works

1. The React page accepts a GitHub repository URL.
2. It requests `/api/repo?url=...`.
3. The Go route handler validates the URL and calls the GitHub REST API.
4. Next.js returns the repository details to the page.

Example repository:

```text
https://github.com/vercel/next.js
```

## Available Scripts

```bash
pnpm dev    # Start the development server
pnpm build  # Create a production build
pnpm start  # Run the production server
pnpm lint   # Run ESLint
```
