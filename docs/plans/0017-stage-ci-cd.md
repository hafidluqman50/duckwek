# Staging CI/CD (push to `stage` deploys frontend and backend)

| | |
|---|---|
| **Version** | 1.2 |
| **Status** | Approved by owner 2026-11-29 |
| **Date Created** | 2026-11-29 |
| **Last Updated** | 2026-11-29 |

| Version | Date | Change |
|---|---|---|
| 1.0 | 2026-11-29 | Initial draft |
| 1.1 | 2026-11-29 | Status: approved by the owner (told to implement without further review); workflow file added |
| 1.2 | 2026-11-29 | Feature Description and Code Shape: the stage workflow reads its Fly credential from the repository Actions secrets (owner decision); no credential value is stored in the repo. |

## Problem Statement

A push to `stage` deploys nothing automatically.
- Frontend: Vercel project `duckwek-stage` has Production Branch = `main` (verified through the Vercel API). `stage` is a Preview, and `frontend/vercel.json` `ignoreCommand` skips every non-production build, so the deploys of 2026-11-29 06:00 UTC+7 were Canceled after 3 s. The newest stage production deploy dates from 2026-11-26, so commit `c513eab` (landing fix) is not on stage.
- Backend: `.github/workflows/backend-fly.yml` runs only for `main` and deploys `duckwek-api` (prod). `duckwek-stage-api` is deployed by hand (`fly deploy -c fly.stage.toml`).

## Definition of Done

1. A push to `stage` that touches `frontend/**` builds on Vercel `duckwek-stage` as a Production deploy, with no manual step.
2. A push to `stage` that touches `backend/**` deploys `duckwek-stage-api` with `fly.stage.toml`, with no manual step.
3. A push to `main` behaves exactly as before (prod frontend and prod API only). A push to `stage` never builds or deploys prod.
4. The stage machine still stops itself when idle (`min_machines_running = 0` is unchanged).

## Feature Description

- Frontend (owner action, dashboard only, because the Vercel API rejects `productionBranch` on PATCH with HTTP 400): Vercel `duckwek-stage` → Settings → Git → Production Branch = `stage`. No repo change: `VERCEL_ENV` becomes `production` for `stage`, so the existing `ignoreCommand` lets it build. `duckwek-app` (prod) is not touched.
- Backend (repo change): new workflow `.github/workflows/backend-fly-stage.yml` triggered by push to `stage` on `backend/**`, running `flyctl deploy --remote-only -c fly.stage.toml --ha=false` for `duckwek-stage-api`, with the Fly credential read from the repository Actions secrets.
- The credential is configured by the owner in GitHub → Settings → Secrets → Actions. Nothing secret is written in the repo, in commit messages or in plan text.

## Impacted Files

- [NEW] `.github/workflows/backend-fly-stage.yml`. Reuse check: read `backend-fly.yml`; it is hard-wired to `main`, to `duckwek-api` and to `fly.toml`, so it cannot serve stage without risking prod. The new file copies its shape.
- No change to `frontend/vercel.json`, `fly.stage.toml`, `fly.toml` or `backend-fly.yml`.

## Code Shape

New workflow (full file):
```yaml
name: backend-fly-stage

on:
  push:
    branches: [stage]
    paths:
      - 'backend/**'
      - '.github/workflows/backend-fly-stage.yml'
  workflow_dispatch:

concurrency:
  group: backend-fly-stage
  cancel-in-progress: true

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: superfly/flyctl-actions/setup-flyctl@master
      - name: Deploy stage API
        working-directory: backend
        run: flyctl deploy --remote-only --ha=false -c fly.stage.toml
        env:
          FLY_API_TOKEN: ${{ secrets.FLY_API_TOKEN }}
```
Call flow: push to `stage` → GitHub Actions → Fly remote build → machine for `duckwek-stage-api` replaced (starts on first request, stops when idle).

`UNVERIFIED`: a GitHub Actions workflow file only runs from the branch that is pushed, and `stage` receives it through the owner's merge of the feature branch. Resolved by test 3 below.

## UI/UX Changes (Lo-Fi)

None.

## Flowchart

```
push stage ─┬─ frontend/** ─► Vercel duckwek-stage (Production Branch = stage) ─► build
            └─ backend/**  ─► backend-fly-stage.yml ─► fly deploy duckwek-stage-api
push main  ──► unchanged (duckwek-app + duckwek-api)
```

## Verification Plan

1. After the owner sets Production Branch, push `stage` with a frontend change: a Vercel deploy with target `production` and status Ready appears (`vercel ls duckwek-stage`), and the landing at `duckwek-stage.vercel.app` contains `data-scene`.
2. Push `stage` with a backend change: the Actions run `backend-fly-stage` is green and the stage `/health` answers 200.
3. Check that the run list of `backend-fly` (prod) shows no run for the `stage` push, and `vercel ls duckwek-app` shows no new deploy.
4. Confirm `fly.stage.toml` still has `min_machines_running = 0` after the deploy.
