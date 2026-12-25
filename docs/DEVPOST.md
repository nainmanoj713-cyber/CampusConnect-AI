# CampusConnect AI

[Live demo](https://nainmanoj713-cyber.github.io/CampusConnect-AI/) · [Public source](https://github.com/nainmanoj713-cyber/CampusConnect-AI) · [Watch the 2:40 walkthrough](https://nainmanoj713-cyber.github.io/CampusConnect-AI/CampusConnect-AI-Demo.mp4)

**College / University · Tech for Student & Community Life**

Turn a campus circular into a plan you can check, save and take with you.

## Inspiration

A student sees an exam notice in a group chat, a hostel update on a board and a scholarship link in a separate portal. The hard part is keeping track of what each announcement requires. We wanted to connect reading a notice with taking the next step.

## What it does

CampusConnect AI turns pasted text or a text PDF into a short list of source sentences, possible deadlines and instructions. Students can check the original wording, save dates in the Action Center and export a calendar file. The same view brings together academic deadlines, fictional scholarships, personal reminders and open requests.

A student can ask about campus life in English or Hindi, see the sample source, and ask a short follow-up. Lost & Found explains potential matches through shared details. The complaint tool suggests a route and priority, then previews a formal draft. Both workflows are private simulations on one device. Nothing reaches a college.

## How it works

The browser handles extraction, date checks and local state. PDF.js reads the document locally. A Node.js server can ask Gemini to select evidence and prioritize actions. Only valid selections are rendered from the supplied records. For the demo, local rules and bilingual records work without credentials. The Gemini integration was tested with mock responses. Live provider behavior still needs verification.

## Challenge and lesson

A date mentioned in a circular could be the event date, the submission deadline or an impossible date. The reader separates dates from likely deadlines, shows the sentence that triggered each result and blocks saving incomplete or invalid dates. We learned why a student needs to see where a suggestion came from.

## What comes next

Test with students using consented examples, improve multilingual date interpretation, add support for scanned notices and evaluate authorized campus data feeds. No usage or impact statistics have been measured.

## AI disclosure

OpenAI ChatGPT / Codex substantially assisted both the initial prototype and this iteration, including interface design, code generation, the original SVG illustration, sample records, tests, debugging and documentation. Gemini is an optional runtime integration. Its role is constrained evidence selection and task ranking. The demonstration defaults to rules and fictional information. PDF.js handles text extraction. The team must review the implementation and be able to explain all submitted work.

The walkthrough uses browser captures, Microsoft Zira synthetic narration, and FFmpeg editing. Before copying to Devpost, add the actual team names, individual contributions, public repository and accessible video in the corresponding fields. Update the live-test statement only if a live test has actually been completed.
