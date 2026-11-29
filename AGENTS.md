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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules (Ammar Aljawhar barbershop)
- Business rules (20-min slots, VIP after 10 completed visits, CUSTOM hours, no fixed rest day, WhatsApp, location) are locked by CHECK constraints in `business_settings` and mirrored in `src/lib/config.ts`; change both together. Why: user marked them as unchangeable.
- Booking, availability, VIP stamping and blocking live in SQL functions (`book_appointment`, `get_availability`, `get_vip_card`, `admin_set_status`, `admin_block_time`); the UI calls them via `supabase.rpc`. Why: server-side validation and one source of truth.
- Double booking is prevented by the `no_double_booking` exclusion constraint on appointments; never replace it with client checks.
- A visit counts only when an admin sets COMPLETED; the `stamped` flag makes it count once.
- Admin = `user_roles` admin (first signed-up account) or service_role. Why: no hard-coded passwords.
- UI is RTL in Arabic (default) and Hebrew; all copy goes through `src/lib/i18n.tsx` (admin labels in `src/routes/admin.tsx`).
- Services are men/children only (no women's services).
