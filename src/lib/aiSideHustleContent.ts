/**
 * The AI Side Hustle — a beginner-friendly course on using AI tools
 * like ChatGPT to start a digital side hustle, in-app at
 * /portal/library/ai-side-hustle (owner's build order, Dec 29, 2026,
 * from his outline: 5 simple modules around the key formula
 * AI + Niche + Problem + Distribution = Income, with the required
 * business stack — Positioning Frameworks, Service Packages,
 * Proposal Templates, Client Onboarding).
 *
 * Written by mrwonderfulhim™ from his own running model — Wonder
 * Press™ DFY publishing is this exact system, live, and is the
 * course's running example. No income promises anywhere in this
 * course: the formula is a machine, and machines pay the people
 * who run them.
 *
 * Access follows the Wonder Academy B split: the Academy Pass or
 * Retention opens it, and its own key (`course-ai-side-hustle`)
 * opens it on its own. Block text keeps inline markdown (**bold**,
 * *italic*); the reader renders those spans.
 */

export type AiSideHustleBlock =
  | { t: "p"; text: string }
  | { t: "list"; items: string[] }
  | { t: "hr" };

export interface AiSideHustleSection {
  id: string;
  part: string;
  label: string;
  title: string;
  blocks: AiSideHustleBlock[];
}

export const AI_SIDE_HUSTLE_PRODUCT_KEY = "course-ai-side-hustle";

