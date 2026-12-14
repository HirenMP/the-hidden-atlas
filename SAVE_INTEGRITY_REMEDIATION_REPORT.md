# TIDELINE save integrity remediation

**HOLD pending independent review and explicit approval.** Local reliability changes only. The reproduced cross-version overwrite and the Resume trap are prevented in the tested scenarios. Neither result authorizes publication.

## Starting point and preservation

HirenMP/tideline, `/workspace/tideline-work`, branch `work`, HEAD `b42ba55e2b4713570eba4c212299b71bb5c05d15`. This matches the requested baseline. Initial `git status --short -uall` showed 20 modified tracked files, 14 untracked files and nothing staged. The index diff was empty. Existing changes included the complete local Chapter 6 implementation, notices and reports.

```text
 M src/App.tsx
 M src/components/SaveSessionGate.tsx
 M src/components/puzzle/Puzzle.css
 M src/components/puzzle/PuzzleBoard.tsx
 M src/components/puzzle/PuzzleTile.tsx
 M src/components/quest/QuestJournal.tsx
 M src/components/world/SanctuaryPanel.tsx
 M src/data/locations.ts
 M src/game/audioSynth.ts
 M src/game/quests/questData.ts
 M src/game/quests/questManager.ts
 M src/game/quests/questTypes.ts
 M src/game/sanctuary/SanctuaryInterior.tsx
 M src/game/sanctuary/sanctuaryLayout.ts
 M src/game/sanctuary/sanctuaryProgress.ts
 M src/game/story/campaignProgress.ts
 M src/game/story/storyData.ts
 M test-last-sanctuary-browser.mjs
 M test-last-sanctuary.mjs
 M test-phase2.mjs
?? BASIN_CONVERGENCE_IMPLEMENTATION_REPORT.md
?? CHAPTER_6_FINAL_PUBLICATION_REVIEW.md
?? CHAPTER_6_PUBLICATION_READINESS_AUDIT.md
?? CONVERGENCE_GALLERY_IMPLEMENTATION_REPORT.md
?? FOREST_BASIN_CAMPAIGN_COMPLETION_REPORT.md
?? public/tideline-notices.txt
?? src/game/ending/Camp.tsx
?? src/game/ending/Credits.tsx
?? src/game/ending/Ending.css
?? src/game/ending/EndingBook.tsx
?? src/game/ending/ending.ts
?? src/game/sanctuary/basin.ts
?? src/game/sanctuary/convergence.ts
?? test-basin-convergence.mjs
```

Reviewed CHAPTER_6_FINAL_PUBLICATION_REVIEW.md, CHAPTER_6_PUBLICATION_READINESS_AUDIT.md, MULTITAB_SAVE_INTEGRITY_REPORT.md, SAVE_HANDOFF_FAILURE_RECOVERY_REPORT.md, the save contract in TIDELINE_COMPLETE_CAMPAIGN_DESIGN.md and the Gallery, Basin and completion reports. The earlier review reported both failures. The following reproductions ran again before edits. Its retained review copy matched all 33 then-existing paths other than the subsequent review report itself. The complete final review text was checked against the saved review. Temporary copies and test profiles were kept outside the checkout.

## Reproduction and root cause

### P0 · Two writers could use the same schema number with different semantics

Both the reviewed local M3 build and the older GitHub HEAD wrote v4 to `tideline_forest_save_v2`. Web Locks serialized access to `tideline_forest_save_v2:writer`. This avoided concurrent same-build writers but allowed a later, incompatible writer. The old `src/game/save/saveManager.ts` accepted the envelope, and `src/game/sanctuary/sanctuaryProgress.ts::sanitizeSanctuaryProgress` reconstructed only pre-Gallery fields. `src/App.tsx` then serialized a fresh snapshot from that reduced state. The completed story marker survived while its proof did not. The M3 guard in `src/game/story/campaignProgress.ts::hasInvalidSanctuaryCompletion` correctly rejected that contradiction. Retry alone cannot reconstruct it.

