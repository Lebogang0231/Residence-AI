
# AI Uni Students — MVP Build Plan

A student residence platform with glassmorphism UI, Lovable Cloud backend, and Lovable AI for smart features.

## Design System

- **Palette (dark-first, light mode toggle)**: bg `#0F172A`, primary `#6366F1`, secondary `#06B6D4`, success `#22C55E`, danger `#EF4444`, warning `#F59E0B`.
- **Glass tokens** in `src/styles.css`: `--glass-bg: rgba(255,255,255,0.08)`, `--glass-border: rgba(255,255,255,0.15)`, `--glass-blur: 20px`, `--gradient-hero: linear-gradient(135deg, #6366F1, #06B6D4)`, elevation shadows.
- **Typography**: Inter via `@fontsource/inter`.
- **Radius**: 20px (`--radius: 1.25rem`).
- **Animated blob background** component for auth screens.
- All colors as semantic tokens — no hardcoded hex in components.

## Backend (Lovable Cloud)

Enable Cloud, then create schema via migration:

- `profiles` (id → auth.users, name, surname, student_number unique, email, residence, room_number, phone, student_card_url, avatar_url)
- `messages` (internal email centre: id, sender_id, recipient_id, subject, body, is_read, is_draft, folder, created_at) + `message_attachments`
- `complaints` (id, user_id, category, priority, description, room_number, status, ai_generated_text, created_at) + `complaint_photos` + `complaint_events` (timeline)
- `residence_updates` (id, category, title, body, author_id, created_at) — read-only for students in v1
- `emergency_alerts` (id, user_id, type, room_number, message, created_at)
- `chat_conversations` + `chat_messages` (AI assistant history, threaded per user)
- Storage buckets: `avatars` (public), `student-cards` (private), `complaint-photos` (private), `message-attachments` (private)
- RLS: users only see/modify their own data; `residence_updates` readable by all authenticated; `profiles` readable by authenticated (directory).
- All tables get GRANTs to `authenticated`.
- Trigger to auto-create `profiles` row on signup.

## Auth

- Email + password only (student number captured on registration and stored in profile).
- Routes: `/auth` (sign in / register tabs), `/reset-password`.
- Register form uploads student card + avatar to storage.
- Protected app lives under `_authenticated/` layout.

## Routes

- `/auth`, `/reset-password` (public)
- `/_authenticated/` layout with sidebar shell (Sidebar + header with search, theme toggle, avatar)
  - `/` dashboard (stat cards + recent emails + updates + emergency shortcuts + AI chat widget)
  - `/messages` (inbox/sent/drafts/trash + compose)
  - `/messages/$id` detail with AI summarize/rewrite/translate actions
  - `/complaints` list + `/complaints/new` (AI-assisted form) + `/complaints/$id` detail with timeline
  - `/updates` residence updates feed
  - `/emergency` big red buttons + confirmation modal → inserts alert with room/name/time
  - `/members` directory (search, filters by role)
  - `/assistant` chat with threads (localStorage… no, database-backed since we have Cloud)
  - `/settings` (theme, notifications toggle, password change)

## AI Features (Lovable AI, `google/gemini-3-flash-preview`)

Server functions in `src/lib/ai.functions.ts`:
- `generateComplaint({ raw, category? })` → structured output: `{ improved_text, suggested_category, priority }`
- `summarizeMessage({ body })` → bullet summary
- `rewriteMessage({ body, tone })` → cleaner grammar / professional tone
- `analyzeComplaintImage({ imageUrl })` → category + priority suggestion (multimodal)

Streaming chat: `src/routes/api/chat.ts` server route with `useChat` on `/assistant`, persisted per-thread in DB.

Speech-to-text (voice input for complaints + chat): browser records WAV via Web Audio, uploads to `/api/transcribe` server route calling `openai/gpt-4o-mini-transcribe`.

## Chat UI

AI Elements primitives (`conversation`, `message`, `prompt-input`, `shimmer`, `tool`) for `/assistant`. Custom domain logo (generated) instead of Sparkles. Threaded conversations stored in DB, each thread on its own URL `/assistant/$threadId`.

## Notifications (v1)

In-app toast + a bell dropdown reading recent `residence_updates` and `emergency_alerts`. No push/SMS/email delivery in v1 (documented as follow-up).

## Emergency Flow

Big red MEDICAL button + Fire/Security/Police/Ambulance/Campus Security. Confirmation modal → insert into `emergency_alerts` with auto-attached room + name + timestamp → toast confirmation. (Real dispatch out of scope; alert is visible to staff role in later versions.)

## Tech Notes

- TanStack Start conventions: `_authenticated/route.tsx` gate is integration-managed.
- `createServerFn` for all AI + DB mutations; browser Supabase client for reads under RLS.
- Zod validation on every form and server function input.
- Image placeholders (logo, empty states) via `imagegen`.

## Out of Scope for v1 (follow-ups)

- Real email provider (Gmail/Outlook OAuth)
- Push/SMS notifications
- Staff/warden/admin roles + complaint assignment workflow
- Biometric login, SSO, multilingual UI

Ready to build on approval.