export const AI_SIDE_HUSTLE_SECTIONS: AiSideHustleSection[] = [
  {
    id: "start-here",
    part: "Start Here",
    label: "The Formula",
    title: "AI + Niche + Problem + Distribution = Income",
    blocks: [
      {
        t: "p",
        text: "Welcome to **The AI Side Hustle**. Five simple modules. No tech degree, no audience required, no hype. Just a machine — and the machine is one line long:",
      },
      {
        t: "p",
        text: "**AI + Niche + Problem + Distribution = Income.**",
      },
      {
        t: "p",
        text: "Read it like a mechanic, not a guru. **AI** is the labor — tools like ChatGPT that do the heavy production work in minutes. **Niche** is the *who* — one specific group of people you'll serve. **Problem** is the *pain* — one thing that group already wants fixed badly enough to pay for. **Distribution** is the *reach* — how those people find you, every single week. Remove any one of the four and the income side of the equation reads zero. Most beginners fail because they build three and skip distribution — the best offer nobody sees pays nothing.",
      },
      {
        t: "p",
        text: "Here is the honest part, said once so we never have to say it again: **this course teaches a machine, not a miracle.** Income is a result of running it — picking, building, offering, showing up — not a promise printed on a sales page. Anyone who guarantees you money from AI is selling you the guarantee, not the business.",
      },
      {
        t: "p",
        text: "And you are not learning this from theory. The running example through every module is a real business built on this exact formula: **Wonder Press™**, a done-for-you publishing service where AI does the heavy production, authors bring the manuscripts, and the whole thing is sold in fixed packages. When a module shows you a package, a proposal, or an onboarding step, you're looking at a working one.",
      },
      { t: "p", text: "**The five modules:**" },
      {
        t: "list",
        items: [
          "**Module 1 — Pick Your Niche.** One group of people, chosen from what you already know.",
          "**Module 2 — Find the Problem Worth Paying For.** The pain audit: what they already spend money and time failing to fix.",
          "**Module 3 — Build the Offer.** AI does 80% of the delivery; you direct, finish, and stand behind it.",
          "**Module 4 — The Business Stack.** Positioning, service packages, proposal templates, client onboarding — the back office that makes it a business.",
          "**Module 5 — Distribution = Income.** The weekly engine that puts the offer in front of the niche until the equation balances.",
        ],
      },
      {
        t: "p",
        text: "One module at a time. Do the move at the end of each before you open the next. Begin.",
      },
    ],
  },
  {
    id: "module-1",
    part: "The 5 Modules",
    label: "Module 1",
    title: "Pick Your Niche",
    blocks: [
      {
        t: "p",
        text: "A niche is not a topic. A niche is **a group of people with a shared life** — the same job, the same stage, the same headache. \"People who want to make money online\" is not a niche; it's a crowd. \"Local restaurant owners who post on Instagram twice a month and hate it\" is a niche. Specific people, specific world, specific problems.",
      },
      {
        t: "p",
        text: "Beginners pick niches they find impressive. Winners pick niches they **already understand**. You have three unfair advantages to choose from — use one:",
      },
      {
        t: "list",
        items: [
          "**The work you've done.** Every job you've held taught you an industry's problems from the inside. That knowledge is the product research money can't buy.",
          "**The life you've lived.** The thing you survived, learned, or figured out the hard way is somebody else's current emergency.",
          "**The people you can reach.** A niche you can actually talk to this week beats a richer niche you can't find.",
        ],
      },
      {
        t: "p",
        text: "Run your candidates through three questions. *Can I name twenty real people or businesses in this niche today? Do they already spend money solving problems? Can I say, in one sentence, what their days are like?* Three yeses — you have a niche. Wonder Press™ passes all three: authors and coaches with finished manuscripts, already paying editors and designers, whose days are spent doing everything except publishing their book.",
      },
      { t: "p", text: "**Your move:**" },
      {
        t: "list",
        items: [
          "Write down three candidate niches — one from your work, one from your life, one from your reach",
          "Score each against the three questions; keep the one with three yeses (ties go to the one you can reach)",
          "Write your niche in one sentence: \"I serve [specific people] who [specific situation].\" Tape it where you'll see it — every later module hangs on this sentence",
        ],
      },
    ],
  },
  {
    id: "module-2",
    part: "The 5 Modules",
    label: "Module 2",
    title: "Find the Problem Worth Paying For",
    blocks: [
      {
        t: "p",
        text: "People do not pay for services. They pay for **problems to go away**. So Module 2 is a hunt, and the quarry is a problem with three marks on it:",
      },
      {
        t: "list",
        items: [
          "**It hurts weekly.** A problem that shows up once a year gets tolerated. A problem that shows up every week gets a budget.",
          "**It already costs them.** Money, time, customers, embarrassment — if they're already paying for the problem (in lost sales, in hours, in patchwork fixes), they'll pay for the solution.",
          "**It's specific enough to finish.** \"Grow my business\" can't be delivered. \"A month of social posts, written and scheduled\" can. Finish-able problems become packages; vague ones become arguments.",
        ],
      },
      {
        t: "p",
        text: "Find it by listening, not guessing. Read the niche's reviews, comments, group posts, and complaints — the problem is the sentence they keep repeating. Ask five of them one question: *\"What's the most annoying part of [their world] that you wish somebody would just handle?\"* Then be quiet and write down their words. Their words become your offer's words in Module 4 — people buy the sentence they recognize as their own.",
      },
      {
        t: "p",
        text: "The Wonder Press™ problem, in the authors' own shape: *\"My book is finished and sitting in a folder. I don't know how to turn it into a real, published, sellable book — and I don't have months to learn.\"* Weekly pain? It sits there every day. Already costing them? A finished book unpublished earns exactly zero. Finish-able? Completely — a published book is a deliverable you can hold.",
      },
      { t: "p", text: "**Your move:**" },
      {
        t: "list",
        items: [
          "Collect ten real complaints from your niche — screenshots, quotes, exact words",
          "Pick the one problem that carries all three marks: weekly, costly, finish-able",
          "Write it in their words, one sentence: \"They're tired of [problem] and they wish somebody would just [outcome].\"",
        ],
      },
    ],
  },
  {
    id: "module-3",
    part: "The 5 Modules",
    label: "Module 3",
    title: "Build the Offer — AI Does the Heavy Lifting",
    blocks: [
      {
        t: "p",
        text: "Now the part everyone came for — and the part everyone gets wrong. **AI is not the business. AI is the labor inside the business.** The client never buys \"AI.\" The client buys the finished thing: the book, the posts, the proposals, the plan. Your job splits in two, and the split is the whole secret:",
      },
      {
        t: "list",
        items: [
          "**AI does ~80%: the production.** First drafts, layouts, variations, formatting, research, outlines — the hours. A tool like ChatGPT, directed well, produces in an afternoon what used to take a week.",
          "**You do the 20% that makes it sellable: the directing.** The judgment, the taste, the local knowledge, the final pass, the standing-behind-it. This 20% is why you get paid instead of the tool getting paid.",
        ],
      },
      {
        t: "p",
        text: "Directing is a skill with three moves. **Brief it like a person:** give the tool the niche, the problem, the audience, and examples of good — a vague prompt is an employee with no instructions. **Work in passes:** outline first, draft second, polish third — never ask for finished work in one shot. **Finish everything yourself:** AI output is raw material, not a deliverable. The moment you ship raw output, you're selling what anyone can make for free, and your price collapses to free.",
      },
      {
        t: "p",
        text: "Your offer, stated in one sentence, is: **\"For [niche], I deliver [finished outcome] in [timeframe] — done for you.\"** Wonder Press™ runs exactly this: for authors with finished manuscripts, a complete published book — edited, covered, listed — in a set number of days, done for them. Notice what's not in the sentence: hours, effort, tools. Outcomes sell. Effort doesn't.",
      },
      { t: "p", text: "**Your move:**" },
      {
        t: "list",
        items: [
          "List every step of delivering your Module 2 outcome; mark each step AI-does-it or I-do-it — the AI column should carry most of the hours",
          "Produce ONE sample deliverable, start to finish, for an imaginary client. Time yourself. This is your proof it works and your first portfolio piece",
          "Write your one-sentence offer and say it out loud. If it doesn't sound like something a busy person would pay to make go away, sharpen it",
        ],
      },
    ],
  },
  {
    id: "module-4",
    part: "The 5 Modules",
    label: "Module 4",
    title: "The Business Stack",
    blocks: [
      {
        t: "p",
        text: "A skill with a price tag is a gig. A **stack** is a business. Four pieces, in order — skip one and the others wobble.",
      },
      { t: "p", text: "**1 — Positioning.** One sentence that answers *why you, for them*: \"I help [niche] get [outcome] without [the thing they hate].\" Wonder Press™: *I help authors turn finished manuscripts into published books without learning the publishing industry.* Positioning is a filter — it should repel the wrong buyers as fast as it attracts the right ones. If everyone is your client, no one is." },
      { t: "p", text: "**2 — Service packages.** Never sell hours; hours cap your income at your waking life. Sell **fixed packages**: a defined outcome, a defined price, defined edges. Three tiers is the classic shape — a starter, the main offer, and the full build — because people choose between options far more easily than they choose between yes and no. Wonder Press™ runs $997 / $1,997 / $2,997 tiers at 50% deposit, 50% on delivery: the client always knows what they're buying, and you always know what you're building." },
      { t: "p", text: "**3 — Proposal templates.** One document, reused forever, five parts:" },
      {
        t: "list",
        items: [
          "**Their problem, in their words** (Module 2 did this work — quote them back to themselves)",
          "**The outcome you'll deliver** — the finished thing, described so they can picture holding it",
          "**The package and the price** — which tier, what's inside, what's not",
          "**The terms** — deposit, timeline, how many revisions, what you need from them",
          "**The next step** — one action: \"Reply yes and I'll send the deposit link.\" Never end a proposal with a shrug",
        ],
      },
      { t: "p", text: "**4 — Client onboarding.** The first 48 hours after yes decide whether a client feels like they bought a business service or a gamble. A fixed sequence: deposit link → a short intake form (everything you need, asked once) → a welcome message that sets the timeline and the next milestone → delivery in the promised order. Wonder Press™ onboards with a deposit invoice and an intake form before any production begins — no chasing information mid-project, no surprises on either side." },
      {
        t: "p",
        text: "Build the stack once, on paper, before your first client. Every client after that walks the same rails — and rails are what let a side hustle grow without eating your life.",
      },
      { t: "p", text: "**Your move:**" },
      {
        t: "list",
        items: [
          "Write your positioning sentence (the template above — no adjectives you'd be embarrassed to say out loud)",
          "Draft three packages: name, outcome, price, edges — price them for the outcome's value, not your time",
          "Write your proposal template and your onboarding sequence as documents you could send tonight",
        ],
      },
    ],
  },
  {
    id: "module-5",
    part: "The 5 Modules",
    label: "Module 5",
    title: "Distribution = Income",
    blocks: [
      {
        t: "p",
        text: "The last variable in the formula is the one that decides everything. **Distribution** means your niche sees your offer, in their world, on repeat. Not once. Not when you feel inspired. On a schedule, like rent.",
      },
      {
        t: "p",
        text: "Two channels are enough to start — one of each kind:",
      },
      {
        t: "list",
        items: [
          "**Content (the magnet).** Short, regular posts in the places your niche already scrolls, each one teaching a slice of the problem you solve. Not ads — *proof*. Show the problem, show the fix, show a finished deliverable. Every post whispers the same sentence: this person solves my problem.",
          "**Outreach (the knock).** Direct, personal messages to real businesses in your niche with a specific observation and your one-sentence offer. Ten honest knocks a day beat a thousand followers who will never buy.",
        ],
      },
      {
        t: "p",
        text: "Set the rhythm and keep it boring: content on fixed days, outreach in fixed batches, follow-ups on a fixed delay. Distribution is a **repetition** business — the niche buys from the name it has seen twenty times, not the genius it saw once. This is the same law that runs everything in The Wonderful YOU: repetition is how minds change — including a market's mind about who solves its problem.",
      },
      {
        t: "p",
        text: "Track three numbers weekly, in a notebook, nothing fancier: **posts shipped, conversations started, proposals sent.** When income stalls, one of the three is near zero — it is almost never the offer. Fix the number that's missing, run another week, measure again. That's the whole management system.",
      },
      { t: "p", text: "**Your move:**" },
      {
        t: "list",
        items: [
          "Pick your two channels: the platform your niche scrolls, and your outreach list (build the first 30 names today)",
          "Ship your first three proof posts this week — problem, fix, finished sample (your Module 3 sample is post #3)",
          "Send your first ten knocks. Log the three numbers. You are now running the machine",
        ],
      },
    ],
  },
  {
    id: "first-7-days",
    part: "Finish",
    label: "Your First 7 Days",
    title: "Run the Machine",
    blocks: [
      {
        t: "p",
        text: "Everything in this course compresses into one week. Here it is, day by day:",
      },
      {
        t: "list",
        items: [
          "**Day 1** — Niche chosen, one sentence written (Module 1)",
          "**Day 2** — Ten real complaints collected; the problem picked, in their words (Module 2)",
          "**Day 3** — One sample deliverable produced with AI, start to finish (Module 3)",
          "**Day 4** — Positioning sentence + three packages drafted (Module 4)",
          "**Day 5** — Proposal template + onboarding sequence written (Module 4)",
          "**Day 6** — Three proof posts shipped; outreach list of 30 built (Module 5)",
          "**Day 7** — First ten knocks sent; the three numbers logged. Repeat Day 6–7 until the equation balances",
        ],
      },
      {
        t: "p",
        text: "That's the whole course. **AI + Niche + Problem + Distribution = Income** — a formula you don't admire, you *run*. The people who make this work are not the ones with the best tools. They're the ones still running the machine in week twelve.",
      },
      { t: "hr" },
      {
        t: "p",
        text: "The AI Side Hustle by **mrwonderfulhim™** — Ordained Minister · Master Life Coach · Master NLP · Master Breathwork Coach · IICT Accreditation · CCE ICF International Accreditation · AI and Automation Masters Certification. The done-for-you version of this course's running example lives at Wonder Press™ — where the machine isn't taught. It's run for you.",
      },
    ],
  },
];
