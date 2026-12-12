# Assets Weber Creative Workspace — D6 to D12

**Product status: Concept / In Development. No working version exists.** Nothing in this document claims a capability that has been built or tested.

Labels: **[Fact]** cited or verified · **[Estimate]** my reasoning, to be measured in the POC · **[Assumption]** needs confirmation.

---

## D6 — Product Requirements Document (MVP-scoped)

### Problem
Producing professional 3D, VFX and editing work today has three costs:
- expensive workstations
- expensive or complex software
- years of operator skill

Generative image and video tools avoid all three, but they return flattened pixels that can't be edited. The Workspace aims for the middle: **an agent operates real professional software on cloud machines and hands back an editable native project.**

### Target users (MVP)
1. **Small businesses and creators** who need a product visual or animation and cannot operate Blender.
2. **3D artists** who want repetitive setup (lighting rigs, turntables, packaging) automated, and who will take manual control.
3. **The Assets Weber production team itself.** Recommended first user: dogfooding on real client work is the fastest way to learn what the agent gets wrong.

### MVP scope (Phase 1, Blender only)

| ID | Requirement | Priority |
|---|---|---|
| F1 | Logged-in user (existing auth) opens `/workspace` and sees a project list | Must |
| F2 | Create project: name, instruction, asset upload (`.glb/.gltf/.fbx/.obj/.blend`, images up to the configured size) | Must |
| F3 | Start session: an isolated cloud machine boots Blender; the user sees a live stream in the browser | Must |
| F4 | Agent turns an instruction into a visible **plan** (list of steps); the user can approve or edit it before execution | Must |
| F5 | Agent runs steps through the Blender Python API. Each step shows status: pending, running, verified, failed | Must |
| F6 | Pause, Resume, Stop, **Take Control** (agent locks out; user's mouse and keyboard go to Blender), Hand Back | Must |
| F7 | Verification after each step: scene-state query and, where visual, a preview render inspected by the agent | Must |
| F8 | Save `.blend` with packed resources, a preview render/MP4 and a `manifest.json`; download as a zip | Must |
| F9 | Project files persist in the user's account after the session ends | Must |
| F10 | Idle auto-shutdown and per-user usage meter (minutes) | Must |
| F11 | Checkpoint (`.blend` version) after every successful step; restore any checkpoint | Should |
| F12 | Agent asks approval before destructive operations (delete objects, overwrite, clear scene) | Must |
| F13 | Templates: "Product turntable", "Studio packshot", "Logo reveal 3D" | Should (strongly recommended: raises success rate) |
| F14 | Software selection UI shows Blender only; others "under evaluation" | Must |
| F15 | Delete project and all assets | Must |

**Out of scope for the MVP:** other applications; multi-application pipelines; collaboration and sharing; mobile; billing integration (usage is metered and capped, payment is manual or invite-only); final high-sample Cycles renders longer than ~10 min (Phase 1.5 render workers).

### Non-functional requirements [targets, to validate]
- **Session start:** under 90 s with a warm image; under 4 min cold. [Estimate]
- **Stream latency:** under 150 ms glass-to-glass in-region. [Estimate, depends on region and TURN]
- **Reliability:** each step either verifies or reports a clear failure. The agent never reports "done" without a passing check.
- **Isolation:** one VM (or one GPU container with no shared filesystem) per session.

### Success metrics for the MVP exit
- ≥ 7 of 10 runs of the reference scenario (bottle product animation) finish with a `.blend` that opens in local Blender with **zero missing files**, plus a preview.
- 10/10 runs: Take Control and Hand Back work, and the session shuts down at idle timeout.
- Measured cost per completed task and per session-hour are recorded in D11.

### UI layout (`/workspace/:projectId`)
- **Centre:** streamed Blender (≈ 70 % width). Toolbar: Pause, Resume, Stop, Take Control.
- **Right:** agent conversation, instruction input, plan and step history with statuses and checkpoint restore.
- **Left (collapsible):** project explorer and asset upload.
- **Bottom drawer:** preview renders and outputs/downloads.
- **Visual language:** the same dark Assets Weber system, but a dense, tool-like layout. No marketing 3D scenes are loaded in the app.

---

## D7 — High-level architecture

```mermaid
flowchart LR
  subgraph A[A · Frontend]
    MKT[Marketing site<br/>existing Vite app]
    WSAPP[/workspace app<br/>separate Vite entry/]
  end
  subgraph B[B · Backend - existing Express + MongoDB]
    AUTH[Auth / JWT<br/>existing]
    PROJ[Workspace projects, assets,<br/>tasks, usage meter]
  end
  subgraph C[C · Agent layer - new service]
    ORCH[Agent orchestrator<br/>plan → act → verify]
    LLM[(LLM provider<br/>chosen by benchmark)]
  end
  subgraph D[D · Cloud execution - new]
    SM[Session manager<br/>start/stop/idle-kill]
    subgraph VM[Per-session GPU VM]
      BL[Blender GUI<br/>autoexec disabled]
      ADP[AW Blender adapter<br/>RPC add-on, typed tools]
      STR[WebRTC streamer<br/>e.g. Selkies]
    end
    RW[Render workers<br/>headless, batch - Phase 1.5]
  end
  subgraph F[F · Storage]
    OBJ[(Object storage<br/>assets, checkpoints, exports)]
  end
  WSAPP -->|HTTPS| AUTH
  WSAPP -->|HTTPS| PROJ
  WSAPP <-->|WebRTC + TURN| STR
  WSAPP <-->|WebSocket: chat, step events| ORCH
  PROJ --> SM
  ORCH --> LLM
  ORCH <-->|mTLS RPC| ADP
  ADP --> BL
  SM --> VM
  VM <--> OBJ
  RW <--> OBJ
```

Layer E (software integration) is the **adapter** inside each VM: one adapter per application, all exposing the same contract (`get_state`, `list_tools`, `call_tool`, `checkpoint`, `export_package`).

### Key decisions and options compared

| Decision | Options | Recommendation (MVP) | Why |
|---|---|---|---|
| Isolation unit | VM per session · GPU container per session on shared nodes · Kubernetes GPU pool | **VM per session** | Strongest isolation for running untrusted `.blend` files; simplest lifecycle; no GPU-sharing work. Move to containers on k8s when volume justifies it. |
| Streaming | Selkies (open source, WebRTC) · Amazon DCV · Kasm · Parsec · noVNC | **Selkies** for the POC; benchmark DCV | Selkies streams Linux GPU desktops or single apps to a browser with no client install ([Fact](https://github.com/selkies-project/selkies)). One source reports a single browser connection at a time [unverified], which is fine for single-user sessions but would block an observer view. Test it in S1. noVNC is too slow for 3D viewports. |
| Agent ↔ Blender | Typed tool API (bpy behind RPC) · free-form Python exec · UI automation | **Typed tools first**, a sandboxed `run_python` escape hatch that needs approval, **no** coordinate clicking | Deterministic and verifiable, as the brief requires. |
| Agent runtime language | Python · Node | **Python** service | Same language as `bpy`; mature LLM agent SDKs. The existing Express API stays the system of record. |
| LLM | Choose in Phase 0 by benchmark on 20 Blender tasks | Decide on measured success × cost | Don't pick on familiarity, per the brief. |
| Object storage | S3 · GCS · Cloudflare R2 | R2 or S3 | Egress cost matters for downloads. R2 advertises no egress fees ([Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/)); verify current terms. |
| Frontend separation | Route inside the existing App.jsx · separate Vite entry/app | **Separate entry** (`workspace.html` → `src/workspace/main.jsx`) sharing `api.js` and auth | Keeps marketing 3D bundles out of the app, and keeps the app out of `App.jsx`. |

### Agent loop (per instruction)
1. **Understand:** parse the instruction and inspect uploaded assets (format, size, bounding box, materials).
2. **Plan:** produce ordered steps. Each step has a tool, arguments and a **verification predicate**, for example "camera count = 1, animation frames 1–120 have keyframes on camera".
3. **Approval:** show the plan; the user approves or edits it.
4. **Act:** call one tool, then checkpoint.
5. **Verify:** query scene state, check the predicate, and for visual steps render a low-sample preview and run a vision check against the intent.
6. **Recover:** on failure, retry with a correction (max *n*), else restore the checkpoint and ask the user.
7. **Package:** pack resources, save `.blend`, write the manifest, render the preview MP4, upload.

---

## D8 — Creative software compatibility matrix

Legend: ✅ yes/known · ⚠️ partial, conditional or unverified · ❌ no/blocked · ❓ unknown, must ask vendor

| Question | Blender | DaVinci Resolve | Premiere Pro | After Effects | Houdini | Unreal Engine |
|---|---|---|---|---|---|---|
| Runs on Linux cloud GPU? | ✅ | ✅ Linux build exists | ❌ Windows/macOS only (needs Windows GPU VMs) | ❌ Windows/macOS only | ✅ | ✅ (Linux editor) |
| Scripting / automation API | ✅ Python `bpy`, full | ⚠️ Python/Lua API; **external scripting Studio-only**; reports that 21.1 moved Python scripting to Studio ([Puget](https://www.pugetsystems.com/?p=49790), [BMD forum](https://forum.blackmagicdesign.com/viewtopic.php?p=677825)) | ⚠️ UXP plugin API, GA since v25.6 ([Adobe changelog](https://developer.adobe.com/premiere-pro/uxp/changelog), [Adobe blog](https://blog.developer.adobe.com/en/publish/2025/12/uxp-arrives-in-premiere-a-new-era-for-plugin-development)); runs *inside* the app, needs a bridge | ⚠️ ExtendScript / scripting; `aerender` CLI for renders | ✅ HOM Python, `hython` headless | ✅ Python editor scripting |
| Agent can operate reliably? | ✅ High (API covers almost everything) | ⚠️ Timeline/media ops yes; effects and colour limited | ⚠️ Depends on UXP coverage; to test | ⚠️ Scripting covers comps and layers; effects deep-dive to test | ✅ High (procedural by nature) | ⚠️ Editor scripting good; level design quality is hard |
| Stream to browser? | ✅ | ✅ (heavy GPU) | ⚠️ Windows streaming (DCV/Parsec) | ⚠️ same | ✅ | ✅ (Pixel Streaming exists for *games*; editor streaming = desktop streaming) |
| Native editable save | ✅ `.blend` + pack resources | ✅ `.drp` export | ✅ `.prproj` (+ Project Manager collect) | ✅ `.aep` (+ Collect Files) | ✅ `.hip` (`.hiplc`/`.hipnc` by licence tier) | ✅ `.uproject` folder |
| Dependencies | NVIDIA driver; Python bundled | NVIDIA/CUDA, specific Linux distro, Studio key | Windows + GPU, Adobe account sign-in | Windows + GPU, Adobe sign-in | Licence server | Large install, shader compile cache |
| Licensing for hosted multi-user service | ✅ GPL, free to run for any purpose ([blender.org](https://www.blender.org/about/license/)) | ❓ Ask Blackmagic about Studio licences on hosted machines | ❌ **Terms prohibit hosting/streaming and remote third-party access unless permitted** ([Adobe Software Additional Terms](https://wwwimages2.adobe.com/content/dam/cc/en/legal/servicetou/Software-Additional-Terms_en_US_20210531.pdf)); BYOL also ❓ | ❌ Same as Premiere | ⚠️ Cloud use of own licences supported ([SideFX cloud FAQ](https://www.sidefx.com/faq/question/cloud)); Engine licences for farm batch ([SideFX](https://www.sidefx.com/faq/question/rendering-with-engine-licenses)); **Indie not allowed on cloud servers** ([SideFX Indie](https://sidefx.com/Support/licensing/indie)); offering to the public ❓ | ❓ EULA defines cloud features and restricts distributing Engine Tools ([Unreal EULA](https://www.unrealengine.com/eula/unrealengine), [change log](https://www.unrealengine.com/eula-change-log/unreal)); ask Epic |
| Approx. infra cost per session-hour [Estimate] | $0.75–1.50 (D11) | $1.50–3.00 (larger GPU) + Studio licence | $1.50–3.00 Windows GPU + Adobe licence ❓ | same | $1.00–2.00 + licence | $1.50–3.00 |
| **Verdict** | **Phase 1** | Phase 2 candidate **only after** written confirmation from Blackmagic | **Blocked** pending Adobe agreement; explore BYOL legally first | **Blocked** pending Adobe | Phase 3, licence talks with SideFX | Phase 3, licence talks with Epic |

**Open-source alternatives** for Phase 2 video editing, if commercial licences are blocked: Kdenlive (MLT-based, scriptable project XML), Shotcut (MLT), Natron (compositing, Python), and FFmpeg for headless operations. They are less familiar to professionals, but they are legally hostable. [Assumption: needs per-project licence check (GPL/LGPL).]

---

## D9 — First MVP proof-of-concept plan (Blender)

**Team:** 1–2 engineers. **Duration:** ~9 weeks. [Estimate] **Budget cap:** ~$300/month cloud plus LLM usage (D11, Q9).

| Week | Spike / milestone | Deliverable | Exit check |
|---|---|---|---|
| 0 | Licensing and provider decisions | Cloud provider chosen (Q10); Blender LTS version pinned | Founder sign-off |
| 1–2 | **S1: Streamed Blender** | GPU VM image (Ubuntu, NVIDIA driver, Blender, Selkies, coturn); script to start and stop | Blender viewport usable in Chrome; latency, start time and cost/hour measured |
| 2–3 | **S2: Blender adapter** | Add-on running an RPC server on Blender's main thread (`bpy.app.timers`), about 15 typed tools: import, transform, add/assign material, add light rig, add camera, keyframe, set frame range, render preview, query scene, checkpoint, pack and save | A scripted CLI run builds the turntable without the LLM |
| 3–4 | **S3: Agent loop** | Python orchestrator: plan → act → verify → recover, with a step event stream | 20-task benchmark; pick the LLM on success rate × cost |
| 5–7 | **Workspace app v0** | Separate Vite entry `/workspace`; reuses JWT auth; projects and assets in MongoDB plus object storage; session start/stop; stream embed; chat, plan and step history; Pause, Stop, Take Control; download zip | End-to-end flow from the brief works for one user |
| 8 | **Hardening** | Idle timeout (e.g. 10 min without input or agent activity), hard session cap (e.g. 2 h), per-user minute quota, autosave and checkpoint restore, Blender crash restart from last checkpoint, `--disable-autoexec` enforced | Kill Blender mid-task: the session recovers to the last checkpoint |
| 9 | **Exit test** | 10 runs of the reference "bottle" scenario on 3 different input models; report | MVP success metrics (D6) met, or a documented gap list |

### Reference scenario acceptance (from the brief)
"Create a realistic 3D product animation of this uploaded bottle…" passes when:
- the `.blend` opens in local Blender with no missing textures;
- it contains ≥ 1 camera with animated motion over the agreed frame range;
- it has a 3-point (or HDRI plus fill) light setup;
- PBR materials are assigned;
- a preview MP4 is present;
- `manifest.json` lists all files;
- the step history shows verification passes for each step.

### Explicitly not promised
Photoreal quality on arbitrary models, or arbitrary "do anything in Blender" instructions. The MVP proves the **architecture**. Template-guided tasks are the realistic first product.

---

## D10 — Security and licensing considerations

### Security
| Threat | Control |
|---|---|
| Malicious `.blend` with embedded Python (auto-run scripts) | Start Blender with `--disable-autoexec`; disable "Auto Run Python Scripts" in a locked preferences file; validate uploads by extension and magic bytes |
| One user reaching another's data | One VM per session; per-session short-lived storage credentials scoped to `users/{uid}/projects/{pid}/`; no shared disks; VM destroyed (not stopped) at end |
| Session hijack of the stream | Stream behind an auth proxy; one-time signed session token; TURN credentials short-lived; WebRTC is DTLS/SRTP-encrypted by default |
| Agent executing harmful code | Typed tools by default; `run_python` only with user approval, logged, and run inside the already-isolated VM with no secrets and egress restricted to object storage and the orchestrator |
| Prompt injection via uploaded files (text in images or names) | Treat asset content as data; the agent cannot call tools outside the adapter; destructive tools need approval |
| Secrets on the VM | None. The VM pulls a signed manifest; LLM keys stay in the orchestrator, not the VM |
| Cost abuse | Per-user quotas, rate limits on session start, verified email required (existing OTP flow) |
| Data at rest | Object-storage server-side encryption; MongoDB access via the existing server only |
| Deletion | "Delete project" removes DB rows and object-storage prefixes and lists the deleted items. Checkpoints included. Backups age out within a stated window (put this in the privacy policy) |
| Audit | Every tool call, approval and takeover is logged per project (visible to the user as history) |

### Licensing rules (binding for the team)
1. **Blender:** GPL. Hosting and running it for users is permitted ([blender.org/about/license](https://www.blender.org/about/license/)). Our own add-on that imports `bpy` should be treated as GPL if distributed; it does not need distributing if it only runs on our servers. Get a lawyer's view before selling the add-on separately.
2. **Adobe (Premiere Pro, After Effects): do not host.** The terms say users must not "host or stream the Software" or "allow third parties to access the Software remotely" unless permitted ([source](https://wwwimages2.adobe.com/content/dam/cc/en/legal/servicetou/Software-Additional-Terms_en_US_20210531.pdf); this is the 2021 version, so check the current product-specific terms). Bring-your-own-licence on our VMs is **also unconfirmed**. Next step: written question to Adobe partner/licensing.
3. **DaVinci Resolve:** the scripting the agent needs appears to require Studio ([Puget](https://www.pugetsystems.com/?p=49790)). Hosted multi-user use needs Blackmagic's written OK.
4. **Houdini:** cloud use of licences you own is supported ([SideFX cloud FAQ](https://www.sidefx.com/faq/question/cloud)); Indie licences cannot be used on cloud servers ([SideFX](https://sidefx.com/Support/licensing/indie)). Offering Houdini to the public as a service needs SideFX's written OK.
5. **Unreal Engine:** the EULA defines cloud-feature use and restricts distributing Engine Tools ([EULA](https://www.unrealengine.com/eula/unrealengine)). Hosting the editor for the public needs Epic's written OK.
6. **Fonts and stock assets:** only ship fonts and HDRIs with redistribution rights (for example Poly Haven, CC0) in templates. The manifest records each asset's licence.
7. **Website rule:** no vendor logos or "supports X" claims until rules 2–5 are resolved in writing.

*These are findings from public documents, not legal advice. Confirm with a lawyer before launch.*

---

## D11 — Infrastructure cost model

### Unit prices [Fact unless marked; verify on the provider's official page before budgeting]
| Item | Price | Source |
|---|---|---|
| AWS g4dn.xlarge (NVIDIA T4, 4 vCPU, 16 GiB) on-demand, us-east-1 | $0.526 / h | [doit.com](https://www.doit.com/compute/spot/us-east-1/g4dn.xlarge) |
| AWS g5.xlarge (NVIDIA A10G, 4 vCPU, 16 GiB) on-demand, us-east-1 | $1.006 / h | [doit.com](https://www.doit.com/compute/spot/us-east-1/g5.xlarge), [Vantage](https://instances.vantage.sh/aws/ec2/g5.xlarge?region=us-east-1) |
| g5.xlarge spot (variable) | ≈ $0.14 / h equivalent (≈ $101/month) | [Holori](https://calculator.holori.com/aws/ec2/g5.xlarge/us-east-1) |
| Internet egress, object storage, block storage | **[Estimate]** ~$0.09/GB egress, ~$0.02/GB-month object, ~$0.08/GB-month block | Not verified in this pass; confirm on AWS pricing pages |
| LLM tokens | **Measured in S3** (benchmark) | Choose the model by success rate × cost |

Prices are for us-east-1. An Indian region (`ap-south-1`) will differ; it may be needed for latency to Indian users. [Assumption]

### Per session-hour [Estimate]
| Line | g4dn.xlarge (T4) | g5.xlarge (A10G) | Notes |
|---|---|---|---|
| GPU VM | $0.53 | $1.01 | on-demand |
| Stream egress (≈ 5 Mbps 1080p ≈ 2.25 GB/h × $0.09) | $0.20 | $0.20 | lower with AV1/H.265, or a provider with cheap egress |
| Root and scratch disk (100 GB, prorated) | $0.01 | $0.01 | |
| Boot/idle overhead (+20 %) | $0.11 | $0.21 | cold start, idle until timeout |
| Orchestrator, TURN, control plane (amortised) | $0.05 | $0.05 | small always-on instance |
| **Subtotal excl. LLM** | **≈ $0.90** | **≈ $1.48** | |
| LLM tokens per task | measure | measure | likely the largest variable cost |

### POC monthly budget [Estimate]
- About 80 GPU hours of development and testing on g4dn: ~$70.
- Always-on small control-plane instance and TURN: ~$30.
- Storage: < $10.
- LLM benchmark runs: cap at $100.
- **Total ≈ $210, cap $300.**

### Pricing implication
At ~$0.90–1.50/h plus LLM, a free tier is dangerous. Sell **prepaid minutes or credits** with a hard cap. Bill per minute of active session. Idle timeout is mandatory, not optional.

---

## D12 — Prioritised implementation roadmap

### Track W: Website (after founder alignment)

| Stage | Scope | Depends on | Estimate |
|---|---|---|---|
| W0 | Install Node 22; baseline build, lint, Lighthouse and screenshots; route test script | none | 0.5–1 day |
| W1 | Route table, new routes, `/login`, Solutions dropdown and mobile accordion; footer columns | Q1, Q2, Q7, Q8 | 3–4 days |
| W2 | Homepage: hero copy, What We Do, copy updates in sections 4–5, shared `products.js` with statuses, About block, Final CTA; move CodeToApp | Q4, Q5; D3 option A/B | 4–6 days |
| W3 | `/software-solutions`, `/hardware-technology`, `/creative-technology` | Q3 for hardware content | 5–7 days |
| W4 | Products filter and status; Work case studies (PortfolioManager fields, `/work/:slug`); Industries trim; About sections (data-driven); Academy course-detail fields | Founder content | 6–9 days |
| W5 | `/start-project` form plus inquiry backend fields, attachments and CRM columns; fix silent-failure bug | Q6 | 3–4 days |
| W6 | Legal pages (founder-supplied text); cleanup commit (dead files, `VIDEO_FILE_META`) | Legal text, Q12 | 1–2 days |
| Optional | URLs for portal, profile and team; mentorship booking UI | Mentorship packages | 3–5 days |

Each stage ends with the D5 checklist and a report: changed files, what was verified, what wasn't.

### Track C: Creative Workspace
| Phase | Gate to start | Gate to finish |
|---|---|---|
| 0: Feasibility (this doc, plus vendor emails to Adobe, Blackmagic, SideFX and Epic; cloud and LLM choice) | Founder approval of D6–D11 | Provider chosen, budget cap set |
| 1: Blender MVP (D9, ~9 weeks) | Phase 0 done | D6 success metrics met in the exit test |
| 1.5: Private beta with Assets Weber team and ≤ 10 invited users; headless render workers | Phase 1 exit | Measured cost per task and success rate; status may move to **Beta** only now |
| 2: Video editing | **Written licence answers.** If Adobe or Blackmagic say no, evaluate Kdenlive/MLT and FFmpeg instead | Each workflow validated individually |
| 3–4: Advanced and multi-application | Phase 2 in production with paying users and licence agreements | none |

Tracks W and C can run in parallel with separate people. They touch different code (marketing `App.jsx` versus a new `src/workspace/` entry and new services).

### Recommended order if only one engineer
W0 → W1 → W2 → W5 (conversion matters most) → W3 → W4 → W6 → then Creative Workspace Phase 0/1.