**Direct before evidence.** In memory, started at the valid released fixture, attached each ending phase, reconciled the campaign, wrote with M3, read and wrote via HEAD and reopened via M3. Each phase yielded loaded → loaded with undefined ending → invalid. In Chromium, used the final review’s two-page reproduction with M3 as owner, HEAD waiting and the same browser origin. After closing the owner, the old tab saved room surface, undefined ending and basin, and a completed Final Chapter. The next M3 tab displayed the invalid-save warning. Both probes exited 0 because they reproduced the defect.

**Direct after evidence.** An actual HEAD tab loaded and saved its own v4 fixture. A waiting new tab did not upgrade it before the lock grant. After handoff the newer owner produced v5 and retained inventory. In the reverse direction, HEAD entered blocked recovery on each of epilogue_pending, credits_pending and seen. Retry and pagehide left the stored bytes unchanged. New tabs reopened the corresponding phase or completed free play. The Node round trips also checked the partial Gallery, draft layout and released pre-ending checkpoint.

### P1 · Resume depended on another successful write

The M2 fixture had a verified solved board but no ending. `src/App.tsx` selected the resume dialog. `src/game/ending/EndingBook.tsx` required a durable transition before presentation. Persistent setItem failure left no saved phase, no Continue action and Escape returned to the same page.

**Direct before evidence.** The Chromium probe threw QuotaExceededError on every save-key setItem after seeding the fixture. Resume displayed “Progress could not be saved. Your previous checkpoint is safe. Repeat your choice to retry.” After Escape one dialog remained open. Resume was the only visible button both then and after a second attempt. The reproduction probe exited 0.

**Direct after evidence.** The narrow touch test denied all subsequent save writes, verified the original v4 bytes through retry and reload and downloaded an identical copy. It then allowed migration, denied the ending commit, used Escape to reach read-only recovery and used keyboard retry. The same test denied both later presentation writes, exited to recovery by touch, reloaded and retried. The final seen snapshot resumed the forest. A separate 350 × 440 fresh-game probe denied all save writes and successfully tapped Retry saving and the recovery exit. No temporary campaign was substituted for an unreadable file.

## Compatibility, ownership and recovery contract

| Situation | Behavior |
|---|---|
| Missing key | Only an authoritative null under the existing lock permits first-time initialization. Failed reads never count as absence. |
| Supported v1–4 | Preview and convenience reads have no write side effect. On exclusive grant the new client validates the snapshot and campaign proof, then upgrades the original JSON object with only its envelope version changed. The original timestamp and progress fields are retained in this step. The complete candidate is decoded again before atomic replacement. Normal gameplay hydration and later saves still reconcile legacy defaults. |
| Current v5 | No migration write. The current owner writes validated v5 snapshots. Repeated grants alone do not change the bytes. The existing nested sanctuary and ending schemas remain v1. |
| GitHub HEAD and earlier reviewed v4 client | Accept supported legacy data. Their existing version ceiling rejects v5 before their destructive normalization. They cannot play or save v5 via the normal owner flow. There is no down-conversion. |
| Future top-level version or unfamiliar object fields | Block with a compatibility message. The reader checks the envelope, player, quests and IDs, story and chapter keys, world, survey, mission and sanctuary structures, including basin and ending. Rotation maps use the existing readers and proof checks. No generic merge into gameplay. Malformed or unproved completions remain invalid. New semantics, including new enum values, require another envelope bump. |
| Broken JSON, unsupported proof, failed read or failed handoff | No writer mounts. Keep the storage slot intact, explain the failure, offer retry and raw export when accessible. The user must restore a trusted copy externally if the existing file is already damaged. |
| Quota or other storage error | A failed atomic setItem retains the previous value. An upgrade failure releases the grant without mounting App. Ordinary autosave shows a warning with retry and an explicit exit that leaves unsaved changes behind. Ending choices can be repeated or exited via recovery, including Escape after rejection. No reward or presentation phase is published on rejected writes. |
| Conflict | A live owner compares current storage bytes with its last accepted bytes before writing. A change or removal blocks replacement. Released owners cannot write, including cleanup flushes. Retry from recovery reacquires the same lock and reloads current storage. |

