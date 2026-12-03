# Task Starter — Rule Library (English, data-grounded)

> Author: Growth Director | Used by: winki.win Free Tools "Task Starter" front-end rule engine | Built: 2026-11-30 | Source data: Reddit demand map, 132 subreddits, 3 years (2023-11 ~ 2026-11), L2 filtered pool = 144,955 posts
>
> **Engine-facing data lives in `src/utils/tools/task-starter/rules.ts`.** This file is the tone/provenance master: edit copy here first, then mirror into `rules.ts`.

---

## 1. How this library was built (provenance & coverage)

Method: L2 filtered posts were intersected with avoidance/procrastination markers (`procrastinating`, `putting off`, `can't bring myself`, `dreading`, `haven't started`, `been meaning to`, `task paralysis`, `keep avoiding`) and then bucketed by task domain. Intersection counts:

| Domain              | Posts | Domain                            | Posts |
| ------------------- | ----- | --------------------------------- | ----- |
| Study / exam prep   | 220   | Language learning (Duolingo/Anki) | 14    |
| Cleaning & chores   | 51    | Thesis / dissertation             | 14    |
| Writing             | 54    | Dishes                            | 14    |
| Workout / gym       | 32    | Taxes                             | 12    |
| Laundry             | 11    | Journaling / bullet journal       | 10    |
| Phone calls         | 8     | Meditation                        | 6     |
| Side projects       | 5     | Appointments (dentist/doctor)     | 5     |
| Meal prep / cooking | 4     | Budgeting                         | 3     |
| Moving / packing    | 2     | Job applications / resume         | 2     |
| Car / DMV / errands | 2     | Email / inbox                     | 1+    |

Selected authentic anchors used for tone calibration (subreddit only, no usernames):

- "Tired of productivity apps that don't help with the hardest part: **actually starting**." (intensity-5 pain, r/GetDisciplined cluster)
- "My brain goes 'okay, open the book' → 'but what if I forget everything' → 'I should re-watch…'" (panic spiral, r/GetStudying)
- "Can't even force myself creating resume — **Perfectionism**." (r/ADHD_Programmers)
- "Haven't been to the dentist in idk how long and I'm honestly **dreading it**… concerned that the outlook will not be good at all." (r/ADHD)
- "I wrote my senior thesis in 72 hours… I had a year. **I made plans, I had charts.**" (r/StudyTips — planning as procrastination)
- "Why are **small tasks** so much harder than complex tasks?" (r/ADHD)
- "Leg Day **dread** — the one workout I procrastinate the most." (r/XXFitness)
- "For years I've been super **avoidant around finances**." (r/ADHDwomen)
- "Been meaning to do this for months. Finally canceled most of my AI subscriptions." (r/GetDisciplined)
- "I've been meaning to start bullet journaling…" (r/Bujo — gear-acquisition trap)
- "I procrastinated a week's worth of math and physics… it's almost 2 in the morning." (r/GetDisciplined)

Core design law: the tool sells **starting**, never planning. Output is a **ladder you don't have to finish**, not a checklist you can fail.

---

## 2. The 5-slot psychology model

Every task renders into a 5-rung ladder. Rungs 2–4 are marked optional; all social pressure sits on Rung 1.

