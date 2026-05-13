# AI Customer Support Platform

A full-stack real-time customer support system with AI-powered features built with React, Node.js, MongoDB, and Socket.IO. Uses **Groq** (free) for all AI functionality.

## Features

- **Real-time live chat** — Socket.IO with typing indicators, message delivery, and seen status
- **Ticket system** — statuses (open / pending / closed / escalated), priorities, assignment
- **AI reply suggestions** — Llama 3.3 suggests what the agent should say next
- **AI conversation summarization** — auto-generates a 2-3 sentence summary saved to the ticket
- **Sentiment analysis** — detects customer mood (positive / neutral / negative / angry)
- **Role-based access** — Customer, Support Agent, Admin with separate dashboards
- **Admin analytics** — charts for ticket volume, sentiment distribution, priority breakdown, agent performance

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + Tailwind CSS |
| State | Zustand + React Query |
| Real-time | Socket.IO |
| Backend | Node.js + Express |
| Database | MongoDB (local or Atlas) |
| Auth | JWT |
| AI | Groq API (free) — Llama 3.3 + Whisper |

## Project Structure

```
├── backend/
│   ├── src/
│   │   ├── config/        # MongoDB connection
│   │   ├── middleware/    # JWT auth middleware
│   │   ├── models/        # User, Ticket, Message
│   │   ├── routes/        # auth, tickets, messages, ai, admin
│   │   ├── services/      # Groq client
│   │   ├── socket/        # Socket.IO server + events
│   │   └── index.js       # App entry point
│   ├── uploads/voice/     # Uploaded audio files (git-ignored)
│   ├── .env.example       # Environment template
│   └── package.json
│
└── frontend/
    ├── src/
    │   ├── components/    # ChatWindow (shared)
    │   ├── layouts/       # CustomerLayout, AgentLayout, AdminLayout
    │   ├── pages/         # customer/, agent/, admin/, Login, Register
    │   ├── services/      # axios instance, socket singleton
    │   ├── store/         # Zustand auth store
    │   └── App.jsx        # Router + role-based redirects
    └── package.json
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB running locally **or** a [MongoDB Atlas](https://www.mongodb.com/atlas) connection string
- A free [Groq API key](https://console.groq.com) (no credit card required)

### 1. Clone the repo

```bash
git clone <your-repo-url>
cd First
```

### 2. Set up the backend

```bash
cd backend
cp .env.example .env
```

Edit `.env` and fill in your values:

```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/ai-support
JWT_SECRET=any_long_random_string
GROQ_API_KEY=gsk_...          # from console.groq.com
CLIENT_URL=http://localhost:5173
```

```bash
npm install
npm run dev
```

### 3. Set up the frontend

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## User Roles

| Role | What they can do |
|---|---|
| **Customer** | Open tickets, chat with support |
| **Agent** | View all tickets, chat, use AI tools (suggest / summarize / sentiment) |
| **Admin** | Everything above + analytics dashboard + user role management |

Register normally as Customer or Agent. To create an Admin, register first then change the role in MongoDB or via the Admin → Users page (requires an existing admin account).

## API Endpoints

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me

POST   /api/tickets              # create ticket
GET    /api/tickets/my           # customer: own tickets
GET    /api/tickets              # agent/admin: all tickets
GET    /api/tickets/:id
PATCH  /api/tickets/:id
POST   /api/tickets/:id/assign

GET    /api/messages/:ticketId

POST   /api/ai/suggest/:ticketId
POST   /api/ai/summarize/:ticketId
POST   /api/ai/sentiment/:ticketId

GET    /api/admin/stats
GET    /api/admin/agents
GET    /api/admin/users
PATCH  /api/admin/users/:id/role
```

## Socket.IO Events

| Event (client → server) | Description |
|---|---|
| `join_ticket` | Subscribe to a ticket room |
| `leave_ticket` | Unsubscribe from a ticket room |
| `send_message` | Send a chat message |
| `typing` | Broadcast typing status |
| `mark_seen` | Mark a message as read |

| Event (server → client) | Description |
|---|---|
| `new_message` | A new message was sent |
| `user_typing` | Someone is typing |
| `message_seen` | A message was read |
| `message_error` | Sending failed |

## Environment Variables

| Variable | Description |
|---|---|
| `PORT` | Backend server port (default: 5000) |
| `MONGODB_URI` | MongoDB connection string |
| `JWT_SECRET` | Secret used to sign tokens |
| `GROQ_API_KEY` | Free Groq API key from console.groq.com |
| `CLIENT_URL` | Frontend URL for CORS (default: http://localhost:5173) |
