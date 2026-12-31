/**
 * The Heart Reset™ — the 8-week course, in-app at
 * /portal/library/heart-reset (owner's ruling, Dec 29, 2026: "Heart
 * Reset needs to be on the app and not in Canva" — the course lives
 * here now; the Dec 28 Canva decks are superseded as its home).
 *
 * Content is the canonical framework (Wonderful YOU goal:
 * files/heart-reset-course-framework.md — SOAR Through The Wonder,
 * LOAD™ in full, the WonderSafe™ breathwork track mapped week by
 * week), written out as lessons by mrwonderfulhim™. Access follows
 * the Wonder Academy B split (files/wonder-academy-plan.md): the
 * Academy Pass or Retention opens the course, and the course's own
 * key (`course-heart-reset`, granted to Heart Reset program members)
 * opens it on its own.
 *
 * Block text keeps inline markdown (**bold**, *italic*); the reader
 * renders those spans, same as the book readers.
 */

export type HeartResetBlock =
  | { t: "p"; text: string }
  | { t: "list"; items: string[] }
  | { t: "hr" };

export interface HeartResetSection {
  id: string;
  part: string;
  label: string;
  title: string;
  blocks: HeartResetBlock[];
}

export const HEART_RESET_COURSE_PRODUCT_KEY = "course-heart-reset";

