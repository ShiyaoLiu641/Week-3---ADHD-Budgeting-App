# Week 5 Coding Challenge — Submission

## Links

1. GitHub repository: https://github.com/ShiyaoLiu641/Week-3---ADHD-Budgeting-App
2. Live Vercel app: https://week-3-adhd-budgeting-app-three.vercel.app/
3. Database diagram: https://github.com/ShiyaoLiu641/Week-3---ADHD-Budgeting-App/blob/main/docs/erd.md

## Documents

1. Notion document links: Week 2 specs and BDD scenarios — https://www.notion.so/4020aebef1d88138ba9dc37cf4c8a3fb
2. Other document links:
   - CI/CD workflow: `.github/workflows/ci.yml`
   - Manual test cases: `Week 5 Coding Challenge/test-cases.md`
   - Pull request: https://github.com/ShiyaoLiu641/Week-3---ADHD-Budgeting-App/pull/2

## What the pipeline does (for reference — not the reflection)

A GitHub Actions workflow runs on every push and pull request, with 5 checks:

| Check | What it verifies |
|---|---|
| `lint` | Code style / common mistakes (ESLint) |
| `typecheck` | TypeScript types are correct (`tsc --noEmit`) |
| `test` | Business rules from the Week 2 BDD scenarios (Vitest) |
| `skills` | The Week 1 Claude Skills in `.claude/skills/` are present and valid |
| `build` | The app still builds for production (`next build`) |

Proof a failing check fails: a commit that broke the `isValidItemName` rule
turned the `test` check red; reverting it turned all 5 checks green again.

## What I Did

The reason why I feel week 6 is harder is because, even though Claude guided me step by step, I did the test. It guided me through the test one by one, and there's a lot of testing in different layers, such as service layer, presentation layer, domain layer, database layer, and the data layer. It's very hard to understand how a cake is built up in so many layers.

While for week 5, I feel it's like I only need to deal with one pipeline, and most of the things are done by Claude.

## What I Learned

So now I understand deeper about why I need to eyeball it to test by myself as a human, instead of just using the code to check it on its own. This is because sometimes, even though the grammar of it is correct, how I view it is actually influencing the user usability and the user experience of the website.

Also, I know that if two threads are using one folder on my local computer, the pull requests are going to influence each other, so I have to pull request one by one. Otherwise, they're going to fight with each other.

I think had I known that, I probably wanted to do more things on my own instead of asking Claude to do that.

## Before You Submit — Checklist

- [x] CI/CD pipeline runs automatically on every push (GitHub Actions)
- [x] At least 3 new CI checks (we have 5: lint, typecheck, test, skills, build)
- [x] Week 1 Claude Skills are gate-checked on every push
- [x] Broke something on purpose, pushed it, confirmed the pipeline caught it
- [x] Ran both manual test scenarios on the live app and wrote down the results (both Pass, re-run on 2026-12-04 — see `test-cases.md`)
- [x] Live app still works after the changes
- [x] Filled in "What I Did" and "What I Learned" (by me, not AI)
- [x] Merged the pull request into main (PR #2)
- [x] Emailed mdenner@techfleet.org with the repo link