**Atomicity.** One synchronous grant read supplies validation, version and migration input. No speculative second startup read. Migration uses one storage replacement with no delete or clear. Full snapshots use the same atomic storage operation, including the debounced and page lifecycle paths. The previous value survives a rejected operation under Web Storage semantics. The raw comparison is additional detection, not a hardware compare-and-swap. Exclusivity still relies on participating writers honoring the same lock.

**Player choices.** Read-only recovery releases gameplay ownership before unmounting App. The export action downloads the stored value as tideline-save.json, independent of JSON decoding. It does not include unsaved edits or claim to repair the data. If the storage getter is denied, export explains why it is unavailable. No automatic reset, import, separate offline writer or alternate save key was introduced.

## Remediation files

| Path | Purpose |
|---|---|
| src/game/save/saveManager.ts | v5 envelope, reader diagnostics, unknown-field restrictions, raw snapshot, candidate validation, atomic migration and conflict-aware writes |
| src/game/save/saveSession.ts | Exclusive migration before play, ownership lifetime, expected bytes and last write issue |
| src/components/SaveSessionGate.tsx | Recovery messages, export, retry and orderly ownership release |
| src/App.tsx | Autosave retry, loss warning, recovery handoff and ending failure plumbing |
| src/game/ending/EndingBook.tsx | Phase-aware failure feedback and explicit exit from blocked transitions |
| test-save-compatibility.mjs | New Node fixtures for migration, old reader, malformed data, interruptions, stale owners and recovery |
| test-last-sanctuary-browser.mjs | New storage and real mixed-build browser cases using the existing integration fixtures |
| test-multitab-save-integrity-browser.mjs | Assert the current migrated version using SAVE_VERSION while retaining the v1–4 fixture loop |
| test-save-handoff-recovery-browser.mjs | Future version is now SAVE_VERSION + 1. Require the distinct compatibility message on both attempts and preserve all byte, lock and no-write assertions |
| SAVE_INTEGRITY_REMEDIATION_REPORT.md | New report, no previous report replaced |

## Fresh verification

Tests used Node v24.22.3, local Chromium, a served copy of GitHub HEAD from the previous review’s local git archive, and clean test storage. No real player profiles were used. All commands run in the repository unless a different directory is specified. Review build paths are local test artifacts. The v4 root must contain HEAD source and its built dist. These environment settings and command arguments record the actual invocations, omitting shell logging wrappers.

### Before editing

```bash
cd /workspace/tideline-work
pwd
git branch --show-current
git rev-parse HEAD
git status --short
git status --short -uall
git diff --stat
git diff --cached --stat
git diff --check
# In separate shells
cd /tmp/tide-review.UA67fT
npm run preview -- --host 127.0.0.1 --port 3152 --strictPort
cd /tmp/tide-review.UA67fT/baseline
npm run preview -- --host 127.0.0.1 --port 3153 --strictPort
```

The pre-change two-tab stdin command is reproduced verbatim in CHAPTER_6_FINAL_PUBLICATION_REVIEW.md under Additional review probes, using the same directory, ports and browser harness. Also ran the following stdin probes from the unchanged M3 review copy. Both completed with exit 0 and reproduced the documented faults.

