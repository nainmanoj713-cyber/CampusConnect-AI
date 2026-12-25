# Release verification · December 25, 2026

[Live demo](https://nainmanoj713-cyber.github.io/CampusConnect-AI/) · [Public source](https://github.com/nainmanoj713-cyber/CampusConnect-AI) · [Watch the 2:40 walkthrough](https://nainmanoj713-cyber.github.io/CampusConnect-AI/CampusConnect-AI-Demo.mp4)

## Development history

The December 24 development session started with an empty project apart from Git metadata. The first iteration created a Node and browser-module prototype with nine tests. The next iteration kept the UI and storage, added Gemini source selection, PDF import and action planning, and expanded verification to 19 tests. These dates derive from the development session and local reports. Git history starts December 25 with publication commit 2c7b6a5. Commit 53c718b addresses the Android PDF failure. No earlier commits were manufactured. The owner must verify team eligibility and contributions.

## Final checks

- The public repository returned private=false without authentication. GitHub Pages reported HTTPS enforcement, and the deployed entry point returned HTTP 200. The public demo runs without a server key. GitHub Pages does not run the Gemini API. Use Node for live testing.
- All 19 Node tests passed on the final source. Both the local and HTTPS Chrome suites exited successfully after confirming the updated PDF asset paths. Run node browser-check.mjs locally. Set CAMPUS_TEST_URL to the live demo URL without its trailing slash for production checks.
- Chrome exercised dashboard navigation, search, notices, events, keyboard dismissal, assistant answers and follow-up, PDF import, invalid files, saved dates, calendar download, reports, matching, claim validation, persistence, complaint routing and scholarship filtering. Desktop and phone accessibility scans covered nine routes each with no reported violations. Layout checks covered 320, 390 and 768 CSS pixels in addition to a 1440 desktop. The primary page recorded no console or page errors during the passing runs.
- The local suite includes a delayed mode endpoint. Provider checks use a mock Node endpoint, including when the suite starts on Pages. No live Gemini key or paid requests were used. See the separate [Android evidence](ANDROID.md).
- One final navigation observation was 1506.5 ms on Pages and 693.7 ms locally with test instrumentation. Initial asset files measured 77,445 bytes before compression and 26,800 bytes with per-file Node gzip. Optional PDF modules measured 1,865,360 bytes raw and 553,523 bytes gzipped. These are file measurements, not actual CDN transfer totals.
- Reviewed the publication manifest, user input rendering, API boundaries, ignored files, provider failures and claim proof handling. The public site contains public assets and the demo movie only. No server credential is embedded. Local browser data is unencrypted and shared by that browser origin. Use fictional inputs only. This is not an independent security certification.
- The MP4 contains timed browser captures of actual interactions with the public demo, transitions, synthetic English narration and open captions. The mobile montage is a viewport demonstration. The Android screenshots are separate. FFprobe reported H.264, 1440 × 900, 160 seconds and AAC audio. The walkthrough was produced before the Android compatibility patch. No live model use is depicted.

## Hand-off

Keep the website on the public-only gh-pages branch. When republishing, include the MP4 alongside the contents of public and preserve .nojekyll. Keep the Node service on main. Do not copy environment files to either branch. No Devpost submission has been made.
