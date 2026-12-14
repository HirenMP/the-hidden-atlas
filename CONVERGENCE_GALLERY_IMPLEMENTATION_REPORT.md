# Chapter 6 · The Convergence Gallery

Milestone 1 · 13 December 2026 · `work` · baseline `b42ba55e2b4713570eba4c212299b71bb5c05d15`

## Route and inspection

Use the Chapter 5 service gate after earning the Sanctuary Counterseal, or select location 6 to reach that gate. Inspect the entrance and choose **Enter Convergence Gallery**. The Final Chapter moves to **In progress**. The southern passage leads back to the gate at any time.

Walk the amber floor marks around the capped pipe in either direction. The objective names the next missing inspection and its location. Use WASD, arrows or the touch pad to move, then E or the on-screen action to inspect. Choose **Record inspection** to keep the observation. A check mark appears on the sign. Reopening a panel lets the player reread the record.

| Station | Evidence | What it teaches |
| --- | --- | --- |
| Root beds, west | Forked roots and a dry trough | The roots need a steady feed even when the lower channel draws water. |
| Spillway, northwest | Clear steps below a line of reeds | Excess flow needs an escape route the moment the feed rises. |
| Lower channel, east | A stranded reed float in standing water | Stored water cannot sustain the downstream current. |
| Central return, south face | Crossed bronze bands over a fractured pipe | Seli recorded the crossing. Nera ordered the damaged line kept shut. It has no opening action. |

The north basin controls show a checklist. I made inspection of the sealed return mandatory alongside the three outlets so the player can distinguish the unsafe fourth line before saving the checkpoint. The four observations can be made in any order. **One waterline** explains why a single layout must sustain all three safe routes simultaneously. The Journal keeps the four observations and synthesis under Inscriptions. No Great Silence explanation, puzzle, completion, reward or ending was added. The Silent Meridian remains optional and the northwest bearing unresolved.

## Progress and rendering

- The v4 save envelope and key are unchanged. The Sanctuary section accepts an optional list of Gallery records, a convergence room and named checkpoints. The existing Chapter 5 proof, solved Service Feed and Counterseal checks remain in force. Older saves need no Gallery data.
- Recording a station saves its spawn. Unknown or repeated records are filtered. An unsupported station checkpoint falls back to the entrance. A basin record needs all four observations. Each first discovery unlocks a stable Codex ID. Reinspection and hydration never issue rewards.
- Recording the synthesis saves the pre-puzzle checkpoint. A reload or later re-entry restores the basin there. Retreat before the synthesis retains the notes and returns to the gate. Re-entering after a partial retreat starts at the Gallery entrance.
- App uses the existing exclusive save session and persists the candidate before changing rooms or publishing records, signs and feedback. Failed writes leave the action available. A failed lock handoff read must recover before play resumes. No new storage writer was introduced.
- Canvas and React Three Fiber share station ranges, room bounds, obstacles, floor guides, labels, landmark geometry, panels, state transitions and checkpoint spawns. Manual renderer switches use the live position. No new licensed files, network assets or motion sequences were added.

## Files

| Path | Change |
| --- | --- |
| `src/game/sanctuary/convergence.ts` | New inspection content, record validation, objectives and guarded transitions |
| `src/game/sanctuary/sanctuaryProgress.ts` | Room, checkpoint and evidence hydration |
| `src/game/sanctuary/sanctuaryLayout.ts` | Loop, stations, spawn points and collision geometry |
| `src/game/sanctuary/SanctuaryInterior.tsx` | Both views, station signs, guides and environmental details |
| `src/components/world/SanctuaryPanel.tsx` | Entry, records, inspection log, basin and retreat dialogs |
| `src/App.tsx` | Owned saves and briefing |
| `src/data/locations.ts` | Final location objective |
| `src/game/story/campaignProgress.ts` | Final Chapter status and Codex reconciliation |
| `src/game/story/storyData.ts` | Journal entries and chapter summary |
| `test-last-sanctuary.mjs` | Gallery regression checks using existing v1–v4 fixtures |
| `test-last-sanctuary-browser.mjs` | Gallery route, touch and optional 3D cases using the existing harness |
| `CONVERGENCE_GALLERY_IMPLEMENTATION_REPORT.md` | This report |

## Verification

Node 24.22.3, npm 11.19.1, Chromium 156.0.8078.79. Run from the checkout with dependencies installed. The two servers were already available in this workspace. Their startup commands are shown for reproduction.

```bash
cd /workspace/tideline-work
export npm_config_cache=/workspace/scratch/tideline-npm
export TIDELINE_DEV_URL=http://127.0.0.1:3051/
export TIDELINE_TEST_URL=http://127.0.0.1:3052/
npm run lint
npx tsc -p tsconfig.app.json --noEmit --incremental false
npx tsc -p tsconfig.node.json --noEmit --incremental false
for f in test-*.mjs; do
  case "$f" in *-browser.mjs) continue ;; esac
  node "$f" || exit 1
done
npm run build
git diff --check

# In separate terminals
npm run dev -- --host 0.0.0.0 --port 3051 --strictPort
npm run preview -- --host 0.0.0.0 --port 3052 --strictPort

# In the shell with the URL exports
node test-last-sanctuary-browser.mjs early direct faults flat
node test-multitab-save-integrity-browser.mjs
node test-save-handoff-recovery-browser.mjs
node test-last-sanctuary-browser.mjs gallery
node test-last-sanctuary-browser.mjs galleryTouch gallery
```

- All eight Node suites passed, including campaign continuity, Threshold, Sanctuary, phase 1, phase 2, phase 2 stabilization, phase 3 and Meridian. The malformed JSON warning is expected in the phase 2 corruption case. Existing solution counts remain 8/16,384 and 32/65,536. Gallery checks covered all four save input versions, unordered inspections, rejected premature checkpoints, safe spawns, replay guards and unchanged XP and inventory.
- Both TypeScript checks, lint, production build and whitespace checks passed. Vite warned about the existing large JavaScript bundle.
- Chromium passed four existing Sanctuary cases, nine multi-tab integrity groups and eight save handoff groups. These ran during development. The Gallery tests used the updated station signs and the touch case targets the final production bundle.
- The initial Gallery handoff test opened the owner on the development server and the observer on the preview server. Their distinct origins prevented shared storage. The corrected test uses the same origin and asserts the waiting tab sees the owner's checkpoint. It passed the entire 2D route, reloads at all four inspections, repeated review, mouse, E, J, small-screen taps, rejected basin write and retry, failed read with byte preservation, subsequent ownership, basin reload, five unique Journal headings, retreat and re-entry. The clean route remained at 2,550 XP and level 9. The harness observes coordinates to steer movement and uses synthetic saves.
- Both final Gallery cases passed together. The 350 × 440 production test held on-screen movement buttons using Chromium touch events, inspected the sealed return first, saved it and walked back to the service gate with partial progress. A previous repeat of the full route hit ECONNRESET fetching an instrumented Vite module. The server still served that module. The harness now allows two retries for connection resets on that fetch. No assertion or gameplay timeout was relaxed.

## Remaining verification

The licensed `public/assets/models/explorer_base.glb` was absent. No copy was retrieved or substituted. The 3D implementation compiled. With the authorized local asset, run `node test-last-sanctuary-browser.mjs gallery3d` to exercise the full route, station reloads and a 3D → 2D → 3D round trip. Those runtime checks remain unverified. Chromium touch emulation does not establish physical-device, other browser or hardware GPU behavior. No older-client rollback guarantee is made for newly added fields.

Milestone 1 ends at the saved basin controls. Milestone 2 has not started.
