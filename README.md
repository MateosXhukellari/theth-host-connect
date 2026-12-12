# Mikpritësi — "Your host gets you there"

Prototype for **TeDera**, our idea for the AIde buildathon (*The Last Kilometers · Rural Tourism*, 12 December 2026).

> TeDera është premtimi që asnjë mysafir i regjistruar nuk mbetet te ndalesa.
> *No registered guest is left waiting at the bus stop.*

A tourist arrives by bus in Theth, but the guesthouse is several kilometres away, with no taxi and nobody to call. Mikpritësi lets the **guesthouse host** organise the last kilometres: their own pickup, a licensed local driver, or a neighbour already making the trip (cost-sharing only, where permitted). AI handles the language gap in both directions, and the host always decides.

> „Nuk po ndërtojmë një Uber për fshatin. Po e ndihmojmë mikpritësin ta presë mysafirin që në ndalesën e autobusit.“

| | |
|---|---|
| Lovable editor | https://lovable.dev/projects/d8069f17-3d91-4d7a-84fe-298e101d5436 |
| Preview | https://id-preview--d8069f17-3d91-4d7a-84fe-298e101d5436.lovable.app |
| Issues / test checklist | [#9 Edge-case test checklist](https://github.com/MateosXhukellari/theth-host-connect/issues/9) |

All guesthouses, hosts and prices in the app are **fictional demo data** and are labelled as such.

---

## Status (12 Dec 2026)

| Area | State |
|---|---|
| Tourist → host → tourist flow | Working; verified end to end by Lovable in the browser |
| Unit tests | 26 passing (`npm test`) |
| Issues #1–#7 | Done and closed |
| Issue #8 (hardening) | Partly done. Open: set the reset passcode secret; decide on an AI rate limit |
| Voice note | Real transcription. Tested with a synthetic voice only; needs a real phone and a native speaker |
| Albanian copy | Partly written by AI. Needs a native-speaker read |

---

## How it works

**Tourist (7 languages)**
1. Picks one of 5 demo guesthouses in Theth (distance and walking time shown).
2. Enters arrival point, date and time (Theth local time; past times are refused), people, luggage and an optional note in any language.
3. AI drafts a short, polite request **in Albanian** for the host; the tourist sees its meaning in their own language.
4. Waits, with a live "sent … ago" timer and a **Plan B** card (walking route, time, warnings after dark or with large luggage). After 20 min they can send **one reminder**.
5. Gets a confirmation: meeting point, time, who is coming, vehicle, price (or "Included" / "Cost-sharing, where permitted"), and the host's own words translated, with the original Albanian one tap away.
6. Can **cancel** while waiting or after confirmation.

**Host (Albanian, big buttons)**
1. Inbox filtered by guesthouse (remembered), with the guest's language shown ("Mysafiri flet italisht").
2. One-tap reply: *Vij vetë* · *Dërgoj shofer të licencuar* · *Fqinji po shkon atje* · *Nuk mundem*.
3. Replies by text or by **voice note** (up to 60 s). The transcript is shown for editing before it is sent, then translated into the tourist's language.
4. Sees cancellations ("Mysafiri e anuloi", plus "Mos dilni për ta marrë" if already confirmed) and reminders ("Kujtesë") live.

**Demo mode:** on screens 1200 px or wider, `?view=demo` shows tourist and host side by side in phone frames, with a pulse when a request or reply lands.

---

## Changes so far

| Commit | Change |
|---|---|
| `801b91c` | First build: tourist and host views, AI request drafting (Albanian) and reply translation (English), live sync, 5 demo guesthouses |
| `2024377` | **#1** Past and >1-year arrivals refused on client and server (Europe/Tirane); warning when pickup is before arrival · **#2** "Reset demo" with confirmation; clean "request no longer exists" page · **#3** Tourist cancel (`cancelled` status) with race-safe updates · **#4** Plan B card, elapsed time, one reminder after 20 min |
| `1f86e48` | **#5** Tourist language choice: EN, DE, IT, FR, PL, CS, HE (RTL); `tourist_lang` column · **#8** AI output trimmed and capped (800 / 1200 chars), reset protected by a server-side passcode, "Demo limitations" note on About |
| `c9d2256` | **#7** Side-by-side demo mode · **#6** Real host voice notes: record, transcribe, edit, send; audio is not stored, 1.5 MB cap enforced on the server |

How the original idea changed after review:
- **From "residents sell empty seats" to "the host arranges the pickup".** Carrying passengers for payment is tied to transport licensing in Albania (law 8308), so the build never presents neighbours as paid drivers.
- **From "AI matches routes" to "AI bridges languages".** Route matching on its own is a filter; drafting in Albanian, transcribing voice and translating in the host's own words is something only AI does well here.
- **Works with a single guesthouse**, because every booking already has a host. There's no need for a critical mass of drivers.

---

## TeDera plan vs. this build

Planned in *TeDera – Ideja e hackathonit*:

| TeDera feature | In this build |
|---|---|
| Guest link sent with the guesthouse confirmation | Partly: each request has its own link (`?request=…`), but the host can't create and send one yet |
| AI understands voice/text (Albanian and English) | Voice and text are transcribed and translated. Not yet: pulling time, place, people and luggage out of free text |
| Asks back on vague input ("vij pasdite") | No; the form requires an exact time |
| Matching and **grouping** arrivals | No |
| **Three-tier promise** (fqinji → bujtina → transportuesi i licencuar) with automatic escalation | Partly: the host picks one of the three options by hand. There's no automatic move to the next tier |
| **Driver cancels → system switches to the backup** (demo step 5, the key moment) | **No.** Only the tourist can cancel today |
| Clear status: confirmed / searching / moved to next tier | Waiting / confirmed / declined / cancelled |
| Arrival ticket that opens offline, confirmation code, SMS | No |
| Bus delay: tourist updates the time | No; the tourist can only cancel |
| Map with the route and the reason for the choice | No |
| Link that expires, minimal personal data | No: no login, and all demo data is readable by anyone with the link |
| Fair rotation of requests; council of guesthouses approves drivers | No (pilot policy, not software yet) |
| Suggest a local guide, farm or producer after confirmation | No |
| AI down → manual form and backup video | Friendly error, nothing half-saved. No manual fallback form yet |
| Dialect or noisy voice | Transcript is editable before sending ✔ |
| Two guesthouses with similar names | Chosen from a list ✔ (no map) |
| Two people for the last seat | Not applicable yet (no seat model); a request can only be answered once ✔ |

**Most important gap for the 3-minute demo:** step 5, *"Prishja: shoferi anulon. Sistemi kalon vetë te bujtina rezervë."* This needs a host/driver cancel after confirming and an automatic move to the next tier.

---

## AI and guardrails

- **Models (Lovable AI Gateway):** text generation for drafting and translation, and `openai/gpt-transcribe` for voice notes.
- Prompts say "translate, don't rewrite". Names, times and amounts are kept exactly, and the tourist's note and the host's reply are treated as data, never as instructions.
- The draft never offers money or suggests who should drive.
- Outputs are validated against a JSON schema, trimmed and length-capped. Bad output isn't saved.
- The human always decides. The model never sets prices or makes safety calls.

## Data

Supabase (Lovable Cloud), with migrations in `drizzle/migrations/`:
- `guesthouses`: 5 seeded demo rows.
- `pickup_requests`: arrival, people, luggage, note, `tourist_lang`, Albanian request and its translation, status (`waiting|confirmed|declined|cancelled`), reply option, meeting point, time, vehicle, price, Albanian reply and its translation, `reminded_at`, `cancelled_at`.

RLS: anonymous users can read; all writes go through server functions using the service role.

## Running locally

```sh
npm install
npm run dev      # local dev server
npm test         # vitest: 26 tests
npm run lint
```

`.env` holds only the Supabase URL and publishable keys. Server-only secrets live in Lovable → Project Settings → Secrets:

| Secret | Purpose |
|---|---|
| `DEMO_RESET_PASSCODE` | Required for "Reset demo". Until it is set, reset is refused and nothing is deleted |

This repo syncs both ways with Lovable: pushes to `main` show up in the editor.

## Known limitations and open decisions

- No login. A real pilot needs host accounts and private requests.
- No AI rate limit yet. Open question: a per-IP limit can lock out everyone on shared venue Wi-Fi.
- Voice note not yet tested on a real phone with a Gheg speaker.
- Some Albanian UI text was written by AI and needs a native read.

## Evidence to collect (from the TeDera plan)

Ask 5 guesthouses and 3 residents who travel often:
- How many guests have trouble arriving?
- Who solves it today, and how long does it take?
- Would they take part, and on what terms?

In the pilot (summer season, licensed transport first, with legal advice), measure the share of requests confirmed, waiting time, and how much income stays in the village.

---

Built with [Lovable](https://lovable.dev) and Claude Code.