```bash
cd /tmp/tide-review.UA67fT
(sed -n '1,16p;21,40p;498,507p;838,843p' test-last-sanctuary-browser.mjs; cat <<'JS'
import * as current from './src/game/save/saveManager.ts'
import * as old from './old/src/game/save/saveManager.ts'
import {restoreCampaignProgress as prev} from './old/src/game/story/campaignProgress.ts'
let raw
globalThis.window={localStorage:{getItem:()=>raw,setItem:(key,v)=>{raw=v}}}
for (const phase of ['epilogue_pending','credits_pending','seen']){
 const f=releasedFixture()
 f.sanctuary.ending={version:1,outcome:'living_water',presentation:phase}
 const now=restoreCampaignProgress(f)
 f.story=now.story
 f.quests.completedQuestIds=now.completedSiteIds
 f.quests.states=Object.fromEntries(now.quests.map(q=>[q.id,q.state]))
 current.saveGame(f)
 console.log(phase,current.readGameSave().status)
 const o=old.readGameSave()
 console.log('old read',o.status,'ending',o.save?.sanctuary.ending)
 const prior=prev(o.save)
 old.saveGame({...o.save,sanctuary:prior.sanctuary,story:prior.story,quests:{...o.save.quests,states:Object.fromEntries(prior.quests.map(q=>[q.id,q.state])),completedQuestIds:prior.completedSiteIds}})
 console.log('current after old write',current.readGameSave().status)
}
JS
) |node --input-type=module
export TIDELINE_TEST_URL=http://127.0.0.1:3152/
(head -n 977 test-last-sanctuary-browser.mjs; cat <<'JS'
try {
const ctx=await browser.newContext()
const {page}=await setup(ctx,releasedFixture())
await button(page,'Resume').waitFor()
await page.evaluate(key=>{const w=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===key)throw new DOMException('storage full','QuotaExceededError');return w.call(this,k,v)}},SAVE_KEY)
await button(page,'Resume').click()
console.log(await page.getByRole('alert').innerText())
await page.keyboard.press('Escape')
await page.waitForTimeout(300)
console.log('after failure and Escape',await page.locator('button:visible').allTextContents(),await page.locator('dialog[open]').count())
await button(page,'Resume').click()
console.log('after retry',await page.locator('button:visible').allTextContents())
} finally {await browser.close()}
JS
) |node --input-type=module
```

### Configuration and new focused tests

```bash
cd /workspace/tideline-work
export D=/tmp/tide-save.2AiUKM
export TIDELINE_V4_ROOT=/tmp/tide-review.UA67fT/baseline
export TIDELINE_V4_URL=http://127.0.0.1:3153/
export TIDELINE_TEST_URL=http://127.0.0.1:3252/
export TIDELINE_DEV_URL=http://127.0.0.1:3251/
npm run build -- --outDir "$D/dist"
# Separate loopback servers in addition to the HEAD preview on 3153
npm run preview -- --outDir "$D/dist" --host 127.0.0.1 --port 3252 --strictPort
npm run dev -- --host 127.0.0.1 --port 3251 --strictPort
# Focused checks
node test-save-compatibility.mjs
node test-last-sanctuary-browser.mjs storage crossVersion
node test-last-sanctuary-browser.mjs crossVersion storage
```

- **Node exit 0.** Fifteen combinations of envelope and presentation phase. Repeated migration, original player and proof, stale and released owners, unsupported input and unknown fields, denied reads, quota and generic write interruption. Extended run also passed three partial or pre-ending checkpoints. The real v4 reader was enabled. Malformed JSON probes intentionally emit parser warnings.
- **First Chromium invocation exit 1.** Persistent recovery passed. CrossVersion then timed out waiting for the old owner’s forest canvas. The seed setup navigated to the new app and closed it, allowing its lifecycle flush to change the intended v4 fixture. Corrected the test setup to seed only a missing key on first load in the old context. No product change or relaxed assertion. The corrected crossVersion storage invocation exited 0. It exercised a real v4 owner followed by v5, each of three v5 phases followed by a v4 retry and v5 reload, plus sustained quota denial. The five PASS messages and exit code were retained across the cloud restart.
- **Server setup.** After the environment restart the preview servers were no longer running. The first grouped relaunch ran two npm processes from /workspace and produced ENOENT for package.json. Starting each from its proper directory restored both. Test URLs were checked before resuming. Servers were local only.
- **Extra touch check, exit 0.** The following additional fresh-save check denied all writes to the save slot.
```bash
node --input-type=module <<'JS'
import {chromium} from 'playwright-core'
const b=await chromium.launch({executablePath:'/usr/bin/chromium'})
try {
const p=await b.newPage({viewport:{width:350,height:440},hasTouch:true})
await p.addInitScript(()=>{localStorage.setItem('tideline_renderer_mode','2d');const s=Storage.prototype.setItem; Storage.prototype.setItem=function(k,v){if(k==='tideline_forest_save_v2')throw new DOMException('full','QuotaExceededError');return s.call(this,k,v)}})
await p.goto(process.env.TIDELINE_TEST_URL)
const retry=p.getByRole('button',{name:'Retry saving'})
await retry.waitFor()
console.log(await retry.evaluate(e=>{let r=e.getBoundingClientRect();return [r.x,r.y,document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.outerHTML.slice(0,160)]}))
await retry.tap({timeout:2500})
await p.getByRole('button',{name:/Leave unsaved/}).tap({timeout:2500})
await p.getByText(/Read-only recovery/).waitFor({timeout:2000})
console.log('pass')
}finally{await b.close()}
JS
```

