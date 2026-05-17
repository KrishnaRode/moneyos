# Contributing to MoneyOS Local

Thanks for thinking about contributing! MoneyOS Local is a local-first personal finance app, and contributions that keep the **privacy-first / no-cloud / no-account** ethos intact are very welcome.

## Quick links

- 🐛 **Found a bug?** → [Open an issue](../../issues) with steps to reproduce
- 💡 **Have an idea?** → Open an issue tagged `enhancement`. Discuss before coding for anything bigger than a small fix
- 🔒 **Security issue?** → **Don't open a public issue** — see [SECURITY.md](SECURITY.md)
- 📦 **Want to ship a PR?** → Read the rest of this doc

## Setting up your dev environment

1. **Fork the repo** and clone your fork
2. **Install Node.js ≥18** (the `.nvmrc` file specifies our pinned version; `nvm use` if you have nvm)
3. From the repo root:

   ```bash
   npm install
   cp .env.example .env
   # Edit .env: set SESSION_SECRET to a long random string (e.g. `openssl rand -hex 48`)
   npx prisma db push
   npm run db:seed
   npm run dev
   ```

4. Open `http://localhost:3000`, complete setup, and you're in.

For Ollama: optional. The app falls back to Mock AI automatically. If you want the real LLM:

```bash
ollama pull llama3.2:3b
ollama serve   # or use the menu-bar/tray app
```

## What to work on

Things on our [roadmap](README.md#14-roadmap) are great starting points. Issues tagged `good first issue` are explicitly meant for newcomers. Otherwise:

- Bug fixes — always welcome, no need to ask first for small ones
- Documentation improvements — typo fixes, clarifications, screenshots — open a PR directly
- New features — please open an issue first to discuss scope and approach before writing code

## Design principles (please don't violate these)

These are the rules that make MoneyOS what it is. PRs that break them will be asked to change before merge:

1. **No cloud, no account, no telemetry.** The only network call the app can make is to `localhost:11434` (Ollama). No new outbound requests without explicit user opt-in and a UI toggle.
2. **Deterministic math, LLM only for words.** Totals, ratios, forecasts, and the health score must be computed in code (`lib/finance-metrics.ts`, `lib/forecasting.ts`). LLMs may *explain* numbers but never *produce* them.
3. **Data scoped by `profileId`.** Every new query against a per-profile table must use the `withProfile()` helper from `lib/api-auth.ts`. No exceptions.
4. **Progressive disclosure in forms.** Default form views show the 3-4 essential fields. Everything else goes inside a `<MoreDetails>` block.
5. **No external auth providers.** No OAuth, no SSO, no "sign in with X." Local passwords + recovery codes is the whole auth surface.

## Code style

- **TypeScript strict mode** — no `any` unless genuinely unavoidable
- **Functional React** — no class components
- **Tailwind for styling** — match existing utility patterns; use shadcn primitives in `components/ui/`
- **No CSS-in-JS libraries** beyond what Tailwind provides
- **Server actions / API routes** — use `withProfile()` wrapper for any route touching user data
- **Comments**: write them only when the *why* is non-obvious. Let well-named identifiers explain the *what*.

## Pull request checklist

Before opening a PR:

- [ ] `npm run build` passes locally with no TypeScript errors
- [ ] If you touched the schema, run `npx prisma db push` and commit any migration files
- [ ] If you added a new data table, scope it by `profileId` and update [README §15](README.md#15-project-structure)
- [ ] If you changed user-facing behavior, update [README §6](README.md#6-every-section-explained)
- [ ] If you added a dependency, run `npm audit` and resolve high-severity findings
- [ ] If you touched auth code, add a manual test note to your PR description
- [ ] Your commits are signed off (`git commit -s`) and have clear messages

## Commit message format

Try to follow [Conventional Commits](https://www.conventionalcommits.org/) loosely:

```
feat(register): natural-language transaction parser
fix(auth): tighten lockout reset on successful recovery
docs(readme): clarify Ollama memory requirements
chore(deps): bump prisma to 5.22
```

Squash-merge is the default for PRs unless the history matters.

## Testing approach

The project doesn't have an automated test suite yet (yes — it's on the roadmap). For now:

- **Manual smoke test** any flow you touched and describe what you did in the PR description
- **Build must pass** (`npm run build`) — that's our minimum bar
- **Auth flows specifically** need extra care: test setup → unlock → forgot → password change → recovery code consumption → lockout → reset

Want to add tests? PRs that bring in Vitest / Playwright / Prisma in-memory testing are very welcome — start with `lib/finance-metrics.ts` and `lib/tx-parser.ts` since they're pure functions.

## Reviewing PRs

If you'd like to help review PRs, feel free. Useful reviews focus on:

- Does the change keep the privacy promise?
- Is data still scoped by profile?
- Is the math correct (deterministic)?
- Does the UI still feel calm — no field explosion?

## Code of conduct

Be kind. Disagree on ideas, not on people. We don't tolerate harassment, slurs, or discrimination. If you see something problematic, contact the maintainer privately.

## License

By contributing, you agree that your contributions will be licensed under the project's [MIT License](LICENSE).

---

Thanks for caring about local-first software.
