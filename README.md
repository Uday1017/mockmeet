# MockMeet

**A peer-to-peer mock interview platform built on a credit economy.**

Engineers teach what they know to earn credits, then spend those credits to be interviewed by peers who are strong in what they want to learn. MockMeet handles matching, real-time chat, scheduling, AI-generated interview questions and structured feedback in one place.

![MockMeet home page](./screenshots/home.png)

---

## Table of Contents

- [Overview](#overview)
- [Screenshots](#screenshots)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
  - [High-Level Diagram](#high-level-diagram)
  - [Client](#client)
  - [Backend](#backend)
  - [Real-Time Layer](#real-time-layer)
  - [Data Model](#data-model)
  - [External Services](#external-services)
- [Core Workflows](#core-workflows)
  - [Authentication](#authentication)
  - [Matching Algorithm](#matching-algorithm)
  - [Session Lifecycle and Credit Economy](#session-lifecycle-and-credit-economy)
  - [Reputation](#reputation)
  - [Background Jobs](#background-jobs)
- [API Reference](#api-reference)
- [Socket Events](#socket-events)
- [Getting Started](#getting-started)
- [Project Structure](#project-structure)
- [Security](#security)
- [Roadmap](#roadmap)
- [Author](#author)
- [License](#license)

---

## Overview

Good interview practice is usually expensive or hard to find. MockMeet turns it into a fair exchange between engineers:

| Step | What happens |
| --- | --- |
| **Teach** | Interview a peer in a skill you are strong at and earn 1 credit. |
| **Practice** | Spend 1 credit to be interviewed by a peer who knows what you want to learn. |
| **Improve** | Receive role-specific AI-generated questions, a rubric scorecard and a reputation score. |

Every new user starts with **3 free credits**.

---

## Screenshots

### Overview Dashboard

Readiness score, live statistics with trend lines, recommended peers and a countdown to the next session.

![Overview dashboard](./screenshots/overview.png)

### Discover Peers

Peers ranked by complementary skills in both directions, with matching skills highlighted.

![Discover peers](./screenshots/discover.png)

### Real-Time Chat

Socket.io messaging with typing indicators, online presence and read receipts.

![Chat](./screenshots/chatpage.png)

---

## Features

### Product

- **Complementary skill matching:** peers are scored on how well each person can teach the other, with bonuses for a shared target role and city.
- **Credit economy:** earn credits by interviewing others and spend them to be interviewed.
- **Session scheduling:** propose a time, role and difficulty; both peers confirm before the session is booked.
- **Video meetings:** a Google Meet link is created through Google Calendar when it is connected, with Jitsi Meet as a fallback.
- **AI interview questions:** Google Gemini generates role- and difficulty-specific questions with interviewer hints, with built-in fallback questions if the API is unavailable.
- **Structured feedback:** a four-part rubric (technical depth, communication, problem solving, preparedness) plus strengths and areas to improve.
- **Reputation score:** calculated from peer ratings, with a penalty for no-shows.
- **Real-time chat:** instant messages, typing indicators, online presence and read receipts.

### Interface

- Full **light and dark themes** built on semantic design tokens, with a circular reveal transition between them.
- **Command palette** (Ctrl/Cmd + K) to jump to any page, action or connected peer.
- Readiness score ring, animated counters, trend sparklines and skeleton loading states.
- Toast notifications for key actions.
- Responsive layout with a sidebar on desktop and a slide-out menu on mobile.
- Accessibility: WCAG AA colour contrast, visible keyboard focus and support for reduced motion.

---

## Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 19, Vite, React Router 7, TanStack Query, Tailwind CSS v4, Axios, Socket.io Client, Lucide icons |
| **Backend** | Node.js, Express, Socket.io, JSON Web Tokens, bcrypt, Helmet, express-rate-limit, node-cron |
| **Database** | MongoDB with Mongoose |
| **External services** | Google Gemini API, Google Calendar API (OAuth 2.0), Jitsi Meet |

---

## System Architecture

MockMeet follows a classic three-tier design: a React single-page application, an Express REST API with a Socket.io server on the same HTTP server, and MongoDB for persistence. Domain logic lives in small, focused services that the controllers call.

### High-Level Diagram

```mermaid
flowchart LR
    subgraph Client["Client: React 19 + Vite SPA"]
        UI["Pages and UI components"]
        RQ["TanStack Query"]
        AX["Axios client<br/>JWT + silent refresh"]
        SC["Socket.io client"]
    end

    subgraph Backend["Backend: Node.js + Express"]
        MW["Security middleware<br/>Helmet, CORS, rate limit, JWT"]
        API["REST routes<br/>/api/auth, users, matches,<br/>messages, sessions, reviews"]
        SS["Socket.io server<br/>chat, typing, presence"]
        ME["Matching Engine"]
        CS["Credit Service"]
        RS["Reputation Service"]
        QS["AI Question Service"]
        MS["Meeting Service"]
        CRON["No-show detector<br/>node-cron, every 5 min"]
    end

    subgraph Data["MongoDB"]
        U[("Users")]
        M[("Matches")]
        S[("Sessions")]
        MSG[("Messages")]
        R[("Reviews")]
    end

    subgraph External["External services"]
        GEM["Google Gemini API"]
        GCAL["Google Calendar API"]
        JIT["Jitsi Meet"]
    end

    UI --> RQ --> AX -->|HTTPS + JWT| MW --> API
    SC <-->|WebSocket| SS
    API --> ME & CS & RS & QS & MS
    ME --> U & M
    CS --> U & S
    RS --> U & R
    SS --> MSG
    CRON --> S & U
    QS --> GEM
    MS --> GCAL
    MS -.->|fallback| JIT
```

### Client

The frontend is a single-page application built with React 19 and Vite.

- **Routing:** React Router handles public routes (home, login, register) and protected routes wrapped in an authenticated app shell with a sidebar and top bar.
- **Server state:** TanStack Query fetches, caches and refreshes data. Mutations invalidate related queries so the UI stays consistent.
- **API client:** an Axios instance attaches the access token to every request. On a `401` response it silently requests a new access token using the httpOnly refresh-token cookie and retries the original request.
- **Real-time:** a Socket.io client authenticates with the access token and receives messages, typing events and presence updates.
- **Design system:** colours are defined once as semantic CSS variables (canvas, surface, ink, accent and so on) with light and dark values, so every component supports both themes automatically.
- **Shared UI components:** avatars, animated numbers, sparklines, a progress ring, skeletons, empty states, toasts, segmented tabs, a command palette and a next-session reminder bar.

### Backend

The backend is an Express application. Controllers handle HTTP concerns and delegate business rules to services.

| Component | Responsibility |
| --- | --- |
| **Security middleware** | Helmet headers, CORS restricted to the client URL, rate limiting on auth routes, and JWT verification on protected routes. |
| **REST routes** | Auth, users, matches, messages, sessions and reviews (see [API Reference](#api-reference)). |
| **Matching Engine** | Scores and ranks potential peers. Results are cached in memory for 60 seconds per user. |
| **Credit Service** | Transfers credits when both peers confirm a session, using atomic, idempotent database updates. |
| **Reputation Service** | Recalculates a user's reputation from peer reviews and no-show history. |
| **AI Question Service** | Calls Google Gemini for interview questions and falls back to a built-in question set on failure. |
| **Meeting Service** | Creates a Google Calendar event with a Meet link when the interviewer has connected their calendar, otherwise generates a Jitsi Meet link. |
| **No-show detector** | A node-cron job that flags overdue sessions every 5 minutes. |

### Real-Time Layer

The Socket.io server shares the Express HTTP server. Each connection is authenticated with the user's access token during the handshake. Users join a room per match for chat and a personal room for notifications, which supports:

- instant message delivery and persistence to MongoDB
- typing indicators
- online and offline presence
- new-message notifications and read receipts

### Data Model

| Collection | Purpose | Key fields |
| --- | --- | --- |
| **Users** | Accounts and profiles | name, email, password hash, bio, college, city, target roles, skills offered, skills wanted, credits, reputation score, sessions given and taken, no-show count, calendar connection |
| **Matches** | Connections between two users | user A, user B, match score, status (pending, accepted, rejected), initiated by |
| **Sessions** | Scheduled mock interviews | interviewer, interviewee, match, scheduled time, duration, target role, difficulty, status, meeting link, confirmations, credits transferred |
| **Messages** | Chat history | match, sender, content, read status |
| **Reviews** | Post-session feedback | session, reviewer, reviewee, rubric ratings (1 to 5), strengths, improvements, would interview again |

### External Services

| Service | Use | Failure handling |
| --- | --- | --- |
| **Google Gemini API** | Generates five tailored interview questions with hints | Falls back to a built-in question set |
| **Google Calendar API** | Creates calendar events with Google Meet links (OAuth 2.0) | Falls back to Jitsi Meet |
| **Jitsi Meet** | Fallback video meeting link | Always available, no account needed |

---

## Core Workflows

### Authentication

1. On register or login, the server issues a short-lived **access token (15 minutes)** in the response body and a **refresh token (7 days)** in an httpOnly cookie.
2. The client sends the access token in the `Authorization` header.
3. When the access token expires, the Axios interceptor calls `/api/auth/refresh`, stores the new token and retries the request transparently.
4. Passwords are hashed with bcrypt and never returned by the API.

### Matching Algorithm

For a user A and a candidate peer B, the Matching Engine computes:

- **A teaches B:** the percentage of B's wanted skills that A offers.
- **B teaches A:** the percentage of A's wanted skills that B offers.
- **Mutual score:** the **geometric mean** of the two when both are above zero, otherwise their average. The geometric mean rewards balanced, two-way matches and pushes one-sided matches down.

The final score (capped at 100) is:

```
score = 5 (base) + mutual score + 15 (shared target role) + 5 (same city) + reputation factor (up to 10)
```

Peers are sorted by score. Every peer is still shown, so users can practise with anyone regardless of match score.

### Session Lifecycle and Credit Economy

```mermaid
sequenceDiagram
    participant I as Interviewer
    participant API as Express API
    participant CS as Credit Service
    participant MS as Meeting Service
    participant AI as Gemini
    participant C as Candidate

    I->>API: Propose session (time, role, difficulty)
    API->>API: Verify accepted match and candidate credits
    I->>API: Confirm
    C->>API: Confirm
    API->>CS: Both confirmed: transfer credits
    CS-->>API: Candidate -1 credit, interviewer +1 credit (atomic, idempotent)
    API->>MS: Create meeting
    MS-->>API: Google Meet link or Jitsi fallback
    I->>API: Open interview questions
    API->>AI: Generate role-specific questions
    AI-->>API: Questions with hints (fallback set on failure)
    I->>API: Submit review
    C->>API: Submit review
    API->>API: Recalculate reputation
```

1. **Propose:** the proposer becomes the interviewer. The API checks that the match is accepted and that the candidate has at least one credit.
2. **Confirm:** each peer confirms. When both have confirmed, the Credit Service atomically claims the session, deducts one credit from the candidate and adds one to the interviewer. A claim flag makes the transfer idempotent, so it can never run twice, and failures are rolled back.
3. **Meet:** the Meeting Service creates a Google Calendar event with a Meet link, or a Jitsi link.
4. **Interview:** the interviewer opens AI-generated questions tailored to the role and difficulty.
5. **Review:** both peers rate each other, and reputations are recalculated.

### Reputation

Reputation is the average of all rubric ratings a user has received, minus 0.5 for each recorded no-show, kept between 1.0 and 5.0.

### Background Jobs

The **no-show detector** runs every 5 minutes. Sessions still scheduled 15 minutes after their start time are marked as no-shows, the no-show count is updated and reputations are recalculated.

---

## API Reference

All routes are prefixed with `/api`. Routes marked **Protected** require a valid access token.

### Auth

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/auth/register` | Create an account |
| POST | `/auth/login` | Log in and receive tokens |
| POST | `/auth/refresh` | Get a new access token using the refresh cookie |
| POST | `/auth/logout` | Clear the refresh token |

### Users (Protected)

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/users/me` | Current user profile |
| PUT | `/users/me` | Update profile, skills and target roles |
| GET | `/users/me/stats` | Credits, reputation and session counts |
| GET | `/users/me/calendar/connect` | Start the Google Calendar OAuth flow |
| GET | `/users/me/calendar/callback` | OAuth callback (public) |
| GET | `/users/:id` | Public profile of another user |

### Matches (Protected)

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/matches` | Ranked potential peers |
| POST | `/matches` | Send a match request |
| GET | `/matches/accepted` | Accepted connections |
| GET | `/matches/all` | All matches, including pending |
| PATCH | `/matches/:id/accept` | Accept a request |
| PATCH | `/matches/:id/reject` | Decline a request |

### Messages (Protected)

| Method | Endpoint | Description |
| --- | --- | --- |
| GET | `/messages/conversations` | Conversation list with last message and unread count |
| GET | `/messages/:matchId` | Message history for a match |
| PATCH | `/messages/:matchId/read` | Mark messages as read |

### Sessions (Protected)

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/sessions` | Propose a session |
| PATCH | `/sessions/:id/confirm` | Confirm a session |
| PATCH | `/sessions/:id/cancel` | Cancel a session |
| GET | `/sessions/upcoming` | Upcoming sessions |
| GET | `/sessions/past` | Completed, cancelled and missed sessions |
| GET | `/sessions/:id/questions` | AI-generated questions for a session |

### Reviews (Protected)

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/reviews` | Submit feedback for a session |
| GET | `/reviews/mine` | Reviews you have received |
| GET | `/reviews/user/:id` | Public reviews for a user |

---

## Socket Events

| Direction | Event | Purpose |
| --- | --- | --- |
| Client to server | `join:match` / `leave:match` | Enter or leave a chat room |
| Client to server | `send:message` | Send a chat message |
| Client to server | `typing:start` / `typing:stop` | Typing status |
| Server to client | `receive:message` | New message in the room |
| Server to client | `typing:indicator` | Peer typing status |
| Server to client | `new:message:notification` | Message notification for the recipient |
| Server to client | `online:users:list` | Users online on connect |
| Server to client | `user:online` / `user:offline` | Presence changes |

---

## Getting Started

### Prerequisites

- Node.js 18 or later
- MongoDB (local install or MongoDB Atlas)
- Optional: a Google Gemini API key and a Google Cloud OAuth client for Calendar

### 1. Clone the repository

```bash
git clone https://github.com/Uday1017/mockmeet.git
cd mockmeet
```

### 2. Configure the server

Create `server/.env`:

```env
PORT=5001
NODE_ENV=development
CLIENT_URL=http://localhost:5173

MONGO_URI=mongodb://localhost:27017/mockmeet

JWT_ACCESS_SECRET=replace_with_a_long_random_string
JWT_REFRESH_SECRET=replace_with_a_different_long_random_string

# Optional: AI interview questions (fallback questions are used without it)
GEMINI_API_KEY=your_gemini_api_key

# Optional: Google Calendar and Meet links (Jitsi is used without it)
GOOGLE_CLIENT_ID=your_google_oauth_client_id
GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5001/api/users/me/calendar/callback
```

### 3. Configure the client

Create `client/.env`:

```env
VITE_API_URL=http://localhost:5001/api
VITE_SOCKET_URL=http://localhost:5001
```

### 4. Install and run

```bash
# Terminal 1: API and Socket.io server
cd server
npm install
npm run dev

# Terminal 2: React client
cd client
npm install
npm run dev
```

Open http://localhost:5173 and create two accounts (for example, one in a private window) to try matching, chat and sessions.

### Useful scripts

| Location | Command | Description |
| --- | --- | --- |
| `server/` | `npm run dev` | Start the API with nodemon |
| `server/` | `npm start` | Start the API in production mode |
| `server/` | `node resetMatches.js` | Delete all matches (development only) |
| `client/` | `npm run dev` | Start the Vite dev server |
| `client/` | `npm run build` | Build for production |
| `client/` | `npm run lint` | Run ESLint |

---

## Project Structure

```
mockmeet/
├── client/                       React frontend
│   ├── index.html
│   ├── public/
│   └── src/
│       ├── App.jsx               Routes, app shell, page transitions
│       ├── index.css             Design tokens, themes and motion
│       ├── components/
│       │   ├── common/           Sidebar and top bar navigation
│       │   └── ui/               Avatar, charts, skeletons, toasts, tabs, command palette
│       ├── context/              Auth, socket and theme providers
│       ├── hooks/                Socket, auth, match and global UI effect hooks
│       ├── pages/                Home, Auth, Dashboard, Matches, Chat, Sessions,
│       │                         Questions, Feedback, MyFeedback, Profile
│       ├── services/             Axios client and API helpers
│       └── utils/                Date and credit helpers
│
├── server/                       Node.js backend
│   ├── server.js                 HTTP server, Socket.io and cron bootstrap
│   ├── app.js                    Express app, middleware and routes
│   ├── config/                   Database connection
│   ├── controllers/              Request handlers per resource
│   ├── middleware/               JWT authentication
│   ├── models/                   Mongoose schemas
│   ├── routes/                   REST route definitions
│   ├── services/                 Matching, credits, reputation, Gemini, calendar, meetings
│   ├── socket/                   Socket.io handlers
│   └── jobs/                     No-show detection job
│
├── screenshots/
└── README.md
```

---

## Security

- Short-lived access tokens with refresh tokens in httpOnly cookies
- Passwords hashed with bcrypt and excluded from all queries by default
- Helmet security headers and CORS restricted to the client origin
- Rate limiting on authentication routes
- Authorization checks on every match, message, session and review action
- Authenticated Socket.io connections
- Secrets loaded from environment variables

---

## Roadmap

- **Escrow-based credits:** hold the candidate's credit when a session is booked and release it to the interviewer only after the interview is confirmed as completed.
- **Credit ledger:** record every credit movement for auditing and transaction history.
- **Attendance check-ins:** verify that both peers joined, so no-shows are assigned to the right person.
- **Cancellation policy:** free cancellation in advance, partial forfeits for late cancellations.
- **Blind reviews:** reveal feedback only after both peers have submitted.
- **Email reminders:** notifications before upcoming sessions.
- **Job queue:** move scheduled jobs to a queue with locking to support multiple server instances.

---

## Author

**Uday Gundu**

- GitHub: [@Uday1017](https://github.com/Uday1017)
- LinkedIn: [Uday Gundu](https://www.linkedin.com/in/uday-gundu-4b8658268/)
- Email: udaygundu17@gmail.com

---

## License

This project is licensed under the MIT License.