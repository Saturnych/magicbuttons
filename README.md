# magicbuttons

## MagicButtons App - Show a button to only 10% of users

### Key Features

- ✅ **Fingerprint** – Using fingerprint to track user's ID and calculate percentage
- ✅ **Modern Stack** – Powered by SvelteKit and Tailwind CSS, deployed on Vercel, Supabase as DB
- ✅ **End-to-End Testing** – Comprehensive browser testing using Playwright
- ✅ **CI/CD Pipeline** – Shared GitHub workflows for testing and email notification if tests succeed

### Technical Implementation

- **Frontend**: SvelteKit, Typescript, Tailwind CSS
- **Backend**: API based on SvelteKit and Typescript, Supabase as DB, SSE for events
- **Hosting**: Automatically deployed on Vercel
- **Testing**:
  - Playwright for end-to-end testing
  - GitHub Actions for automated test execution

### SSE on Vercel

Realtime push uses a custom SSE endpoint (`POST /events`) with Fluid Compute `maxDuration: 300`.

**Known limits (accepted for this demo):**

- Connections live in an **in-memory `Map` per isolate** — not shared across Vercel instances. A token emit only reaches clients on the same instance.
- Rate limits are also **per-instance**.
- Streams end at the function duration cap (~5 minutes); the client should reconnect.

**Not using Supabase Realtime** for button events today. If multi-instance fan-out becomes required, replace the in-memory `clients` map with Realtime (or another shared pub/sub) and keep `/events` as a thin subscriber, or drop SSE entirely in favor of Realtime on the client.

### Identity / security (demo tradeoffs)

- Visitor identity is a **browser fingerprint**, not a login session. Anyone who learns the value can impersonate that visitor for button eligibility.
- The server `uid` cookie is **`httpOnly` + `Secure` + `SameSite=Lax`**. SSE authenticates from that cookie first; `Authorization: Bearer` is a same-origin fallback.
- The client still keeps a fingerprint copy in **localStorage** (UX + Bearer fallback). XSS can read that copy — treat this app as a demo, not a secrets store.

### Development & CI/CD

- **Vercel Hosting**: Automatic deployments from GitHub repository
- **GitHub Workflows**:
  - Automated testing via GitHub Actions
  - Email notification after tests successfully passed
- **Playwright Test Suite**:
  - Button state validation
  - Cross-browser compatibility

[**Live Demo**](https://magicbuttons.vercel.app) | [**GitHub Repository**](https://github.com/Saturnych/magicbuttons) | [**Shared Workflows Repository**](https://github.com/Saturnych/actions-workflows)
