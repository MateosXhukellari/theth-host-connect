<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Linting

The `lint` script runs Oxlint with the rules in `oxlint.config.ts`.
Run it after changing code and fix each finding in the code: do not disable a
rule, add an ignore or add a cast. Fix type errors first.

Common findings:

- Unhandled promise: `await` it, return it or give it a `.catch()`. Use `void`
  only when a failure needs no handling.
- `as` cast: check the value instead.
- `sort()` or `reverse()`: use `toSorted()` or `toReversed()`.
- Impure render: read the clock, random values and refs in an effect or a
  handler.
- Component defined inside a component: move it to module level.
- File over 600 lines: move a component, hook or helper into its own file.

## Mikpritësi architecture

- Pickup data is read with the anonymous read-only client and written only in
  `src/lib/pickup.server.ts` and `src/lib/ladder.server.ts` (service client, zod-validated server
  functions): the demo has no
  sign-in, so the tables allow public SELECT and no direct public writes.
- All AI calls live in `src/lib/pickup.server.ts` and go through `streamResponse` with a strict
  JSON schema: prompts stay on the server and one helper owns error handling.
  Voice notes are the one exception: `transcribeAudio` with an Albanian `prompt` and no `language`
  field (the gateway rejects `sq`); the audio is only forwarded, never stored.
- Shared rules (reply options, price wording, date formatting, zod schemas) live in
  `src/lib/pickup.ts` so both views and the server agree; tests are in `src/test/pickup.test.ts`.
- Tourist UI chrome is English, host UI is Albanian (`lang="sq"`); AI-produced tourist texts
  (request meaning, reply, meeting point, vehicle) are stored in the request's `tourist_lang` and
  rendered with `langAttrs()` so right-to-left languages display correctly. The `request_en` /
  `reply_en` columns keep their names (renames are blocked) but hold that language.
- AI output is validated by the zod output schemas in `src/lib/pickup.ts` before anything is saved.
- Demo reset reads `DEMO_RESET_PASSCODE` on the server only; with no secret set it refuses.
- View and active request live in the URL (`?view=`, `?request=`) so two tabs can demo both sides.
- Status and ladder-step changes are planned by the pure functions in `src/lib/ladder.ts`
  (`planReply`, `planWithdraw`, `planCancel`) and written only by `applyPlan` in
  `src/lib/ladder.server.ts`, whose UPDATE checks the planned `status` and `tier`: when two people
  act at once the second must lose cleanly, and the rules stay unit-testable without a database.
- A request's responder and inbox are derived from `tier` (`responderAt`), never stored: 1 own
  host, 2 the guesthouse's `backup_guesthouse_id`, 3 the licensed driver.
- Timeline wording per tourist language is a static table in `ladder.ts`, not an AI call: it must
  be identical on every render and testable. Only free-text reasons go through the translator.
- `ReplyForm` is keyed by `tier` so the next responder never inherits the previous answer.
- The tourist demo frame is listed in the router's `scrollToTopSelectors`: the router otherwise
  carries a nested scroller's position over to the next page.
- Time-based rules take `now` as an argument (`arrivalProblem`, `canRemind`) so they are testable;
  components read the clock only through `useNow` or in handlers.
- Demo mode (`?view=demo`) is CSS-only at the 1200px breakpoint (`min-[1200px]:`): each view is
  mounted once and the host frame is hidden below it, so there is no layout flash after hydration
  and no duplicate realtime subscription.
- "Just landed" highlights come from `useArrivals` (keys that appear after first render): items
  already on screen at load must never pulse, and reduced motion gets a still outline.