| Slot                    | Mechanism                                                 | Formula skeleton                                                              |
| ----------------------- | --------------------------------------------------------- | ----------------------------------------------------------------------------- |
| S1 Gather               | Preparation without execution bypasses start-fear         | "Just put the things {task} needs in front of you — you don't have to start." |
| S2 Two-minute step      | Shrink to a visible 2-minute unit                         | "Spend 2 minutes on the tiniest first step of {task}."                        |
| S3 Optional stretch     | A stretch step for good days — never a demand             | "If you're on a roll: {stretch}."                                             |
| S4 Permission to be bad | Destroy perfectionism-paralysis                           | "Do a messy version of {task}. Bad counts as done."                           |
| S5 Stop + reward        | Teach stopping (users don't stop; they burn out and quit) | "{stop condition}. Then {tiny reward}."                                       |

Each category provides 2 templates per slot (engine picks 1 per slot, never repeats within a batch).

---

## 3. Output panel (UI copy contract)

```
🩺 Task checkup: {checkup line} — that's not laziness.
Starter ladder — finish Rung 1 and today is a win
 ① {S1}        ⏱ 2 min   ✅ Done when: {sign}
 ② {S2}        ⏱ 2 min   ✅ {sign}        (optional)
 ③ {S3}        ⏱ ≤10 min ✅ {sign}        (optional)
 ④ {S4}        ⏱ any     ✅ {sign}        (optional)
 ⑤ {S5}        ⏱ 1 min   ✅ {sign}
⚠️ Watch out: {pitfall line}
🆘 Stuck? Try: {unstick line}
🎁 After any rung, treat yourself: {reward line}
💬 {encouragement line}
[Copy all]
[Email this to my phone]   [QR: scan to open on your phone]
[Time Rung ① with Focus One]  [Log today's win in Chronicle]
```

Hard rules (engine-enforced):

1. Always exactly 5 rungs, order S1→S5 fixed, no duplicate template within a batch.
2. Every rung ≤ 12 words, starts with a concrete verb, needs no purchases, no other people.
3. S1 must be a pure-preparation act ("don't start" permitted); S4 must contain a bad-quality permission word (messy/badly/ugly/wrong); S5 must pair a stop condition with a named reward.
4. One checkup line, one pitfall, one unstick, one reward, one encouragement per generation.
5. Language: follow site locale (this file = English master; zh master lives separately).
6. `{task}` = core verb phrase extracted from input (see §5). In rendered rungs `{task}` always becomes "it" — raw task text never parses inside a template sentence; the task is displayed separately in the result header.

**v1 engine note (2026-12-02):** no "Shuffle/reroll" button; if no category matches, the UI shows a "still learning" message instead of a ladder — so trigger coverage in §4 is the hit rate. §28 remains the v2 AI output format reference.

---

## 4. Category library (30 scenarios)

Matching: substring match on triggers (lowercased, light stemming — clean/cleaning/cleaned all hit "clean"), **longest/most specific trigger wins**; no match → "still learning" message (see §3 note).

### 1. Cleaning & decluttering

Triggers: clean, tidy, organize, declutter, mess, chores, vacuum, sweep, mop, pick up
Checkup: "A whole room to clean turns 'everything' into the starting point — so you never move."
Pitfall: "Researching storage hacks and buying organizers is procrastination in a costume."
Done when: one visibly clean patch exists
Anchors: "Mess is overwhelming" (r/ADHD, 51-post cluster)

- S1: Put a trash bag and cloth by the door — don't go in yet.
- S1 alt: Open one drawer, look inside, close it.
- S2: Spend 2 minutes clearing the smallest single surface only.
- S2 alt: Pick up the 3 biggest items off the floor, nothing else.
- S3: If you're on a roll: fill one bag with obvious trash.
- S3 alt: Take a "before" photo for the contrast shot.
- S4: Wipe one patch badly. Messy counts.
- S4 alt: Clean only half; leave the other half alone.
- S5: One surface done = stop. Sit down, drink something.
- S5 alt: Compare before/after photos for 10 seconds. That's the reward.

### 2. Studying & exam prep

Triggers: study, exam, revise, review, memorize, flashcards, homework, assignment, cram, quiz
Checkup: "The panic spiral — 'what if I forget everything' — burns the 2 minutes you needed to start."
Pitfall: "Building the perfect note system is studying's most respectable escape."
Done when: you know the exact page/section where tomorrow begins
Anchors: panic-spiral post (r/GetStudying); 220-post cluster

- S1: Open the book to the contents page. That's the whole task.
- S1 alt: Bookmark just the chapter you're avoiding.
- S2: Spend 2 minutes reading the first paragraph only.
- S2 alt: Copy out 3 keywords from the topic. No sentences.
- S3: If focused: dog-ear the section you don't get — tomorrow's target.
- S3 alt: Turn 5 flashcards over. Shuffle them like a game.
- S4: Skim 2 pages badly. Confused still counts.
- S4 alt: Scribble ugly notes nobody will ever read.
- S5: Close the book after 10 minutes. Tick the bookmark.
- S5 alt: Reward: one episode of your show, guilt-free.

### 3. Writing & essays

Triggers: write, essay, paper, report, blog, draft, article, newsletter, thesis statement, presentation, slides
Checkup: "Blank-page pressure — you're demanding a finished draft from your first breath."
Pitfall: "Perfecting the outline for 3 hours and writing zero words is planning cosplay."
Done when: a "draft 0" file exists (any quality)
Anchors: "Procrastination is ruining my life — 2am, a week's worth of math" (r/GetDisciplined)

- S1: Open a doc and type the title of {task}. Done.
- S1 alt: Dump all related files into one folder.
- S2: Spend 2 minutes listing 3 keywords. No sentences allowed.
- S2 alt: Voice-note 2 minutes of rambling about {task}.
- S3: If flowing: write the paragraph you're angriest about.
- S3 alt: Transcribe yesterday's voice note as draft 0.
- S4: Write a deliberately terrible first sentence, then keep going.
- S4 alt: Start with "I don't know how to write this" and continue.
- S5: Stop at 10 minutes or 100 words, whichever comes first.
- S5 alt: Date-stamp the file. Screenshot it as proof.

### 4. Boring admin & paperwork

Triggers: form, paperwork, application, reimbursement, invoice, visa form, documents, renewal, registration, passport
Checkup: "Admin feels long, so you postpone it as one block — but every step is 2 minutes."
Pitfall: "Waiting for a free afternoon to 'deal with it all' — that afternoon never comes."
Done when: one field filled or one document located

- S1: Open the relevant page or doc for 30 seconds, then close it.
- S1 alt: Pile every related document into one folder.
- S2: Spend 2 minutes filling only the name and date fields.
- S2 alt: Reply to only the easiest message.
- S3: If rolling: list the missing documents — just the list.
- S3 alt: Send one "progress update" message to the relevant person.
- S4: Submit a 60% version. Errors are fixable.
- S4 alt: Email the draft to yourself as v0.
- S5: One field done = close every related tab.
- S5 alt: Add a ✔ to your calendar. Streak of ✔s is the high.

### 5. Coding & dev tasks

Triggers: code, debug, build, deploy, bug, refactor, fix, pr, feature, commit, repo
Checkup: "In your head it's one shapeless blob — no files, no functions, no 'first move'."
Pitfall: "Refactoring the framework instead of shipping is architecture-flavored avoidance."
Done when: one commit exists (even a comment)

- S1: Open the project, paste the error into a note.
- S1 alt: Create the empty files and empty functions for {task}.
- S2: Spend 2 minutes writing 3 lines of comments about the plan.
- S2 alt: Define just the inputs and outputs of {task}.
- S3: If rolling: run it once and note exactly where it breaks.
- S3 alt: Write the simplest possible test case.
- S4: Slop together a version. Failing build is fine.
- S4 alt: Write pseudocode — plain English counts.
- S5: One function done = commit with message "ugly but running."
- S5 alt: Leave a TODO with the next step before closing the IDE.

### 6. Side projects & passion projects

Triggers: side project, personal project, hobby project, indie app, portfolio, startup idea
Checkup: "You have clear goals and a doomscroll loop — the project isn't too big, it's too undefined."
Pitfall: "'I'll start when the idea is fully formed' — deadlines don't wait for clarity."
Done when: any artifact exists that didn't exist yesterday
Anchors: "24, stuck in the procrastination → guilt → doomscroll loop" (r/GetDisciplined)

- S1: Open the project folder or repo and just look at it.
- S1 alt: Write the one-line pitch of {task} in a note.
- S2: Spend 2 minutes sketching {task} on paper.
- S2 alt: Build the ugliest possible landing screen — one headline.
- S3: If rolling: ship one tiny feature end-to-end.
- S3 alt: Write the first 3 bullet points of the README.
- S4: Build a throwaway prototype. Deleting it later is allowed.
- S4 alt: Name the file "sketch_v0" so nobody expects polish.
- S5: One artifact made = stop and log the win.
- S5 alt: Reward: share progress with one safe person.

### 7. Exercise & gym

Triggers: workout, gym, exercise, run, jog, stretch, yoga, walk, leg day, training, push-ups
Checkup: "You imagine a 1-hour production — today only requires shoes."
Pitfall: "'I'll start once I have the gear/the membership' — equipped people mostly don't train either."
Done when: shoes on, or one ✔ on the calendar
Anchors: "Leg Day dread — the one workout I procrastinate the most" (r/XXFitness); 32-post cluster

- S1: Put on workout clothes and shoes. Staying inside is fine.
- S1 alt: Put the mat or dumbbells next to your feet.
- S2: Spend 2 minutes doing one set. That's the whole workout.
- S2 alt: Walk to the corner and back. That's the run.
- S3: If energetic: follow the first 5 minutes of any video.
- S3 alt: Do the lazy version — slow, half-range, seated.
- S4: Bad form still counts. Nobody is grading.
- S4 alt: Too tired? Stretching counts as a workout.
- S5: Stop. Do not add extra sets.
- S5 alt: ✔ sticker on the calendar — that matters more than volume.

### 8. Sleep & bedtime

Triggers: sleep, bedtime, wake up, morning, insomnia, doomscroll at night, revenge bedtime, alarm
Checkup: "It's not that you're not tired — at 11pm the phone is simply more fun than the bed. You need friction, not willpower."
Pitfall: "Studying sleep science or buying melatonin — tonight you only need to move one charger."
Done when: the charger moved, or feet hit the floor on the first alarm
Anchors: "I sabotage myself at night. How do I stop the bedtime procrastination?" (r/GetDisciplined)

- S1: Move your phone charger out of arm's reach tonight.
- S1 alt: Put tomorrow's alarm clock two steps from the bed.
- S2: Spend 2 minutes laying out tomorrow's clothes.
- S2 alt: Drag your worst app's icon to the last home screen.
- S3: If cooperative: set a "phone curfew" alarm. Ignoring it is fine.
- S3 alt: Switch to warm light / one lamp only.
- S4: Lie down 10 minutes earlier. Scrolling in bed still counts as lying down.
- S4 alt: Can't sleep? Listen to something with eyes closed — that counts.
- S5: Alarm rings → feet on floor = win. Back in bed is allowed.
- S5 alt: Reward: good coffee, earned openly.

### 9. Household chores (laundry, dishes, groceries)

Triggers: laundry, dishes, wash dishes, groceries, trash, water plants, mop floor, iron, tidy kitchen
Checkup: "Chores feel endless — so today's job is never 'finish', it's 'one item'."
Pitfall: "The Grand Cleaning Plan — the grander the plan, the fewer the actions."
Done when: one chore leaves the "eyesore list"
Anchors: "I've run out of clean cutlery" (r/ADHDmeme); laundry 11, dishes 14 posts

- S1: Pile everything into one basket — sort it later.
- S1 alt: Just open the washing machine and load it.
- S2: Spend 2 minutes on the single most annoying item.
- S2 alt: Toss only the expired things — nothing else.
- S3: If rolling: set a 10-minute timer and let it run.
- S3 alt: Stage tomorrow's supplies within reach.
- S4: Half-done is done. The rest keeps till tomorrow.
- S4 alt: Wash only the two plates you need for dinner — that's enough.
- S5: One item done = stop. Pour yourself water.
- S5 alt: Photo the cleaned corner. Keep it.

### 10. Creative work (art, music, video, design)

Triggers: draw, paint, sketch, design, edit, music, video, song, art, beat, thumbnail, logo
Checkup: "Creative blocks are almost always 'the first stroke must be perfect' — the first stroke's job is to be bad."
Pitfall: "Collecting tutorials and brush packs — bookmarks grow, portfolio stays at 0."
Done when: an "ugly_draft_date" file exists

- S1: Open the canvas/project file. Don't touch the brush yet.
- S1 alt: Collect 3 reference images into one album.
- S2: Spend 2 minutes making one single stroke / one cut.
- S2 alt: Just pick the background color. Nothing else.
- S3: If flowing: block it out with stick figures first.
- S3 alt: Cut a version with no music — music is tomorrow's problem.
- S4: Make an intentionally ugly draft. Ugly is today's KPI.
- S4 alt: Use the wrong hand / wrong tool for 2 minutes.
- S5: Save as "ugly_draft_date". Today's quota met.
- S5 alt: Send the ugly draft to your safest friend.

### 11. Resume & job applications

Triggers: resume, cv, cover letter, job application, apply, job hunt, linkedin, interview prep
Checkup: "Every open resume feels like being judged as a person — so today you may only touch one piece."
Pitfall: "Becoming an interview-technique expert while the resume is 3 years old."
Done when: resume version +1, or 1 application sent
Anchors: "Can't even force myself creating resume — Perfectionism" (r/ADHD_Programmers)

- S1: Open your old resume. You're not allowed to edit yet.
- S1 alt: Save one job posting you'd actually want.
- S2: Spend 2 minutes updating one line of your latest role.
- S2 alt: Copy 5 keywords out of the job ad.
- S3: If rolling: rewrite one bullet with a number in it.
- S3 alt: Ask AI or a friend to flag your 3 worst typos.
- S4: Save a "60-point resume". A rough version counts today.
- S4 alt: Fix exactly one number. Just one — that's progress.
- S5: Send 1 application = today's whole job. Close the site.
- S5 alt: Reward: log it and stop thinking about it tonight.

### 12. Reading backlog

Triggers: read, book, reading list, textbook, article, tbr, ebook, chapter
Checkup: "You treat reading as cover-to-cover duty — nobody actually made that rule."
Pitfall: "Curating the perfect reading list / buying the e-reader — lists grow, pages don't."
Done when: you know where "today" stopped

- S1: Put the book on your desk or pillow. No reading required.
- S1 alt: Add it to your reading app's shelf.
- S2: Spend 2 minutes reading the first page only.
- S2 alt: Skim only the headings, jump around.
- S3: If curious: go straight to the chapter you actually want.
- S3 alt: Highlight the single best sentence you hit.
- S4: Confused? Keep flipping anyway. Skimming counts.
- S4 alt: Audiobook or comic version counts fully.
- S5: Close it after 2 minutes. The book stays put.
- S5 alt: Screenshot the best line. Set it as a wallpaper.

### 13. Bills & budgeting

Triggers: bill, budget, pay, bank, debt, expense, savings, rent, invoice payment, student loan
Checkup: "Money tasks stall because you don't dare look at the number — but it exists whether you look or not."
Pitfall: "Researching the perfect budgeting app — three apps tried, three days logged total."
Done when: you know the exact current total
Anchors: "For years I've been super avoidant around finances" (r/ADHDwomen)

- S1: Open the bill. Look at the total. Don't act.
- S1 alt: Put every related email/screenshot into one folder.
- S2: Spend 2 minutes copying the number into a note.
- S2 alt: Handle only the smallest single payment.
- S3: If steady: sort into must-pay / can-wait / can-cut.
- S3 alt: Set a reminder for the latest deadline.
- S4: Mistype a number? Fix one number, that's progress.
- S4 alt: Paying the minimum is damage control, not failure.
- S5: Log out of banking after this one.
- S5 alt: Number got smaller? Bubble tea. Earned.

### 14. Booking appointments (dentist, doctor, vet…)

Triggers: appointment, dentist, doctor, checkup, book, reserve, schedule, vet, haircut
Checkup: "You're avoiding the possible bad news — but bad news found early is always smaller."
Pitfall: "Endlessly comparing slots instead of booking one. A held slot beats an imagined one."
Done when: a calendar entry with a time exists
Anchors: "Haven't been to the dentist in idk how long and I'm honestly dreading it" (r/ADHD, 5-post cluster)

- S1: Open the booking page. Stop at the form.
- S1 alt: Write down 2 possible time slots.
- S2: Spend 2 minutes filling only the basic info. Don't submit.
- S2 alt: Shortlist exactly 2 candidate times.
- S3: If brave: book a random slot. You can always reschedule.
- S3 alt: Send one inquiry message to the clinic.
- S4: A wrong booking is cancellable. Hold the slot first.
- S4 alt: Let someone else pick the time; filling the form is your only job.
- S5: Submit, screenshot, close. Done.
- S5 alt: Set the "day before" reminder — the task leaves your head.

### 15. Digital cleanup (photos, files, storage)

Triggers: delete photos, backup, storage, organize files, desktop, cleanup, unsubscribe, downloads folder, duplicate photos
Checkup: "Digital clutter behaves like a messy room — 'organize all of it' means 'touch none of it'."
Pitfall: "Researching the perfect cloud setup while the cache grows another 10GB."
Done when: a storage number got bigger or the desktop is empty

- S1: Open the folder/album. Look, then close.
- S1 alt: Select-all the desktop into one "to-sort" folder.
- S2: Spend 2 minutes deleting or moving exactly 10 items.
- S2 alt: Unsubscribe from 3 newsletters you never open.
- S3: If rolling: uninstall one 30-days-unused app.
- S3 alt: Create 3 month-folders in Downloads.
- S4: Recently Deleted exists. Delete boldly.
- S4 alt: Stop halfway. The system tolerates mess.
- S5: Enjoy the freed-up GB number for 10 seconds.
- S5 alt: Rename the to-sort folder to today's date. Tomorrow-you continues.

### 16. Difficult messages & calls

Triggers: reply, message, call, text back, apologize, decline, reach out, phone call, text, dm
Checkup: "Social tasks stall on 'what if I say it wrong' — they're waiting for an imperfect message, not a perfect one."
Pitfall: "Drafting a hundred times in your head. The send key never gets pressed."
Done when: one less unanswered thread in the list
Anchors: "Why are small tasks so much harder than complex tasks?" (r/ADHD)

- S1: Open the chat. Just look at the unanswered message.
- S1 alt: Write what you'd say as 3 lines in a note.
- S2: Spend 2 minutes sending "Got it, I'll look properly soon."
- S2 alt: Send only the first sentence of {task}.
- S3: If rolling: voice-type it, fix two words, send.
- S3 alt: Use the opener: "Sorry for the late reply — about —"
- S4: A short clumsy reply beats a perfect unsent one.
- S4 alt: An apology is one sentence. You don't owe three paragraphs — one is fine.
- S5: Sent? Phone face-down for 10 minutes. Don't watch for replies.
- S5 alt: Screenshot the sent message. That's today's social quota.

### 17. Trip planning & packing

Triggers: trip, travel, packing, visa, itinerary, flight, hotel, vacation, holiday plan
Checkup: "You're trying to plan a perfect trip in one sitting — the people who book first enjoy more."
Pitfall: "A 40-page itinerary while ticket prices climb."
Done when: at least one thing is booked (even refundable)

- S1: New note: dates and headcount. That's the trip so far.
- S1 alt: Screenshot the one place you'd most want to see.
- S2: Spend 2 minutes checking rough ticket prices only.
- S2 alt: List the 5 absolute must-pack items.
- S3: If decisive: book the free-cancellation option to lock the price.
- S3 alt: Split the note into Transport / Stay / Food headings.
- S4: Plan a sloppy itinerary. Adjusting on the road is normal.
- S4 alt: Book only the first night's stay.
- S5: One thing booked = stop. Park the rest in a "later" list.
- S5 alt: Share it with a travel buddy and let them poke holes.

### 18. Health habits (water, meds, stretching)

Triggers: drink water, medication, pills, vitamins, posture, stretch break, eye drops, supplements
Checkup: "Health tasks fail on visibility, not knowledge — if it's not in sight, it doesn't happen."
Pitfall: "Buying supplements and gym memberships — spending as a substitute for acting."
Done when: the cue is visible

- S1: Put the pills/bottle where you can't miss it today.
- S1 alt: Rename your 9am alarm to "drink water".
- S2: Spend 2 minutes looking up the number you keep avoiding calling.
- S2 alt: Stand up and stretch 5 times. That's the whole session.
- S3: If steady: stack it onto an existing habit (after brushing = pills).
- S3 alt: Put a sticky note on your desk with just 3 words.
- S4: Forgot today? Fine. Place the bottle for tomorrow.
- S4 alt: Took meds 2 hours late? Still counts as taken.
- S5: Tick it. Consistency is tomorrow's problem.
- S5 alt: After the glass of water, tell yourself "seen you". Out loud is allowed.

### 19. Big purchases (decision paralysis)

Triggers: buy, compare, choose, upgrade, purchase, switch, decision, new phone, laptop
Checkup: "You're not buying a product, you're trying to avoid a wrong choice — but there is no perfect pick, only good-enough + returnable."
Pitfall: "Reading 20 more reviews. Review 21 has never once unblocked anyone."
Done when: a buy/no-buy conclusion with one-line reason exists

- S1: New note: your budget cap for {task}.
- S1 alt: Put the 2 candidate links side by side in one note.
- S2: Spend 2 minutes writing the 3 things you care about most.
- S2 alt: Read only the 3-star-and-below reviews of each.
- S3: If decisive: message someone who owns it: "Any regrets?"
- S3 alt: Compare price difference only. No new reviews.
- S4: Order from the one with free returns — cancelling later is allowed.
- S4 alt: Flip a coin — either answer is fine.
- S5: Order or close the case. Archive the links.
- S5 alt: After 3 days, note one line of real-world feel. That's your decision database.

### 20. Moving & packing

Triggers: moving, pack, boxes, movers, moving out, lease, apartment hunt
Checkup: "Your brain filed moving under 'big life event' — it's actually 20 blocks of 15 minutes."
Pitfall: "Waiting for one final mega-weekend — you'll spend it hunting for boxes."
Done when: one labeled box is sealed

- S1: Put 3 boxes in the middle of the room. That's step one.
- S1 alt: Gather tape, marker, and bags in one place.
- S2: Spend 2 minutes packing exactly one drawer.
- S2 alt: Clear the first piece of furniture you'll need gone.
- S3: If rolling: label boxes room + number.
- S3 alt: Photo the cable setups and meter readings.
- S4: Seal half-full boxes. Mark them "unfinished".
- S4 alt: Pack the least-used layer first (off-season clothes).
- S5: One box sealed = stop. Sit on it.
- S5 alt: Draw a tally mark on the door per box. Watch it grow.

### 21. Taxes & annual paperwork

Triggers: tax, taxes, tax return, filing, w2, receipts, annual paperwork, deduction
Checkup: "Taxes feel like one giant verdict — it's actually 6 small lookups plus one form."
Pitfall: "Waiting until the deadline month, then paying for express processing. Early = calm."
Done when: the document folder exists and one number is known
Anchors: "I did my taxes early!!! For the first time in my life, I did not procrastinate doing my taxes until April!" (r/ADHDwomen, 12-post cluster)

- S1: Create a folder named "taxes {year}". That's it.
- S1 alt: Drop every tax-related email into that folder.
- S2: Spend 2 minutes writing down last year's refund/amount owed.
- S2 alt: List the 3 documents the form will ask for.
- S3: If rolling: photograph your paper receipts into the folder.
- S3 alt: Book the 30-minute calendar slot where you'll actually file.
- S4: Fill one section with estimates, mark them "EST". Fix later.
- S4 alt: File an extension first, perfection later — extension is legal.
- S5: Folder created or one form section done = stop.
- S5 alt: Reward: imagine April-you. Toast to them tonight.

### 22. Thesis & dissertation

Triggers: thesis, dissertation, phd, capstone, dissertation chapter, literature review
Checkup: "A year-long deadline makes every session feel meaningless — so shrink the deadline to today's paragraph."
Pitfall: "Charts, plans, Gantt boards for months — planning the thesis replaced writing it."
Done when: today's paragraph exists in the doc
Anchors: "I wrote my senior thesis in 72 hours… I had a year. I made plans, I had charts." (r/StudyTips, 14-post cluster)

- S1: Open the thesis doc. Type today's date as a heading. Done.
- S1 alt: Reread only your abstract. No editing allowed.
- S2: Spend 2 minutes writing one ugly paragraph, any paragraph.
- S2 alt: Dump 5 bullet points of what this chapter should say.
- S3: If rolling: write the paragraph you know best first.
- S3 alt: Move one citation into place. One.
- S4: Write the "wrong version" on purpose — the argument you'd never submit.
- S4 alt: Leave a [CITATION NEEDED] and keep typing.
- S5: One paragraph = session over. Close the laptop.
- S5 alt: Reward: log the word count. Even 80 words is a streak day.

### 23. Meal prep & cooking

Triggers: meal prep, cook, cooking, groceries, recipe, eat healthy, lunch prep, dinner
Checkup: "You plan restaurant-level variety for a whole week — then the boredom kills it by Wednesday."
Pitfall: "Collecting 30 recipes. Pick 2 boring-but-edible ones instead."
Done when: one container filled or one grocery list exists
Anchors: "Meal prep recipes get so boring after a while — I can hit my macros but…" (r/XXFitness); "I decided to try meal prepping again… didn't pick it back up" (r/ADHDwomen)

- S1: Put one empty container on the counter. That's the trigger.
- S1 alt: Write a 5-item grocery list in your notes app.
- S2: Spend 2 minutes cooking just the protein for tomorrow.
- S2 alt: Wash and chop one vegetable. Stop there.
- S3: If rolling: double tonight's dinner portion into a box.
- S3 alt: Pick 2 repeatable recipes. Just 2. Boring is the feature.
- S4: A bland, ugly, nutritious box beats a perfect plan you never cook.
- S4 alt: Use frozen vegetables. Zero shame, full nutrition.
- S5: One container filled = kitchen closed.
- S5 alt: Reward: tomorrow's lunch is already solved. Feel that at noon.

### 24. Language learning & streak apps

Triggers: duolingo, anki, flashcard, language learning, vocabulary, spanish, french, japanese, german, korean
Checkup: "The streak pressure becomes the reason you quit — day 1 is the only day with a job."
Pitfall: "Rebuilding the streak from zero for the 4th time this year. Drop the streak, keep the reps."
Done when: one lesson/rep set opened today
Anchors: 14-post cluster (r/Duolingo, r/StudyTips)

- S1: Open the app. One tap. You don't have to do a lesson yet.
- S1 alt: Put the app icon on the first home screen.
- S2: Spend 2 minutes doing one lesson, any score.
- S2 alt: Review 5 cards from your Anki deck.
- S3: If rolling: do one extra practice round.
- S3 alt: Say today's 5 new words out loud once.
- S4: A broken streak with 4 days done this week beats a pristine zero.
- S4 alt: Fail the lesson on purpose if needed. Showing up is the point.
- S5: Lesson done = app closed. No streak math.
- S5 alt: Reward: use one learned word in a real message today.

### 25. Small nagging tasks (the admin avalanche)

Triggers: one text, quick call, tiny task, errands, dm, quick reply, book a slot, five minutes, small task
Checkup: "Small tasks are the hardest kind — no dopamine, no deadline, no glory. Batch them into one 15-minute avalanche."
Pitfall: "Doing them 'when I happen to remember' — memory is not a task manager."
Done when: one nagging item is gone from the mind
Anchors: "Why are small tasks so much harder than complex tasks?" (r/ADHD); errands 2-post cluster

- S1: Write down every nagging task in one note. Just the list.
- S1 alt: Set a 15-minute timer labeled "avalanche".
- S2: Spend 2 minutes doing the dumbest one (book the dentist, reply OK).
- S2 alt: Delete 3 items you'll honestly never do. Deleting counts.
- S3: If rolling: knock out 3 more before the timer rings.
- S3 alt: Batch all your "wait for reply" chases into one sitting.
- S4: Do them at 40% quality. A booked slot beats a researched one.
- S4 alt: Delegate one. "Can you send this for me?" counts as done.
- S5: Timer rings = avalanche over. Anything left stays on the list, guilt-free.
- S5 alt: Reward: cross out with a real pen. Squiggles encouraged.

### 26. Cancel subscriptions & money admin

Triggers: cancel subscription, unsubscribe, cancel gym, free trial, refund, recurring charge, cancel
Checkup: "You keep paying for a thing you stopped using because cancellation is a 5-click maze. Batch the mazes."
Pitfall: "'I'll cancel before it renews' — you won't. Set the alarm now."
Done when: one cancellation requested or one trial alarm set
Anchors: "Finally canceled most of my AI subscriptions — been meaning to do this for months" (r/GetDisciplined)

- S1: Open your app store subscriptions page. Just look at the list.
- S1 alt: Screenshot the list of things auto-charging you.
- S2: Spend 2 minutes canceling exactly one subscription.
- S2 alt: Set the cancel-reminder alarm for the free trial ending soonest.
- S3: If rolling: cancel all the "unused 30+ days" ones in a row.
- S3 alt: Email one support team with the cancellation template.
- S4: A cancellation request that takes 3 days to process still counts today.
- S4 alt: Downgrade to the cheaper tier if full cancel feels scary. That's a win too.
- S5: One canceled = stop counting money saved. It compounds silently.
- S5 alt: Reward: the first month's saved amount is your treat budget.

### 27. Journaling & bullet journal start

Triggers: journal, journaling, bullet journal, bujo, diary, morning pages, gratitude list
Checkup: "You've 'been meaning to start' for months — the blocker is a fantasy of the perfect notebook."
Pitfall: "Gear acquisition: researching discbound systems, pens, washi tape. A $2 note app beats an unbought $40 notebook."
Done when: one dated entry exists, anywhere
Anchors: "I've been meaning to start bullet journaling…" (r/Bujo, 10-post cluster)

- S1: Open any notes app. Type today's date. That's the journal now.
- S1 alt: Put any notebook you own on your pillow.
- S2: Spend 2 minutes writing 3 lines: how today felt, one thing seen, one done.
- S2 alt: Bullet points only. Fragments count as journaling.
- S3: If rolling: add one line about tomorrow's intention.
- S3 alt: Paste one photo from today into the entry.
- S4: A boring entry counts. Most entries are boring. That's real life.
- S4 alt: Missed 3 days? Start today with "I fell off, here's today."
- S5: Entry written = notebook/phone closed.
- S5 alt: Reward: read yesterday's entry back. That's the magic trick.

### 28. Fallback format (reserved for v2 AI, not matched in v1)

Triggers: (not matched in v1 — see §3 note)
Checkup: "This task is fog in your head — no visible first step, so no step ever gets taken."
Pitfall: "'I need to think it through first' — clarity comes after starting, never before."
Done when: the note contains "Next step is —" with a real answer

- S1: Gather what you need. Don't start yet.
- S1 alt: Spend 2 minutes finding where it most plausibly begins.
- S2: Spend 2 minutes doing the least-brainy small step.
- S2 alt: Shrink {task} to a "5-minute version" and write it down.
- S3: If rolling: split {task} into messy / okay / good versions.
- S3 alt: Ask someone who's done {task}: "What's step one?"
- S4: Do any amount, any quality. It all counts.
- S4 alt: Make a demonstration/placeholder version. The real one is tomorrow's business.
- S5: Stop at 2 minutes. Write one line: "Next step is —"
- S5 alt: ✔ today's rung. Reward yourself with anything small.

### 29. Meditation & mindfulness

Triggers: meditate, meditation, mindfulness, breathwork, breathe, sit still, calm my mind
Checkup: "You've made 'sitting down to start' the hardest part — today's session only needs 2 minutes."
Pitfall: "Researching techniques, apps and cushions instead of sitting on any chair."
Done when: you sat once, any length

- S1: Put a cushion or chair where you can see it. Don't sit yet.
- S1 alt: Set a 2-minute timer. Don't start it yet.
- S2: Spend 2 minutes breathing slowly, eyes open or closed.
- S2 alt: Take 3 slow breaths. That's the whole session.
- S3: If calm: add one minute. Not more.
- S3 alt: Notice one sound around you without naming it.
- S4: A wandering mind IS the practice. Count it as done.
- S4 alt: Do it lying down. Horizontal meditating counts.
- S5: Two minutes in = stop. No round two today.
- S5 alt: Stand up and stretch once. That's the closing bow.

### 30. Email & inbox backlog

Triggers: inbox, unread, inbox zero, email backlog, emails, my email, newsletters, reply to emails
Checkup: "The inbox became a to-do list you never wrote — and now it stares at you daily."
Pitfall: "Replying to ten easy emails while the scary one sits there for weeks."
Done when: one email leaves the inbox

- S1: Open the inbox. Look at the unread count. Close it.
- S1 alt: Search the scariest sender's name. Just look.
- S2: Spend 2 minutes answering only the shortest email.
- S2 alt: Archive 10 newsletters you never open.
- S3: If rolling: write the reply you're dreading. Send it.
- S3 alt: Create a "this week" folder. Move 10 emails in.
- S4: Send a two-line reply. "Will look into this" counts.
- S4 alt: Forward one email to the right person. Done.
- S5: One email handled = close the inbox tab.
- S5 alt: Screenshot the smaller unread count. Feel it drop.

---

## 5. Task-object extraction ({task})

1. Clean input: trim, strip punctuation, cap at 50 chars.
2. Extract the core verb phrase: English — the last verb group ("finally clean out my garage and call mom" → "clean out my garage").
3. Cap verb phrase at 12 words, drop trailing conjunctions.
4. Pure noun input ("final exams") → object = full input.
5. If repeated mentions make rungs wordy (task phrase ≥ 4 words) → replace with "it" from rung ③ on.

## 6. Shared pools (random 1 per generation)

**Unstick pool**: Flip your phone face-down and out of reach — it's the 2-minute enemy. / Tell yourself "only 30 seconds"; momentum usually shows up. / Read the task out loud once — your voice is more honest than your brain. / Change location: stand up, switch rooms, hallway. / Set a 2-minute timer (Focus One works); no self-judgment before it rings. / Change the goal from "do it well" to "document it" — you're just collecting material. / Text a buddy "starting in 2 minutes" — public commitment is the cheapest one. / Start with the 5% of the task that's actually fun.

**Reward pool**: A genuinely good drink (coffee / bubble tea / sparkling water). / One episode of the show you've been saving. / 10 minutes of shameless doomscrolling — earned this time. / Text yourself "nice work". / One song on repeat, loud. / 5 minutes outside in the sun. / Screenshot today's result — that's the trophy. / Sleep early; tomorrow-you says thanks.

**Encouragement pool**: "After 2 minutes you're allowed to stop. That's the deal." / "Starting beats perfect." / "A messy step beats a beautiful plan." / "You're not lazy — step one was just too big." / "Rung one done = today won." / "Today only handles starting. Finishing is a later problem." / "The ladder doesn't force you to the top; it guarantees you're not on the floor." / "Procrastination isn't a personality — it's a missing 2-minute step." / "Things that get started earn the right to get finished." / "Rung one beats yesterday-you already."

## 7. Banned list (rules & copy layers)

- ❌ plan it out, make a list, stay consistent, build the habit, be disciplined, 21 days, productivity hack, grind — all trigger abandonment trauma (§1 data).
- ❌ Any comparison framing ("everyone else manages", "people your age…").
- ❌ Product feature names (say "put a 2-minute timer on it", never "use Focus One's pomodoro feature").
- ❌ Coercive wording ("you must", "stop procrastinating already", "you should") — the only permitted "must" is the fixed line "Finish Rung 1 and today is a win".
- ❌ Any list-like structure beyond the 5 rungs (no "next steps", no "today's tasks").

## 8. Email template ("send this to my phone")

> Subject: Your starter ladder: {task} (Rung ① takes 2 minutes)
> Body:
>
> 1. 🩺 Checkup line (verbatim)
> 2. Full 5-rung ladder (with timings, done-signs, optional tags)
> 3. ⚠️ Pitfall line (verbatim)
> 4. One explainer: "This gather → 2 minutes → permission-to-be-bad → stop pattern comes from hundreds of real procrastinators' experiences."
> 5. CTA buttons: Time Rung ① with Focus One / Log today's win in Chronicle (store links, UTM-tagged)
> 6. Footer: You left this email at the Task Starter. One starter card per week. Unsubscribe anytime.
>
> Plain text + one button. No HTML newsletter.

## 9. Reserved for v2 (not in this release)

- **AI breakdown**: enable when fallback-category hit rate > 30%. Cloudflare Pages Function → Workers AI, returns the same 5-rung JSON shape; must pass the §3 validator before display. §28 is its format reference.
- **"Save to Chronicle" deep link**: replaces S5's "Log today's win" once App Links acceptance ships.
- **7-day micro-action email course**: upgrade from weekly card when email capture rate ≥ 8%.

---

## Revision log

- 2026-11-30 / v2-EN initial standalone (extracted from the Chinese master v2) / Scenario coverage expanded from 20 to 28 categories based on L2×avoidance-marker intersection mining (144,955 posts; per-domain counts in §1); authentic quotes added as tone anchors; all templates English ≤12 words; slots re-verified against §2 psychology model | Basis: user instruction "read Reddit L2–L3 posts, expand coverage, extract standalone English file"
- 2026-12-02 / v2.1 / Moved to `docs/free_tools/` (engine data mirrored in `src/utils/tools/task-starter/rules.ts`); removed "Shuffle" per product decision; §28 reclassified as v2-AI format reference; added categories 29 (Meditation, 6-post cluster) and 30 (Email/inbox) for hit-rate coverage; deduplicated trigger lists (§4-9); fixed mixed-language fragment in §2 S3; engine adds light stemming so inflections (clean/cleaning/cleaned) all match