### Regression commands

Each Node suite below exited 0, including the new compatibility suite. Both TypeScript checks, lint, production build and whitespace check exited 0. Both fresh output directories were byte-identical. Vite warned about the external output directory and the existing large bundle. No directory was emptied. Phase 2 includes a deliberately malformed save. Phase 3 emits an initialization deprecation warning.

```bash
node test-basin-convergence.mjs
node test-campaign-continuity.mjs
node test-forbidden-threshold.mjs
node test-last-sanctuary.mjs
node test-phase1.mjs
node test-phase2-stabilization.mjs
node test-phase2.mjs
node test-phase3.mjs
node test-save-compatibility.mjs
node test-silent-meridian.mjs
npm run lint
npx tsc -p tsconfig.app.json --noEmit --incremental false
npx tsc -p tsconfig.node.json --noEmit --incremental false
npm run build -- --outDir "$D/dist2"
git diff --check
```

The following Chromium commands use the environment above. The mixed suites use their 2D or fallback sections only. No source file was truncated.

```bash
node test-forbidden-threshold-browser.mjs fresh connector faults
node test-last-sanctuary-browser.mjs early direct faults flat
node test-last-sanctuary-browser.mjs galleryTouch gallery basin
node test-multitab-save-integrity-browser.mjs
node test-save-handoff-recovery-browser.mjs
bash -o pipefail -c "sed \"s/\\['3d', '2d'\\]/['2d']/\" test-campaign-continuity-browser.mjs | node --input-type=module"
bash -o pipefail -c "(head -n 82 test-responsive-browser.mjs; tail -n 3 test-responsive-browser.mjs) | node --input-type=module"
bash -o pipefail -c "(head -n 194 test-reliable-launch-browser.mjs; tail -n 3 test-reliable-launch-browser.mjs) | node --input-type=module"
node test-last-sanctuary-browser.mjs ending skipEnding
set -o pipefail
sed -n '1,142p;209,222p;244,251p;285,287p' test-reliable-launch-browser.mjs | node --input-type=module
```

| Browser check | Exit | PASS messages |
|---|---:|---:|
| Chapter 4 | 0 | 3 |
| Chapter 5 | 0 | 4 |
| Chapter 6 Gallery and Basin | 0 | 3 |
| Same-version multi-tab | 0 | 9 |
| Handoff, failed reads, unsupported formats, missing key and lock recovery | 0 | 8 |
| Continuity, 2D subset | 0 | 2 |
| Responsive, 2D subset | 0 | 3 |
| Launch, disabled WebGL and 2D subset | 0 | 4 |
| Ending, skip, replay, pending reload and exploration | 0 | 2 |
| Additional launch selection | 0 | 2 |
| Repeat crossVersion storage after environment restart | 0 | 5 |

The entries count printed PASS groups, not individual assertions. Earlier failed test setup is recorded above. No skip was counted as a pass.

## What remains true and what remains open

**Directly verified.** The Chapter 4 and Chapter 5 checks preserve their one-time rewards. The clean ending fixture retained 2,550 XP, level 9, inventory, five Gallery discoveries, one Crossing Record, one final site, completed Final Chapter and living_water through reloads. No additional rewards on presentation or replay. The exhaustive solver returned 13,598 / 2,650 / 134 / 2 layouts for zero through three outlets, respectively, totaling 16,384. The capped return stays sealed. Silent Meridian’s optional alignment and unresolved northwest bearing were not changed. No new gameplay, content or asset work was undertaken.

