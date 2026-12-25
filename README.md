# CampusConnect AI

**Cosmo Hacks 2026 · College / University · Tech for Student & Community Life**

Read a campus notice, verify the source, and turn it into a calendar entry. This fictional Oakbridge campus demo combines deadline planning, bilingual help and simulated student services. The default experience needs no account or provider credentials.

![CampusConnect dashboard](screenshots/desktop.png)

[Action Center](screenshots/action-center.png) · [Mobile](screenshots/mobile.png) · [Dark mode](screenshots/dark.png) · [Architecture](docs/ARCHITECTURE.md) · [Testing](docs/TESTING.md) · [Submission checklist](docs/CHECKLIST.md)

## Start in one command

Use Node.js 24 and a recent Chrome browser. Run from the repository root.

```sh
node server.mjs
```

Open [the local app](http://[::1]:3000/). No dependency installation is required to run it. Stop with Ctrl+C. Restart after editing static assets because they are cached by the Node process. Set HOST to 127.0.0.1 if your system lacks IPv6, then visit http://127.0.0.1:3000/. To match the development preview in PowerShell, set an alternative port before starting.

```powershell
$env:PORT = "48923"
node server.mjs
```

## Judge walkthrough

1. Open Notice Reader. Paste the fictional notice below or print it to a text PDF and select that file. Review the source sentence numbers. Use a future date if rehearsing after the sample deadline.
2. Save the application deadline. Open Action Center, add a reminder, mark a task done, and export an all-day calendar file.
3. Ask “Library hours?”, then “Where?” and “बस कब चलती है?” Try an unknown question.
4. Report lost black earbuds near the library and inspect the match explanation. Try a demo claim using a fictional distinguishing detail.
5. Describe an internet outage in Complaints. Review the suggested IT department and formal draft. Submit locally and simulate progress.
6. In Scholarship Finder, try 70% marks, ₹100,000 annual family income and an application cutoff of 15 January 2027. Reset to see all sample awards.

> Oakbridge winter research workshop. Only undergraduate students are eligible. Submit the form by 17 January 2027. Bring your campus ID to Room 5 on 20 January 2027.

## Features and limits

| Feature | Behavior and boundaries |
|---|---|
| Dashboard | Campus notices, event details, quick actions, search with Ctrl/Cmd+K, keyboard navigation and persistent dark mode. All campus dates and relative timestamps are fixtures. |
| Action Center | Academic and hostel deadlines, award dates, saved sentences, personal reminders and pending reports. Local ordering prioritizes upcoming tasks. Optional Gemini ranking uses category and days remaining. Calendar downloads include personal text. No automatic alerts or device sync. |
| Reader | Local PDF.js extraction for text PDFs up to 5 MB, 12 pages and 10,000 characters. No OCR. Review text before submitting. Local rules recognize common English and Hindi dates, likely deadlines, urgency, eligibility, places and instructions. Numeric dates use day/month/year. Invalid or incomplete dates cannot be saved. Extraction is heuristic. Verify the source. |
| Assistant | English and Hindi responses drawn from a small sample catalog. Short follow-ups reuse a source index. No web retrieval. Unknown questions can receive a limited or irrelevant result. |
| Lost & Found | Opposite-type keyword matching, shared-term explanations, search and filters, pending claims and simulated returns. No owner contact or ownership verification. |
| Complaints | Keyword routing, priority, editable category and template draft. Manual simulation from submitted to resolved. No real college receives anything. No emergency service. |
| Scholarships | Fictional awards only. Optional degree, percentage, income and application cutoff filters. A match only checks supplied criteria. No verified real awards, application or official decision. |

## Optional Gemini configuration

1. Use an authorized Google account in [Google AI Studio](https://aistudio.google.com/apikey). Choose a project **without billing**. Confirm [free-tier availability](https://ai.google.dev/gemini-api/docs/pricing) in your region for the chosen model. If payment, billing or an upgrade is requested, stop and leave the app in demo mode.
2. Create a Gemini API key, restrict it to the intended API where possible, and enter it privately in an ignored file named `.env` beside `server.mjs`. Use one line beginning with `GEMINI_API_KEY=` followed by the key. Keep it out of HTML, client JavaScript, screenshots, Git and chat.
3. Run `node --env-file=.env server.mjs`. On a host, use the platform's secret settings instead. The old optional OpenAI configuration has been replaced with Gemini.
4. Ask about the library, opt in to a Gemini notice summary with the fictional sample, and try **Prioritize with Gemini**. Check the result label for each action. A configured key alone does not prove live access. Remove the variable and restart to return to demo mode.

| Variable | Default | Purpose |
|---|---|---|
| HOST | ::1 | Local listener. Use 0.0.0.0 on the hosted service |
| PORT | 3000 | Hosting platform port or local override |
| GEMINI_API_KEY | unset | Optional secret, read server-side only |
| GEMINI_MODEL | gemini-3.1-flash-lite | Optional compatible model identifier |

The server uses the [Gemini generateContent API](https://ai.google.dev/api/generate-content). Gemini returns indices for approved catalog records, original notice sentences or proposed actions. The app builds an extractive summary or recommendation using those selections. Fallback uses local logic. Live assistant questions and opt-in notice text can reach Google. Use fictional details only. PDFs stay on the device. No live AI result was verified during this development run.

## Local data and security

Browser localStorage key `campus-v1` retains listings, claim status, complaints, reminders, completed IDs, notification state and theme. New claim proof text is discarded. Chat and unsaved notices stay in memory. Clear site data to reset. Storage is unencrypted and visible to anyone sharing the browser profile. This is a single-browser prototype with no authenticated multi-user database. Basic checks reject common private-data patterns but cannot recognize all sensitive information.

## Tests

```sh
node --test --test-isolation=none core.test.mjs smart.test.mjs
```

For the end-to-end suite, install Chrome and the pinned development dependencies with npm. The browser suite uses isolated temporary servers, does not require a provider key and regenerates the screenshot files.

```sh
npm install --ignore-scripts
node browser-check.mjs
```

See the [test report](docs/TESTING.md) for executed checks and gaps.

## Public GitHub and free hosting

1. Review the project, third-party license and [eligibility checklist](docs/CHECKLIST.md). Check `git status --short -uall` and confirm no local secrets or private files will be published.
2. Sign into GitHub and create an empty public repository named CampusConnect-AI. Publish the reviewed files with GitHub Desktop or use the following commands from this folder, replacing YOUR_ACCOUNT. Use your own authenticated Git session. Do not add an access token to the URL.

```sh
git add .gitignore README.md package.json render.yaml server.mjs public docs screenshots core.test.mjs smart.test.mjs browser-check.mjs
git diff --cached --stat
git commit -m "Prepare CampusConnect AI for Cosmo Hacks"
git branch -M main
git remote add origin https://github.com/YOUR_ACCOUNT/CampusConnect-AI.git
git push -u origin main
```

3. In [Render](https://render.com/docs/free), connect that repository using the included `render.yaml` Blueprint or create a Node web service manually. Choose **Free**, Node 24, build command `node --check server.mjs`, start command `node server.mjs`, HOST set to 0.0.0.0 and the platform's PORT. Do not enable paid features. Leave the public demo key unset unless you have reviewed provider terms, quota and access controls.
4. Check the HTTPS URL, `/api/mode`, a question, PDF import and refresh persistence. Free services can sleep after 15 minutes without traffic. Open the demo before presenting. Static-only GitHub Pages cannot serve the API. Hosting is optional for local evaluation.

## Credits and submission

OpenAI ChatGPT / Codex assisted with the prototype and upgrade, including code, original inline icons and campus SVG, sample content, test automation, debugging and documentation. Gemini is an optional runtime provider. [Mozilla PDF.js](https://github.com/mozilla/pdf.js) 6.5.438 is bundled as two unmodified distribution modules under the [Apache 2.0 license](public/vendor/LICENSE). Playwright Core and axe-core are development tools. Prettier was used for formatting.

[Devpost draft and disclosure](docs/DEVPOST.md) · [Recording script](docs/DEMO.md) · [Readiness checklist](docs/CHECKLIST.md). No public repository, hosted URL or submission is claimed.

