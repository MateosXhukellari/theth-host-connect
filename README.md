# Theth Host Connect

Build a mobile-first demo web app called "Mikpritësi" (subtitle: "Your host gets you there"), made for a one-day AI buildathon about rural tourism in Albania. It solves the "last kilometres" problem: a tourist arrives by bus in Theth, but their guesthouse is several km away, with no taxi and no idea who to call. 

IMPORTANT framing: this is NOT an Uber for villages and NOT paid rides by strangers. The guesthouse host organises the pickup. Options a host can offer: (1) host's own pickup, (2) a licensed local driver/furgon, (3) a neighbour already making the trip, sharing costs only (label "cost-sharing, where permitted"). No language like "earn money from your empty seats".

Build exactly ONE end-to-end flow with two sides, switchable via a toggle at the top ("Tourist view" / "Host view"), so it can be demoed on a single screen:

TOURIST SIDE (English):
1. Pick a guesthouse in Theth from a list of 5 fictional guesthouses, each with a name, distance from the Theth centre bus stop (e.g. 2–8 km), and a small badge "DEMO DATA". Use fictional names like "Bujtina Guri i Bardhë", "Bujtina Lugina", "Bujtina Shkurta", "Bujtina Nderlysaj", "Bujtina Ura e Gurit".
2. Enter arrival point (default "Theth centre bus stop"), arrival date/time, number of people, luggage (small/large), and an optional free-text note in any language.
3. Press "Ask my host". Use Lovable AI to draft a short, polite, natural request IN ALBANIAN addressed to the host (e.g. "Përshëndetje! Jemi 2 persona, mbërrijmë në stacionin e autobusit në Theth në orën 14:30 ..."). Show the tourist both the Albanian message and the English meaning.
4. Status screen: "Waiting for your host", then once confirmed, a confirmation card in English showing: meeting point, pickup time, who is coming (host / licensed driver / neighbour), vehicle, price or "included / cost-share", and the host's own message translated to English with an option to view the original Albanian. If nobody can come, show a fallback: walking time/route hint and the host's suggestion.

HOST SIDE (Albanian UI, very simple, big buttons, works for non-technical older users):
1. Inbox of incoming requests, showing the AI-written Albanian message.
2. One-tap reply options: "Vij vetë" (I'll come myself), "Dërgoj shofer të licencuar" (licensed driver), "Fqinji po shkon atje" (neighbour going there, cost-sharing), "Nuk mundem" (can't). Fields: meeting point, time, price (optional, ALL lek), and a free-text reply in Albanian (simulate a voice-note button; the text field is enough for the demo).
3. On send, Lovable AI translates the host's reply to English, and the tourist side updates.

AI usage (use Lovable AI): drafting the Albanian request from the tourist's form + free note in any language, and translating the host's Albanian reply into warm, clear English. Keep the host's own voice — translate, don't rewrite.

Data: store requests in the database so the two views stay in sync (no auth needed for the demo). Seed the 5 demo guesthouses. Every made-up guesthouse, price and person must be visibly marked "Demo data".

Design: warm, trustworthy, mountain-village feel (stone, forest green, warm off-white), clean typography, large touch targets. Footer line: "Nuk po ndërtojmë një Uber për fshatin. Po e ndihmojmë mikpritësin ta presë mysafirin që në ndalesën e autobusit." Add a small "About / Pilot" section: next step is a test with a few Theth guesthouses next season.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/d8069f17-3d91-4d7a-84fe-298e101d5436).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
