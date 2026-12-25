# Android Emulator test report · December 25, 2026

[Live demo](https://nainmanoj713-cyber.github.io/CampusConnect-AI/) · [Public source](https://github.com/nainmanoj713-cyber/CampusConnect-AI) · [Watch the 2:40 walkthrough](https://nainmanoj713-cyber.github.io/CampusConnect-AI/CampusConnect-AI-Demo.mp4)

## Environment

A fresh Campus35 AVD ran Android 15 (API 35), Google Play x86_64 system image, on Windows with WHPX acceleration and Android Emulator 37.3.10.0. Chrome 124.0.6367.219 loaded the HTTPS deployment. Screen resolution was 720 × 1560 at 280 dpi with a 412 CSS pixel viewport. The installed standalone SDK was copied to an isolated D: directory. No Android Studio IDE was needed. No existing project device data was reused.

## Method and evidence

These are actual Android screen captures from ADB. Testing combined emulator taps and swipes, the native file picker, Chrome DevTools Protocol interaction, direct form entry and page-state assertions. Desktop viewport tests are recorded separately. These checks do not establish physical-device or TalkBack compatibility.

| Scenario | Result and screenshot |
|---|---|
| Public dashboard | [Light theme](../screenshots/android-dashboard.png) loaded with the Demo Mode label. |
| Navigation | Tapped the [drawer](../screenshots/android-navigation.png), selected Scholarship Finder and swiped through the results. |
| PDF import | Selected Workshop.pdf from Android Files. [Reader](../screenshots/android-reader.png) extracted January 17 as the deadline and January 20 as the workshop date. |
| Action Center | [Saved deadline](../screenshots/android-saved.png) appeared on the timeline. [Dark mode](../screenshots/android-center.png) showed a pending complaint. |
| Assistant | [English and Hindi](../screenshots/android-assistant.png) returned library hours and the shuttle schedule with sample sources. |
| Lost and Found | A black earbud report surfaced [matching details](../screenshots/android-match.png). A demo [claim](../screenshots/android-claim.png) reached pending verification. |
| Complaints | The [keyboard and draft](../screenshots/android-keyboard.png) were visible and the IT Help Desk [ticket](../screenshots/android-complaint.png) moved to In review. |
| Scholarship Finder | [Numeric keyboard and eligibility](../screenshots/android-awards.png) checked with 70 percent and 100000 income. |
| Export | Android Download contained campus-demo.ics. The file began with a VCALENDAR header and included VEVENT. No external calendar import was attempted. |

## Issues and retest

Initial boots hit Windows memory limits. A reduced-memory run reached Chrome but was unstable. The fresh device was restarted after memory became available. Overlapping automation runs interfered with a claim and the file upload. Those actions were repeated separately. Direct file injection was not reliable, so the final test used the native Android picker.

The first public build used a PDF.js build requiring Promise.try, absent in Chrome 124. The compatibility distribution and a bounded document-loading step fixed the failure. The reader and saved date screenshots come from the corrected deployment. Other checks also used the earlier public build before the PDF-only fix. The full desktop and mobile viewport suite was repeated on the corrected site.