**Residual risks and limits.**

- The demonstrated compatibility boundary applies once v5 is stored. Older builds cannot be retroactively changed. A still-v4 M2 or M3 checkpoint remains vulnerable to an old writer before first successful migration, including after a denied upgrade. Close older tabs and export a readable backup before retrying if migration fails. V5 deliberately does not support playing that slot in a v4 rollback. A separate trusted backup is needed for a true downgrade. Already overwritten proof cannot be recovered from the completion marker.
- Old clients that ignore version bounds, bypass the lock or clear storage are outside this guarantee. Participating builds must share an origin, partition, key and lock. A process modifying storage outside the lock can race the comparison. Web Storage atomicity covers the operation, not device failure or browser eviction. No power-loss simulation or deployed rollback drill was performed.
- Conservative compatibility checks can block previously unseen third-party save extensions. Export and review those files rather than deleting unfamiliar fields. The schema is not an anti-tampering system. Keep future readers and writers coordinated, especially where existing optional-field sanitizers normalize malformed values.
- Recovery cannot export inaccessible bytes until access returns. It intentionally does not grant temporary unsaved gameplay, automatic restore, or an import mechanism. Export copies the last readable stored text, which may itself need repair.
- No licensed explorer was acquired. No live 3D or renderer-switch test, full 3D-dependent Aqueduct or Silent Meridian browser journey, physical-device, screen-reader or cross-browser qualification. Earlier reports are historical context, not substitute passes. Independent review and explicit approval are outstanding. **HOLD remains in force.**

## Final preservation check

Compared the remediation against the pre-edit review copy and initial status, reviewed the changed paths, and repeated `git status --short`, `git status --short -uall`, `git diff --check` and `git diff --cached --exit-code`. Every initially changed path remains present. No unrelated implementation, content or earlier report was replaced. Final branch and HEAD unchanged. The index is clean. The following inventory includes this report.

```text
 M src/App.tsx
 M src/components/SaveSessionGate.tsx
 M src/components/puzzle/Puzzle.css
 M src/components/puzzle/PuzzleBoard.tsx
 M src/components/puzzle/PuzzleTile.tsx
 M src/components/quest/QuestJournal.tsx
 M src/components/world/SanctuaryPanel.tsx
 M src/data/locations.ts
 M src/game/audioSynth.ts
 M src/game/quests/questData.ts
 M src/game/quests/questManager.ts
 M src/game/quests/questTypes.ts
 M src/game/sanctuary/SanctuaryInterior.tsx
 M src/game/sanctuary/sanctuaryLayout.ts
 M src/game/sanctuary/sanctuaryProgress.ts
 M src/game/save/saveManager.ts
 M src/game/save/saveSession.ts
 M src/game/story/campaignProgress.ts
 M src/game/story/storyData.ts
 M test-last-sanctuary-browser.mjs
 M test-last-sanctuary.mjs
 M test-multitab-save-integrity-browser.mjs
 M test-phase2.mjs
 M test-save-handoff-recovery-browser.mjs
?? BASIN_CONVERGENCE_IMPLEMENTATION_REPORT.md
?? CHAPTER_6_FINAL_PUBLICATION_REVIEW.md
?? CHAPTER_6_PUBLICATION_READINESS_AUDIT.md
?? CONVERGENCE_GALLERY_IMPLEMENTATION_REPORT.md
?? FOREST_BASIN_CAMPAIGN_COMPLETION_REPORT.md
?? SAVE_INTEGRITY_REMEDIATION_REPORT.md
?? public/tideline-notices.txt
?? src/game/ending/Camp.tsx
?? src/game/ending/Credits.tsx
?? src/game/ending/Ending.css
?? src/game/ending/EndingBook.tsx
?? src/game/ending/ending.ts
?? src/game/sanctuary/basin.ts
?? src/game/sanctuary/convergence.ts
?? test-basin-convergence.mjs
?? test-save-compatibility.mjs
```

24 modified tracked files, 16 untracked files and 0 staged files. All changes remain local. No staging, commit, push, merge, rebase, history rewrite, remote change or publication occurred.