export const HEART_RESET_SECTIONS: HeartResetSection[] = [
  {
    id: "start-here",
    part: "Start Here",
    label: "The Promise",
    title: "SOAR Through The Wonder",
    blocks: [
      {
        t: "p",
        text: "Welcome to **The Heart Reset™** — eight weeks of releasing emotional blocks, rebuilding self-worth, rewiring limiting beliefs, and learning to live and love from alignment — not survival.",
      },
      {
        t: "p",
        text: "This course is built on **SOAR**: **S**elf-Awareness, **O**wnership, **A**lignment, **R**ise. You will walk it in order. Awareness first, because you cannot own what you cannot see. Ownership next, because nothing changes while your life is somebody else's fault. Alignment after that, because worth is rebuilt at the level of identity, not effort. And Rise — because a man who has done the first three does not stay on the ground.",
      },
      {
        t: "p",
        text: "Here is what makes this course different from a book you read and forget: **WonderSafe™**. WonderSafe™ aligns the EMP — **E**motionally, **M**entally, **P**hysically — and the NLP reframes, and *trains* them. Every week teaches you one reframe, and every week hands you one breathwork anchor that trains that reframe into your body, until it holds under pressure — the feeling changes, the story changes, and the nervous system changes. Understanding is the lesson. WonderSafe™ is the training ground.",
      },
      { t: "hr" },
      { t: "p", text: "**What you receive in this course:**" },
      {
        t: "list",
        items: [
          "Weekly guided teachings — clear, actionable frameworks, one per week for eight weeks",
          "The full breathwork track — the five WonderSafe™ Audio Anchor Exercises in course order, plus Safe Heart Expansion (Week 6) and Heart-Led Power (Week 7)",
          "NLP scripts — belief rewiring, identity and confidence anchoring",
          "Worksheets and journaling prompts — self-discovery, integration, reflection",
        ],
      },
      {
        t: "p",
        text: "One more thing about how this course is built: **nothing here is school.** You will not be tested, and there is no homework to hand in. The few tools inside are pocket-sized on purpose — three lines in a notebook, four breaths, one small proof a week — repeated daily until they stop being techniques and start being reflexes. That is deliberate. The subconscious does not learn from lectures; it learns from **repetition** — W.I.R.E.™: Wonder → Inspiration → Repetition → Emotion + Repetition. Small, daily, felt, repeated. That is how second nature is built.",
      },
      {
        t: "p",
        text: "One primary practice carries each week. Do the week's work before you move on — this course rewards the man who finishes, not the man who skims. Begin at Week 1.",
      },
      {
        t: "p",
        text: "*It wasn't that you weren't enough. You forgot you already were. Stop becoming lovable — start remembering.*",
      },
    ],
  },
  {
    id: "week-1",
    part: "The 8 Weeks",
    label: "Week 1",
    title: "Awakening The Wonder",
    blocks: [
      {
        t: "p",
        text: "Every reset starts with a single honest question: ***when did I forget me?***",
      },
      {
        t: "p",
        text: "This week is the awakening. You are introduced to The Wonder — the part of you that existed before the performance, before the survival patterns, before you learned to earn love by being useful. We start with the origin story of Mr. Wonderful: not a brand, a remembering. A man who forgot who he was, and what it cost him, and what it took to come back.",
      },
      {
        t: "p",
        text: "Underneath every other lesson in this course sits this one: **inner harmony and self-worth are not rewards for a healed life. They are the ground the healed life is built on.** You do not finish this course and *then* become worthy. You start from worthy and rebuild from there.",
      },
      { t: "p", text: "**This week's terrain:**" },
      {
        t: "list",
        items: [
          "Introduction to The Wonder — who you were before the forgetting",
          "The origin story of Mr. Wonderful",
          "Inner harmony & self-worth — the foundation under everything",
          "Guided inward reflection: \"When did I forget me?\"",
          "Course Moment: The Inner Child — the boy at the edge of the yard (the section right after this one; do it before Week 2)",
        ],
      },
      {
        t: "p",
        text: "**The reframe this week trains: RETURN** — safety in the body beneath the pain.",
      },
      {
        t: "p",
        text: "**Breathwork — The Anchor + The Sleep Landing** *(live in WonderSafe™)*. The Anchor is coherent breathing: a return to center you can run anywhere, any time the day pulls you out of yourself. Run it daily this week. At night, The Sleep Landing — soft 4–7–8 breathing that teaches your nervous system the day is allowed to end. A man who cannot land cannot heal; sleep is where the body files the day's work.",
      },
      { t: "p", text: "**This week's work:**" },
      {
        t: "list",
        items: [
          "Write the answer to \"When did I forget me?\" — one honest page, no editing",
          "The Anchor every morning; The Sleep Landing every night",
          "Name one place in your current life where you are performing instead of living",
        ],
      },
    ],
  },
  {
    id: "inner-child",
    part: "The 8 Weeks",
    label: "Course Moment",
    title: "The Inner Child — To the Boy I Used to Be",
    blocks: [
      {
        t: "p",
        text: "Before Week 2 counts the cost, there is someone to meet. He has been waiting since Week 1's question — *when did I forget me?* — because he is the one you forgot.",
      },
      {
        t: "p",
        text: "Picture it: night. You are on your porch, boots still on, the house dark behind you. And at the edge of the yard, at the edge of the light, a small boy is standing. Maybe seven. Scraped knee. Shirt too big for him. You know him. **You used to be him.** And before you can say anything, he speaks first: *\"Are you tired?\"*",
      },
      {
        t: "p",
        text: "You say no. He looks at you the way only he can: *\"You look tired.\"* And he is right — because he is the part of you that never learned to lie about it. You taught him to stop saying it. This course is where he gets his voice back.",
      },
      { t: "p", text: "**Who he is.**" },
      {
        t: "p",
        text: "He is the boy who grew up too early. The one who carried adults, read rooms other kids got to just play in, and became the strong one before he was old enough to choose it. Nobody asked what it cost him. He built everything you dreamed about — the house, the family, the strong arms — and then watched you grow up, and grow away: from playing, from laughing loud, from him.",
      },
      {
        t: "p",
        text: "**He did not disappear. He got wired in.** Wonder became repetition. Repetition became emotion. Emotion became the man. Every time he swallowed the feeling and performed strength, the wire got stronger. That is **W.I.R.E.™** — Wonder → Inspiration → Repetition → Emotion + Repetition — and it runs in both directions. What got wired in by pain can be rewired on purpose. Slowly. Honestly. One rep at a time.",
      },
      { t: "p", text: "**The apology he is owed.**" },
      {
        t: "p",
        text: "Not pity — an apology, man to boy, out loud: *I'm sorry you had to grow up so early. I'm sorry nobody asked what it cost you to be the strong one. You were a boy doing a grown man's job, with no one coming to relieve you.* He does not need you to fix him. He needs you to relieve him.",
      },
      { t: "p", text: "**The practice — the Relief Breath** *(a WonderSafe™ anchor)*." },
      {
        t: "list",
        items: [
          "Hand on your heart. Picture him standing in front of you.",
          "In through the nose — slow, four counts.",
          "Out through the mouth — longer than the in-breath, six counts — like you are telling him: your shift is over.",
          "Three rounds. Then say it, silently or out loud: \"You were never lost. I just stopped listening.\"",
        ],
      },
      {
        t: "p",
        text: "The body believes what the breath repeats. He taught you feelings. You teach him safety. Run the Relief Breath every day this week, alongside The Anchor — and any time the week pulls the old performance out of you, run it before you speak.",
      },
      { t: "p", text: "**This moment's work:**" },
      {
        t: "list",
        items: [
          "Write him the letter — one page, by hand if you can. Start with: \"To the boy I used to be…\" Say the apology. Tell him what his shift cost, and that it is over",
          "The Relief Breath daily — three rounds, hand on heart",
          "One act of play this week, unearned and unscheduled. He is watching for it",
        ],
      },
      {
        t: "p",
        text: "*The guided film of this moment — \"To the Boy I Used to Be,\" in mrwonderfulhim's own voice — is being recorded for this section and will live here when it lands. The Lesson he carries is the one this whole course is built on: it wasn't that you weren't enough. You forgot you already were.*",
      },
    ],
  },
  {
    id: "week-2",
    part: "The 8 Weeks",
    label: "Week 2",
    title: "The Cost of Disconnection",
    blocks: [
      {
        t: "p",
        text: "Disconnection is not free. This week we count what it has been charging you.",
      },
      {
        t: "p",
        text: "Survival mode is a pattern, not a personality. It is emotional wiring laid down early — trauma loops and subconscious programming that keep a man braced for a war that ended years ago. And here is the part nobody tells you: **love feels unsafe when self-worth is wounded.** Not because love is dangerous — because a wounded nervous system reads closeness as exposure. So the man disconnects, and calls it strength, and pays for it in every room he walks into.",
      },
      { t: "p", text: "**This week's terrain:**" },
      {
        t: "list",
        items: [
          "Survival mode & emotional patterns — how the loop actually runs",
          "Trauma loops & subconscious programming",
          "Why love feels unsafe when self-worth is wounded",
          "Emotional inventory + pattern mapping — your loops, on paper",
        ],
      },
      {
        t: "p",
        text: "**The reframe this week trains: INTERRUPTION** — the state break between survival mode and choice. In NLP this is anchoring safety: you learn to catch the moment the loop grabs the wheel, and break the state before it drives.",
      },
      {
        t: "p",
        text: "**The pocket tool — the 4-Breath Reframe.** When the spike hits, run this before you react. One breath per step:",
      },
      {
        t: "list",
        items: [
          "**Stop** — one slow breath, feet on the floor. Nothing gets decided mid-spike.",
          "**Notice** — name the thought, out loud if you can: *\"There's the 'I'm too much' story.\"* A named thought is a handled thought.",
          "**Ask** — what's the actual evidence? Not the feeling — the facts, for and against.",
          "**Practice** — say the balanced line, the one the evidence supports: *\"I'm a man in a hard moment, handling it.\"* Then act from that line, not the spike.",
        ],
      },
      {
        t: "p",
        text: "Run it enough times and it stops being four steps. It becomes one breath and a steadier man. That is the point.",
      },
      {
        t: "p",
        text: "**Breathwork — The Brake** *(live in WonderSafe™)*. The Brake is 4–7–8 breathing — the spike tool. Panic, pressure, the moment survival mode grabs the wheel: this is the breath that slows the whole system down. This week, every time you catch the spike, you run The Brake before you speak, send, or decide.",
      },
      { t: "p", text: "**This week's work:**" },
      {
        t: "list",
        items: [
          "Complete the emotional inventory: the three situations that disconnect you fastest",
          "Map one full loop on paper — trigger, story, behavior, cost",
          "Run The Brake at every spike, all week. Count how many times you catch it",
        ],
      },
    ],
  },
  {
    id: "week-3",
    part: "The 8 Weeks",
    label: "Week 3 · S",
    title: "Self-Awareness",
    blocks: [
      {
        t: "p",
        text: "SOAR begins. **S is Self-Awareness** — and awareness starts with the stories you live by.",
      },
      {
        t: "p",
        text: "Every man is running internal narratives and identity scripts he did not write: sentences installed by childhood, by heartbreak, by the rooms that raised him, repeated until they sound like his own voice. *I'm too much. I'm not enough. Love leaves. I carry it alone.* This week you learn to hear them as *scripts* — not truth, not you — and a script can be questioned.",
      },
      {
        t: "p",
        text: "The engine is simple: **trigger → meaning → response.** Something happens, you assign it a meaning in a half-second, and you respond to the meaning — not the event. NLP belief excavation digs out the meaning-making. Meta-model questioning asks the questions the script hopes you never ask: *Who says? Every time? What would have to be true for the opposite to be possible?*",
      },
      { t: "p", text: "**This week's terrain:**" },
      {
        t: "list",
        items: [
          "The stories you live by — internal narratives & identity scripts",
          "Triggers → meaning → response: the three-beat engine under every reaction",
          "NLP belief excavation + meta-model questioning",
          "Mirror dialogue — saying the script out loud to the man in the glass",
        ],
      },
      {
        t: "p",
        text: "**The reframe this week trains: THE PAUSE** — the trigger, the meaning, and the response, seen clearly *before* the response is given.",
      },
      {
        t: "p",
        text: "**The pocket tool — the 3-Line Record.** Every night this week: two minutes, three lines in a notebook.",
      },
      {
        t: "list",
        items: [
          "**What happened** — the facts only, one line. (\"She didn't answer for six hours.\")",
          "**What I told myself** — the script, word for word. (\"She's done with me.\")",
          "**What's actually true** — the balanced line the evidence supports. (\"She was at work. Silence is not a verdict.\")",
        ],
      },
      {
        t: "p",
        text: "That's it — no essay, no analysis spiral. Three lines a night teaches your mind to separate the event from the story. After a few weeks it starts doing it in the moment, before the pen even comes out. Second nature is just a practice that moved in.",
      },
      {
        t: "p",
        text: "**Breathwork — The Shift** *(live in WonderSafe™)*. The Shift is box breathing — four counts in, hold, out, hold. It is the pause, trained as a physical skill: a square of breath that holds you in the gap between what happened and what it means.",
      },
      { t: "p", text: "**This week's work:**" },
      {
        t: "list",
        items: [
          "Write down your three loudest identity scripts, word for word",
          "Run each one through the meta-model questions until it loosens",
          "Mirror dialogue, ten minutes: read a script aloud, then answer it as the man you are becoming",
          "The Shift before every hard conversation this week",
        ],
      },
    ],
  },
  {
    id: "week-4",
    part: "The 8 Weeks",
    label: "Week 4 · O",
    title: "Ownership",
    blocks: [
      {
        t: "p",
        text: "**O is Ownership** — radical self-ownership, which is not the same thing as self-blame. Blame says *it's all my fault* and collapses. Ownership says *it's mine to answer* and stands up. One keeps a man small. The other gives him his life back.",
      },
      {
        t: "p",
        text: "This is the week the abandonment and overgiving cycles end. The man who abandons himself first — his needs, his no, his truth — and then overgives to earn a place in other people's lives is running one loop with two faces. The boundary blueprint replaces it: clear lines, stated early, held without apology. And underneath it, the NLP cause–effect reframe — the move from *at effect* (life happens to me) to *at cause* (I am at the helm of my responses, my standards, my life).",
      },
      { t: "p", text: "**This week's terrain:**" },
      {
        t: "list",
        items: [
          "Radical self-ownership vs self-blame — the line between them",
          "Ending abandonment & overgiving cycles",
          "The boundary blueprint — lines drawn before they're tested",
          "NLP cause–effect reframing: from at-effect to at-cause",
          "The \"I choose me\" declaration",
        ],
      },
      {
        t: "p",
        text: "**The reframe this week trains: OWNERSHIP** — the cause–effect reframe, spoken as a sentence you will say out loud this week: *\"I choose me.\"*",
      },
      {
        t: "p",
        text: "**The pocket tool — Proof, Not Promises.** Ownership is not argued into the body; it is *proven* to it. Once this week, run one small test of a belief you are retiring. If the script says *\"my no ends relationships,\"* say one clean no to something small — and watch what actually happens. Did reality match the fear? Write down what reality did. One real outcome outweighs a hundred affirmations, because the subconscious believes evidence, not slogans. Keep the tests small — small enough to win.",
      },
      {
        t: "p",
        text: "**Breathwork — The Shift + first taste of The Vent** *(live in WonderSafe™)*. Keep running The Shift, now applied deliberately *before* boundary moments — the breath first, then the line, held steady. And this week you get your first taste of The Vent, somatic sighs, because ownership surfaces grief: for the years spent at effect. Let it move.",
      },
      { t: "p", text: "**This week's work:**" },
      {
        t: "list",
        items: [
          "Write your boundary blueprint: three lines, in writing, before you need them",
          "Speak the \"I choose me\" declaration aloud, daily, standing",
          "Name one overgiving pattern and close it this week — one real conversation",
        ],
      },
    ],
  },
  {
    id: "week-5",
    part: "The 8 Weeks",
    label: "Week 5",
    title: "Emotional Release",
    blocks: [
      {
        t: "p",
        text: "You cannot rise carrying every old version of yourself. This week, you put them down.",
      },
      {
        t: "p",
        text: "Letting go here is specific work: past versions, people, and pain — each named, each released on purpose. And forgiveness, taught the way this course means it: **forgiveness is nervous-system freedom.** Not a gift you give the person who hurt you — a weight you stop carrying in your own body. The man who will not forgive is not punishing them. He is dosing himself, daily, and calling it justice.",
      },
      {
        t: "p",
        text: "The method is NLP timeline work: you revisit the line of your life from above it — observer, not prisoner — and let the body finish what the story started. Grief that was never completed does not disappear. It waits in the body. This week, it gets to finish.",
      },
      { t: "p", text: "**This week's terrain:**" },
      {
        t: "list",
        items: [
          "Letting go of past versions, people, and pain — named, one by one",
          "Forgiveness as nervous-system freedom",
          "The emotional release ritual",
          "Timeline work (NLP) — the line of your life, seen from above",
        ],
      },
      {
        t: "p",
        text: "**The reframe this week trains: RELEASE** — letting the body finish what the timeline work starts.",
      },
      {
        t: "p",
        text: "**Breathwork — The Vent, full session** *(live in WonderSafe™)*. The Vent is somatic sighs — grief, tension, the exhale of the past. This week it runs at full length, paired with the release ritual. Do not rush it. What comes up is the work, not a distraction from it.",
      },
      { t: "p", text: "**This week's work:**" },
      {
        t: "list",
        items: [
          "The release list: every version, person, and pain you are done carrying — in writing",
          "The release ritual, once, in full: read the list, run The Vent, burn or bury the page",
          "One forgiveness, chosen deliberately — for your freedom, not their comfort",
        ],
      },
    ],
  },
  {
    id: "week-6",
    part: "The 8 Weeks",
    label: "Week 6 · A",
    title: "Alignment",
    blocks: [
      {
        t: "p",
        text: "**A is Alignment** — and alignment is rebuilt self-worth at the level of identity. Not confidence tricks. Not affirmations you don't believe. The deep sentence underneath everything gets replaced: **worth is not performance. Worth is not love returned. Worth is not approval.** Worth is what you started with, before the forgetting.",
      },
      {
        t: "p",
        text: "Identity-level reframing works where behavior change can't reach: a man does not rise above the story he believes about who he *is*. So this week we elicit your values — what actually matters to you, ranked, in your words — and build the Aligned Life Map: your life as it looks when your days are drawn from those values instead of your wounds. Then future-self visualization: you meet the man on the other side of this map, and you let him brief you.",
      },
      { t: "p", text: "**This week's terrain:**" },
      {
        t: "list",
        items: [
          "Rebuilding self-worth — worth ≠ performance, love, or approval",
          "Identity-level reframing (NLP) — change at the level of \"I am\"",
          "Values elicitation — what matters, ranked, in your words",
          "The Aligned Life Map",
          "Future-self visualization",
        ],
      },
      {
        t: "p",
        text: "**The reframe this week trains: WORTH** — the identity-level reframe: *I am not what I do, what I get, or what they think. I am worthy because I am.*",
      },
      {
        t: "p",
        text: "**Breathwork — The Anchor at identity level + Safe Heart Expansion.** The Anchor returns this week, deeper: the same coherent breath, now run as the man you are becoming, not the man escaping pain. Safe Heart Expansion — the slow heart-opening session that trains worth in the body — is being recorded in mrwonderfulhim's voice for this week; until it lands here, run The Anchor twice daily and let the second run be the expansion: breathe into the chest, and stay.",
      },
      { t: "p", text: "**This week's work:**" },
      {
        t: "list",
        items: [
          "Values elicitation, written and ranked — no more than seven",
          "Draw the Aligned Life Map: one page, your life organized by those values",
          "Future-self visualization, then write his briefing to you — one page",
        ],
      },
    ],
  },
  {
    id: "week-7",
    part: "The 8 Weeks",
    label: "Week 7 · R",
    title: "Rise",
    blocks: [
      {
        t: "p",
        text: "**R is Rise.** A man who has seen himself clearly, owned his life, and rebuilt his worth does not rise alone — he rises into connection. This week is conscious love: how an aligned man loves, speaks, and stays.",
      },
      {
        t: "p",
        text: "Secure attachment is not a trait some men are born with; it is an anchor that can be *installed* — a felt sense, in the body, of being safe to stay. This week you audit your relationship patterns honestly, learn the communication scripts that replace the old reactions, and reset the instruments of presence: voice and posture. A man's body enters the room before his words do. And we work the balance — masculine and feminine energy in one man, strength that can hold and softness that can receive, neither apologizing for the other.",
      },
      { t: "p", text: "**This week's terrain:**" },
      {
        t: "list",
        items: [
          "Conscious love & connection — loving from alignment, not survival",
          "Secure attachment anchoring",
          "The relationship pattern audit — your loops in love, on paper",
          "Communication scripts — words for the moments that used to run you",
          "Embodied confidence — the voice & posture reset",
          "Masculine/feminine balance",
        ],
      },
      {
        t: "p",
        text: "**The reframe this week trains: PRESENCE** — *I lead from my heart, at full power, without closing.*",
      },
      {
        t: "p",
        text: "**Breathwork — Heart-Led Power.** The activation breath: standing, presence, voice, embodied confidence — with a governed landing, because power without a landing is just another spike. Heart-Led Power is being recorded in mrwonderfulhim's voice for this week; until it lands here, train presence with The Shift standing — spine tall, breath square, eyes up — before you enter any room that matters.",
      },
      { t: "p", text: "**This week's work:**" },
      {
        t: "list",
        items: [
          "The relationship pattern audit: your last three connections, the loop in each, the common thread",
          "Write your three communication scripts — for conflict, for need, for apology — before you need them",
          "Voice & posture reset daily: stand, breathe, speak one true sentence out loud",
        ],
      },
    ],
  },
  {
    id: "week-8",
    part: "The 8 Weeks",
    label: "Week 8",
    title: "Fully LOADed In The Wonder",
    blocks: [
      {
        t: "p",
        text: "The final week assembles everything into the frame you will carry for life: **LOAD™ — Levels Of Aligned Design.**",
      },
      {
        t: "list",
        items: [
          "**L — Life Direction.** Where your life is pointed, chosen on purpose — the map from Week 6, now your heading.",
          "**O — Original Identity.** Who you were before the forgetting — the man from Week 1, remembered and reclaimed.",
          "**A — Aligned Beliefs.** The beliefs installed across these weeks — worth, ownership, the pause, the reframes — now running as your default settings.",
          "**D — Designed Actions.** Days built from the first three: direction, identity, and beliefs, expressed as what you actually do.",
        ],
      },
      {
        t: "p",
        text: "A life is not found. It is **LOADed** — direction, identity, beliefs, actions, in that order, on purpose. When the order breaks, the man feels it: actions without direction are hustle; beliefs without identity are borrowed; direction without action is a dream. Keep the order and the structure holds.",
      },
      {
        t: "p",
        text: "And make every Designed Action **checkable** — five plain questions, asked of any goal before it counts: *What exactly? How will I know it happened? Can I actually do it from where I stand? Does it serve my Direction? By when?* A goal that survives those five questions is a design. One that doesn't is a wish — and wishes are what survival mode runs on.",
      },
      {
        t: "p",
        text: "**The reframe this week trains: INTEGRATION** — the full stack, run daily, becomes the Daily Wonder Ritual.",
      },
      {
        t: "p",
        text: "**Breathwork — the full stack becomes the Daily Wonder Ritual** *(live in WonderSafe™)*. The Anchor in the morning. The Brake and The Shift as the day demands. The Vent when something needs to leave. The Sleep Landing at night. This is no longer a course exercise — it is how a LOADed man runs his nervous system, every day, from here on.",
      },
      { t: "p", text: "**This week's work:**" },
      {
        t: "list",
        items: [
          "Write your LOAD™ statement: one line each for your Direction, Identity, Beliefs, and the Actions that prove them",
          "Run the Daily Wonder Ritual for seven straight days — the full stack, no skips",
          "Write your personal manifesto — the document this course was always pointing at",
          "The closing ceremony: read the manifesto aloud, once, like a vow",
        ],
      },
      { t: "hr" },
      {
        t: "p",
        text: "Complete the week's work and you have completed **The Heart Reset™**. The Certificate of Completion closes the course — and the man who finishes this does not graduate *from* the work. He graduates *into* it. The ritual is daily now. The Wonder is home.",
      },
      {
        t: "p",
        text: "*You were never lost. Only forgotten. Remember who you are.*",
      },
    ],
  },
  {
    id: "beyond",
    part: "Beyond the Course",
    label: "The Path Ahead",
    title: "The Heart Reset Ecosystem",
    blocks: [
      {
        t: "p",
        text: "The Heart Reset™ does not end at Week 8. It grows — for the man who finished it, and for the people his reset will reach:",
      },
      {
        t: "list",
        items: [
          "**Heart Reset Coach Certification** — train facilitators & leaders; the work, carried further",
          "**Public speaking & workshops** — live transformation; conferences & events",
          "**Corporate emotional wellness** — leadership & emotional intelligence; burnout prevention & alignment",
          "**Wonder Immersions** — deep-healing retreats in destination & sacred spaces",
        ],
      },
      {
        t: "p",
        text: "Stay in the app. The Retention Tier keeps the rooms open — the Intensive, SOAR, the Drama Room — and the WonderSafe™ anchors stay free for every member, forever. Your reset is maintained the way it was built: daily, on purpose, one breath at a time.",
      },
      { t: "hr" },
      {
        t: "p",
        text: "The Heart Reset™ by **mrwonderfulhim™** — Ordained Minister · Master Life Coach · Master NLP · Master Breathwork Coach · IICT Accreditation · CCE ICF International Accreditation · AI and Automation Masters Certification.",
      },
    ],
  },
];
