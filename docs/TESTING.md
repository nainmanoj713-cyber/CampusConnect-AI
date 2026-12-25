# Verification report · 24 December 2026

[Live demo](https://nainmanoj713-cyber.github.io/CampusConnect-AI/) · [Public source](https://github.com/nainmanoj713-cyber/CampusConnect-AI) · [Watch the 2:40 walkthrough](https://nainmanoj713-cyber.github.io/CampusConnect-AI/CampusConnect-AI-Demo.mp4)

Windows, Node 24.24.0, installed Google Chrome via Playwright Core 1.66.1, axe-core 4.14.1. Tests used ephemeral loopback servers, isolated browser contexts, fictional data and simulated model responses. No external model requests or paid services were used.

## Commands executed

```sh
node --test --test-isolation=none core.test.mjs smart.test.mjs
node browser-check.mjs
```

The final unit and HTTP run reported **19 passed, 0 failed**. The final Chrome script exited successfully. The script regenerates four PNG screenshots. Run it from the project root after installing development dependencies.

| Area | What was exercised | Outcome |
|---|---|---|
| Notices | English action selection, Hindi dates, urgency, eligibility, venue, instructions, numeric date order, invalid calendar date, no year, empty input | Passed |
| PDF | Chrome-generated text PDF, input review, deadline extraction and save, invalid non-PDF bytes carrying a PDF filename | Passed |
| Assistant | English library hours, location follow-up, Hindi bus question, unsupported query, sample references | Passed |
| Provider | Mock request header, index validation, provider failure, short 429 then retry, timeout twice, global request budget, invalid payloads, plan cache | Passed |
| Gemini UI | Mock source selection for answer, opt-in notice summary and action prioritization | Passed |
| Lost & Found | Report, keyword and type search, match explanation, rejected email, claim, reload, simulated return and status filter | Passed |
| Complaints | Category suggestion, routing, priority logic, draft, submission, review, reload and resolution | Passed |
| Scholarships | Degree and income thresholds, marks, deadline filter, match reasons, empty state and reset | Passed |
| Action Center | Saved deadline, reminder creation, reload, done, undo, removal, calendar download, completed entry exclusion and line escaping | Passed |
| Navigation | Search shortcut, empty search, Escape dismissal, notifications, event detail, mobile menu focus return and persisted theme | Passed |
| Layout | All nine routes at 320, 390 and 768 CSS pixels checked for horizontal overflow. Desktop 1440 screenshots and navigation were exercised | Passed |
| Accessibility | axe WCAG 2 A/AA and 2.1 A/AA tags on nine light desktop and nine dark mobile views, plus visible button names and keyboard checks | No violations reported by those scans |
| Security | HTML-like notice rendered as text, header checks, static file allowlist, rejected private inputs, 400/413/415 handling and hidden server secret in mocked response | Passed |
| Slower response | Artificial 800 ms delay on the mode endpoint while using the local notice reader | Passed |
| Console | Page exceptions and console errors monitored on the primary Chrome test page | None recorded in final run |

Earlier runs exposed a missing favicon, Escape being consumed by a search input, contrast issues and visible-label mismatches. The app was corrected. Some test selectors initially targeted hidden options or labels and were narrowed to the intended result. The old unknown-answer assertion was updated to check the revised acknowledgement. Both suites were rerun.

## Measurements

The final browser run reported **454.7 ms** for the first local navigation from the browser navigation timing entry. The test injected axe-core before page scripts. This single observation includes test overhead and is not a production benchmark.

Seven initial app assets totaled **75,574 bytes** before compression and **26,499 bytes** using Node gzip per file. This excludes headers, the mode endpoint and test instrumentation. The two PDF.js modules total **1,746,199 bytes** raw and **517,200 bytes** gzipped. They load on PDF use. The app stores static assets in process memory and permits one day of browser caching for vendored modules. Start a new server process after editing source files.

## Boundaries

No authorized Gemini key was present. Model quality, account permissions and actual quota behavior were not tested. The initial search did not find an emulator. See the subsequent [Android report](ANDROID.md) and [final release results](RELEASE.md). Browser viewport testing does not establish native device compatibility. No Safari, Firefox, physical device, manual screen reader, production load, independent security audit, real account, deployment or calendar client import test was performed. The PDF tests do not establish support for arbitrary PDFs, encrypted files, scans or unusual fonts. A delayed endpoint is not a complete network-throttling study.
