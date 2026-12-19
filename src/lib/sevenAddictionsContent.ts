/**
 * 7 Addictions You Must Break To Become Your Best Self — full book
 * content for the in-app reader at /portal/library/7-addictions.
 *
 * Generated from the author's final manuscript
 * (files/7-addictions/7-addictions-manuscript.md — 11,916 words:
 * Introduction, Chapters 1–8, Closing, and back matter), by
 * mrwonderfulhim™ (The Wonderful YOU). Access is
 * entitlement-gated by the `book-7-addictions` product key; this
 * module is only imported by the reader page, which renders it solely
 * for members holding that entitlement.
 *
 * Block text keeps the manuscript's inline markdown (**bold**,
 * *italic*); the reader renders those spans.
 */

export type SevenAddictionsBlock =
  | { t: "p"; text: string }
  | { t: "list"; items: string[] }
  | { t: "hr" };

export interface SevenAddictionsSection {
  id: string;
  part: string;
  label: string;
  title: string;
  blocks: SevenAddictionsBlock[];
}

export const SEVEN_ADDICTIONS_SECTIONS: SevenAddictionsSection[] = [
 {
  "id": "introduction",
  "part": "Start Here",
  "label": "Introduction",
  "title": "The Loops Nobody Sees",
  "blocks": [
   {
    "t": "p",
    "text": "Nobody is worried about you."
   },
   {
    "t": "p",
    "text": "Your numbers are solid. Your word is good. When something breaks, you are the call. When a room needs a man to carry it, the room looks at you. From the outside, your life reads like a man who has it handled."
   },
   {
    "t": "p",
    "text": "So let's talk about the part nobody sees."
   },
   {
    "t": "p",
    "text": "Not the dramatic part. There is no dramatic part. That's the problem. The things holding you below your best self are not wrecking your life in public. They are taxing it in private — a few percent at a time, every day, in ways so ordinary you've stopped calling them problems and started calling them personality."
   },
   {
    "t": "p",
    "text": "You check another man's results before you've had coffee, and your own good morning turns sour by comparison."
   },
   {
    "t": "p",
    "text": "You choose the comfortable option so automatically you don't even notice a choice was made."
   },
   {
    "t": "p",
    "text": "You start strong and quietly stop — not with a decision, just with a drift — and you've done it enough times that you no longer fully trust your own commitments."
   },
   {
    "t": "p",
    "text": "Your mind is never actually off. There is always a screen, a feed, a voice, a video — some input standing between you and your own thoughts."
   },
   {
    "t": "p",
    "text": "Your phone is the first thing you touch in the morning and the last thing you touch at night, and it is not close."
   },
   {
    "t": "p",
    "text": "You do three things at once and call it efficiency, while the people in front of you get a fraction of a man."
   },
   {
    "t": "p",
    "text": "And underneath all of it, you are waiting — for the right time, the full picture, the conditions to be perfect — while men with half your ability move."
   },
   {
    "t": "p",
    "text": "This book calls those seven patterns what they behave like: addictions."
   },
   {
    "t": "p",
    "text": "Understand the word the way it's meant here. This is not a book about substances, and it is not about clinical addiction or its treatment. If you are battling a chemical dependency, that is real, it is serious, and it deserves real professional support — get it, without shame and without delay. Nothing in these pages replaces that."
   },
   {
    "t": "p",
    "text": "What this book is about is the other kind of addiction — the everyday kind. A loop you return to even though it costs you. A behavior your system reaches for the way it reaches for anything that delivers a quick hit of relief, control, or numbness. You don't need a substance to live that pattern. You just need a phone, a feed, a couch, an excuse, and a nervous system that prefers the familiar to the free."
   },
   {
    "t": "p",
    "text": "Here is the mechanic underneath all seven: your body is wired to repeat what feels safe and to avoid what feels like threat. Every loop in this book survives because, in the moment you run it, it gives your system something — a hit of information, a hit of ease, a hit of escape. And every loop charges you later, in the currency you care about most: your focus, your confidence, your presence, your years."
   },
   {
    "t": "p",
    "text": "The cost is not that these habits are evil. The cost is arithmetic. A man cannot spend his attention on comparison and still have it for his mission. He cannot spend his evenings numb and still be present for his family. He cannot keep quitting in small, private ways and still believe himself when he makes a big, public promise. The loops are small. The bill is not."
   },
   {
    "t": "p",
    "text": "Each of the next seven chapters takes one loop and does four things with it. It shows you what the addiction looks like inside a high-functioning man's real day — because it will not look like a problem; it will look like Tuesday. It shows you the hook — why your nervous system keeps choosing it. It shows you the true cost, counted honestly. And then it gives you THE BREAK: a concrete protocol, built from a simple practice you can start this week, that begins loosening the loop's grip."
   },
   {
    "t": "p",
    "text": "No hype lives here. You will not be told to overhaul your life by Friday. Loops are not broken by intensity. They are broken by replacement — a new signal, repeated, until the old one stops being the default. Small hinges. Swung daily."
   },
   {
    "t": "p",
    "text": "Then, in Chapter 8, all seven breaks are sequenced into a single 30-day plan, so you are not juggling seven changes at once but installing them one at a time, the way durable change actually happens."
   },
   {
    "t": "p",
    "text": "A word about honesty before we start. You will recognize yourself in these pages, probably in more chapters than you want to. Recognition is not an indictment. Every man running these loops built them for a reason, in a season when they worked. Comparison once kept you hungry. Comfort once kept you sane. Quitting once protected you from real losses. The loops are not proof that you are weak. They are proof that a strategy outlived its season."
   },
   {
    "t": "p",
    "text": "You are not here to be fixed. You are here to be freed from defaults you never consciously chose."
   },
   {
    "t": "p",
    "text": "Read it in order. Run the practices as they come. And when we reach the end, you will find that your best self was never a stranger you had to become."
   },
   {
    "t": "p",
    "text": "He was the man underneath the loops the whole time."
   },
   {
    "t": "p",
    "text": "Let's start with the one that poisons the well before the day even begins."
   }
  ]
 },
 {
  "id": "chapter-1",
  "part": "The Seven Addictions",
  "label": "Chapter 1",
  "title": "Comparison",
  "blocks": [
   {
    "t": "p",
    "text": "**What It Looks Like**"
   },
   {
    "t": "p",
    "text": "It starts before your feet hit the floor."
   },
   {
    "t": "p",
    "text": "You wake up, reach for the phone, and within ninety seconds you have toured three other men's lives. One just closed a deal you have been chasing for a year. One is on a beach with his family while you're looking at a calendar full of other people's emergencies. One — younger than you, less experienced than you — just announced the thing you have been quietly planning in your head for months."
   },
   {
    "t": "p",
    "text": "You haven't had water yet. You haven't had a thought of your own yet. But the verdict is already in: you are behind."
   },
   {
    "t": "p",
    "text": "That is comparison in a high-functioning man's day. It does not look like envy at a party. It looks like research. It looks like \"staying aware of the market.\" It looks like checking the competitor, studying the peer, benchmarking the brother-in-law. It wears a suit and carries a business case."
   },
   {
    "t": "p",
    "text": "Then it follows you. Into the workout, where another man's body becomes the report card on yours. Into the meeting, where a colleague's easy confidence makes your own preparation feel thin. Into your own home, where another family's highlight — the trip, the house, the announcement — quietly re-prices everything you were grateful for at breakfast."
   },
   {
    "t": "p",
    "text": "And it does its real damage in two directions at once."
   },
   {
    "t": "p",
    "text": "First, it rushes you. Comparison leads to rushed goals — targets you never actually chose, set on timelines built from somebody else's chapter. You start sprinting toward a finish line you can't even see, in a race you never entered, and you call the anxiety ambition."
   },
   {
    "t": "p",
    "text": "Second, it starves you. Comparison produces dissatisfaction with a life that, by any honest measure, is working — and underneath the dissatisfaction, the quieter poison: a feeling of inadequacy. Not \"my strategy needs work.\" *I am not enough.* The loop always ends there. That's how you know it's a loop and not information."
   },
   {
    "t": "p",
    "text": "Comparison will zap the joy out of your life if you let it."
   },
   {
    "t": "p",
    "text": "Not some of the joy. The joy. Because joy lives in your actual life — the real morning, the real people, the real progress — and comparison evicts you from your actual life and moves you into an imaginary one where you are always losing."
   },
   {
    "t": "p",
    "text": "**The Hook**"
   },
   {
    "t": "p",
    "text": "Why does a smart man keep drinking from a well he knows is poisoned?"
   },
   {
    "t": "p",
    "text": "Because comparison delivers something your system craves: orientation. The nervous system is always asking where it stands — safe or exposed, ahead or behind, accepted or at risk. For most of human history, that question was answered by a small circle of people you actually knew. Your brain was built to rank you against a village."
   },
   {
    "t": "p",
    "text": "Now it ranks you against the world — against the best day of the best performer in every field, curated, filtered, and posted at the exact moment you are at your most ordinary. Your system cannot tell the difference between the village and the feed. It just keeps score, all day, against opponents who are not even playing your game."
   },
   {
    "t": "p",
    "text": "And there is a hit in it. Don't miss that. Checking gives a small hit of information — *at least now I know where I stand* — and information feels like control. The loop sells you the feeling of doing something about your position while you do nothing about your position. Meanwhile the inadequacy it generates creates urgency, and urgency feels like fuel. Many high-functioning men are, without knowing it, powered by comparison the way an engine is powered by a fire it cannot turn off. It moves them. It also burns the house down slowly."
   },
   {
    "t": "p",
    "text": "**The Cost**"
   },
   {
    "t": "p",
    "text": "Count it honestly."
   },
   {
    "t": "p",
    "text": "Comparison costs you your goals, because borrowed goals never get a man's full commitment — some part of him knows they aren't his, and that part sandbags every hard day. It costs you your timeline, because rushed goals produce rushed decisions, and rushed decisions produce the very setbacks that feed the next round of comparison. It costs you your gratitude, and a man who cannot feel gratitude cannot feel arrival — so he runs a race with no finish line and calls the exhaustion \"the price of success.\" And it costs you your joy, which is not a soft thing. Joy is fuel. The man who cannot enjoy his own life will eventually stop building one and start merely defending one."
   },
   {
    "t": "p",
    "text": "Deepest cost of all: comparison trains inadequacy as an identity. Run the loop long enough and \"I am behind\" stops being a thought and becomes the floor you stand on. Every win gets discounted. Every loss gets framed as proof. That is not humility. That is a man arguing against himself with evidence he collected unfairly."
   },
   {
    "t": "p",
    "text": "**The Break**"
   },
   {
    "t": "p",
    "text": "You will not break comparison by deleting every app and moving to a cabin — and you don't need to. You break it by changing what your system measures you against, and by feeding it a different first input. Here is the protocol."
   },
   {
    "t": "p",
    "text": "**The practice, as given:** Add a simple gratitude practice to your morning and evening routine."
   },
   {
    "t": "p",
    "text": "Do not let the simplicity fool you. Gratitude is not positive thinking. It is a measurement correction. Comparison measures your life against other men's highlight reels. Gratitude measures your life against your own reality — what is actually here, actually working, actually yours. Run it like this:"
   },
   {
    "t": "p",
    "text": "1. **Morning — three specific gratitudes before the phone.** Before any feed, any message, any scoreboard: name three specific things you are grateful for. Specific is the whole game. Not \"my family\" — the way your daughter laughed at dinner last night. Not \"my health\" — the legs that carried you up the stairs without thinking. Specificity forces your brain to search *your* life for evidence, and a brain searching your life for evidence is a brain not searching the feed for verdicts."
   },
   {
    "t": "p",
    "text": "2. **Write them down.** On paper, in a notebook that lives where the phone used to. Writing slows the mind to the speed of honesty. Three lines. Two minutes. This is now the first input of your day — your life gets the first word, not the scoreboard."
   },
   {
    "t": "p",
    "text": "3. **Evening — close the day with your own ledger.** Before bed, write one line answering: *What did I move forward today?* Not what anyone else moved. Yours. Some days the answer is small. Small counts. You are rebuilding the scoreboard, and the new scoreboard only has one player on it."
   },
   {
    "t": "p",
    "text": "4. **Catch and convert.** During the day, when comparison fires — and it will — do not fight it. Name it: *That's the loop.* Then ask the only question that converts it: *What is this showing me that I actually want?* Sometimes comparison is carrying real information about a real desire. Take the desire. Drop the verdict. A desire becomes a goal. A verdict becomes a weight. Same signal — you choose which one you carry."
   },
   {
    "t": "p",
    "text": "5. **Shrink the arena.** Once this week, mute or unfollow the three accounts that hit you hardest. Not forever. As an experiment. Notice what happens to your mornings when the village gets small again. Your nervous system was built for a village. Give it one."
   },
   {
    "t": "p",
    "text": "Run the gratitude practice for seven days before you judge it. The loop took years to install. Give the replacement a week to show you what a morning feels like when your own life gets measured first."
   },
   {
    "t": "p",
    "text": "Your best self is not on the other side of another man's results."
   },
   {
    "t": "p",
    "text": "He is on the other side of your own attention — and attention is exactly what the next addiction has been stealing."
   }
  ]
 },
 {
  "id": "chapter-2",
  "part": "The Seven Addictions",
  "label": "Chapter 2",
  "title": "Comfort",
  "blocks": [
   {
    "t": "p",
    "text": "**What It Looks Like**"
   },
   {
    "t": "p",
    "text": "Comfort never announces itself as a decision. That's why it wins."
   },
   {
    "t": "p",
    "text": "It looks like the route you always take. The meal you always order. The conversation you almost have with your wife — the real one, about what's actually wrong — that gets traded, at the last second, for the safer one about schedules and groceries."
   },
   {
    "t": "p",
    "text": "It looks like the workout that stays exactly hard enough to count and never hard enough to change you. The business idea that lives permanently in the \"someday\" folder because the first step would be awkward. The application never sent. The call never made. The price never raised. The boundary never set — because setting it would cost you a difficult ten minutes, and comfort will pay almost any long-term price to avoid a difficult ten minutes."
   },
   {
    "t": "p",
    "text": "Watch a high-functioning man's day closely and you'll see it: he is not lazy. He works. He carries weight. But the weight he carries is almost always *familiar* weight. He will lift the heavy thing he knows how to lift a thousand times before he touches the light thing he doesn't — the new skill, the exposed attempt, the honest sentence. Comfort is not the absence of effort. It is effort, carefully fenced inside the known."
   },
   {
    "t": "p",
    "text": "The comfort zone is where dreams go to die."
   },
   {
    "t": "p",
    "text": "Not where they are killed — where they *go to die*, slowly, of old age, unfed. A dream doesn't usually die in a dramatic failure. It dies of postponement. It dies of \"not yet\" repeated for a decade by a man who was never once uncomfortable enough to be forced into it."
   },
   {
    "t": "p",
    "text": "**The Hook**"
   },
   {
    "t": "p",
    "text": "Comfort is the oldest addiction on this list, because it is wired into the machinery itself. Your nervous system's first job is not your growth. It is your survival. And to a survival system, *familiar* reads as *safe* and *new* reads as *threat* — not metaphorically. The body genuinely processes the unfamiliar pitch, the new room, the exposed attempt, with some of the same alarm it reserves for physical danger. Heart up. Breath short. A quiet internal voice making an excellent case for going back to what's known."
   },
   {
    "t": "p",
    "text": "That voice sounds like wisdom. It says: *Be smart. Be patient. Don't be reckless. Wait until you're ready.* Sometimes it's even right. But notice when it speaks: it speaks at the exact edge of growth, every time, and it almost never speaks when you're settling. A guidance system that only ever steers you home is not guidance. It's a fence."
   },
   {
    "t": "p",
    "text": "And comfort pays immediately — that's the hook's barb. Discomfort costs now and pays later. Comfort pays now, in relief, and bills you later, in years. Your system, which is built to optimize the next five minutes, will choose relief every time unless the man overrides it on purpose. Nobody drifts into an extraordinary life, because drifting is the one thing comfort does perfectly."
   },
   {
    "t": "p",
    "text": "Understand this clearly: the goal is not to live uncomfortable. The goal is to stop letting comfort make your decisions. There is a difference between a man who rests in his comfort zone and a man who is *ruled* by it."
   },
   {
    "t": "p",
    "text": "**The Cost**"
   },
   {
    "t": "p",
    "text": "The cost of comfort is the slowest bill on this list, and the largest."
   },
   {
    "t": "p",
    "text": "It costs you the edge — literally. Skill, confidence, and capacity all grow the same way muscle does: at the edge of current ability, under load slightly beyond the familiar. A life arranged to avoid that edge is a life arranged to stop growing, and a man who has stopped growing does not stay the same. He declines, at a rate too slow to notice and too steady to argue with."
   },
   {
    "t": "p",
    "text": "It costs you your self-respect, in a quiet way. Every avoided edge is a small piece of evidence that you cannot be trusted with hard things — and you are keeping score even when you pretend you aren't. Men don't usually lose confidence in one big failure. They lose it in a hundred small retreats."
   },
   {
    "t": "p",
    "text": "And it costs you the dream itself, at compound interest. The business not started at thirty-five is a different business at forty-five — sometimes a better one, often a buried one. The conversation not had this year becomes the distance nobody can explain in ten years. Comfort's price is never the price on the tag. It's the price plus the years."
   },
   {
    "t": "p",
    "text": "**The Break**"
   },
   {
    "t": "p",
    "text": "You don't need to jump off a cliff. Read the original instruction again:"
   },
   {
    "t": "p",
    "text": "You don't need to jump off a cliff, but you do need to push yourself a little closer to the edge."
   },
   {
    "t": "p",
    "text": "A little closer. That phrase is the whole protocol. Growth is not found at the cliff's edge or in the middle of the couch. It's found one step past familiar — repeated until the new step becomes familiar and you take the next one."
   },
   {
    "t": "p",
    "text": "**The practice, as given:** Use the 85% Rule — learning is optimized when we get things right about 85% of the time."
   },
   {
    "t": "p",
    "text": "That rule is a calibration tool. If you are succeeding at everything you attempt, you are not at your edge — you're performing inside your fence, and the 100% success rate is the proof. If you are failing at everything, you've jumped too far and your system will retreat to the couch for a month. At roughly 85% success, the load is real, the growth is real, and the failure rate is survivable. Run the break like this:"
   },
   {
    "t": "p",
    "text": "1. **Pick one arena.** Not your whole life. One: the gym, the business, the conversation, the craft. The arena where you know — honestly — you've been coasting."
   },
   {
    "t": "p",
    "text": "2. **Set the 85% dose.** Define one action in that arena that you would succeed at about 85% of the time. In the gym, it's the weight or the distance slightly past comfortable. In business, it's the pitch to the client one level above your usual. In your marriage, it's the honest sentence you've been editing for a month. If you're sure you'll nail it, it's too small. If you're sure you'll fail, it's too big. Calibrate until it's *probably, but not certainly.*"
   },
   {
    "t": "p",
    "text": "3. **Do it daily, small.** One edge action a day in that arena. Five minutes counts. The size matters less than the signal: *we go toward the edge now; it's what we do.*"
   },
   {
    "t": "p",
    "text": "4. **Log the attempts, not just the wins.** Keep a simple tally this week: edge actions attempted, landed, missed. You are aiming for the ratio, not perfection — a week of all wins means raise the dose; a week of all misses means lower it. The log turns a vague intention into a calibrated practice."
   },
   {
    "t": "p",
    "text": "5. **Rest on purpose.** Comfort chosen deliberately, after the edge, is recovery — and recovery is part of the program. Comfort chosen *instead* of the edge is the addiction. Same couch. Different man on it. Learn to feel the difference, because your whole life will be decided by it."
   },
   {
    "t": "p",
    "text": "Run the 85% Rule in one arena for seven days. By the end of the week you will have something comfort never gives you: fresh evidence that you can do hard things and survive them."
   },
   {
    "t": "p",
    "text": "And you will need that evidence — because the next addiction is the one that shows up the first time the edge gets expensive."
   }
  ]
 },
 {
  "id": "chapter-3",
  "part": "The Seven Addictions",
  "label": "Chapter 3",
  "title": "Quitting",
  "blocks": [
   {
    "t": "p",
    "text": "**What It Looks Like**"
   },
   {
    "t": "p",
    "text": "You don't think of yourself as a quitter. That's the first thing to understand. Quitters, in your mind, are dramatic — they storm out, they give up, they quit on the spot."
   },
   {
    "t": "p",
    "text": "Your quitting is quieter than that."
   },
   {
    "t": "p",
    "text": "It looks like the program you started in January that faded by March — not abandoned in a decision, just... not done anymore, the way a path disappears under grass. It looks like the book half-read, the course at 60%, the language app with the 200-day streak that now lives deleted. It looks like the difficult conversation that got postponed until postponing became the answer. It looks like the standard you set for yourself in a moment of clarity — and the smaller standard you quietly renegotiated at the first hard week, alone, without telling anyone a negotiation had taken place."
   },
   {
    "t": "p",
    "text": "High-functioning men rarely quit the big things in public. They keep the job, keep the marriage certificate, keep the membership. What they quit is the *pursuit inside the thing* — the effort to make it excellent, honest, alive. The body stays. The commitment leaves. From the outside, nothing changed. From the inside, the man knows: he has a graveyard of almosts, and he visits it more than he admits."
   },
   {
    "t": "p",
    "text": "Here is the detail that makes it an addiction and not just a habit: quitting pays. The moment you quietly stop, the pressure stops. The discomfort of falling short, of being a beginner, of being seen trying and not yet succeeding — gone, instantly. Relief, on demand. Your system learns what every addict's system learns: *when it gets hard, there is a door, and the door works.*"
   },
   {
    "t": "p",
    "text": "So the door gets used earlier each time. The first program got three months. The next got six weeks. Eventually a man can quit in the first hard hour — and eventually he stops starting at all, because why begin what you'll abandon? That is the end stage of this loop: not a man who quits, but a man who no longer believes his own beginnings."
   },
   {
    "t": "p",
    "text": "**The Hook**"
   },
   {
    "t": "p",
    "text": "Why does a capable man — a man who has finished hard things, who carries real responsibility — keep walking away from his own commitments?"
   },
   {
    "t": "p",
    "text": "Because quitting is rarely about the thing being quit. It's about what continuing would require him to feel. Staying means being a beginner in public. Staying means slow progress that can't be posted. Staying means the gap between who he is and who he said he'd be stays open and visible, day after day, with no guarantee it closes. The nervous system reads that gap as exposure — and exposure, to a survival system, is threat."
   },
   {
    "t": "p",
    "text": "Quitting resolves the threat instantly. Not by closing the gap — by deleting it. No goal, no gap. No standard, no shortfall. The system gets to feel competent again, at the price of the future it was building. And because the quit is quiet — no announcement, no witness — there is no social cost to balance the relief. It is the cheapest drug on this list: private, instant, and deniable."
   },
   {
    "t": "p",
    "text": "There's one more hook, and it's the deepest: many men quit *pre-emptively*, at the exact moment a thing starts to matter. As long as it doesn't matter, failure is cheap. The moment it matters — the moment the business, the body, the marriage becomes a real measure of the man — the stakes become unbearable, and quitting becomes the system's way of keeping an alibi: *I could have, if I'd really tried.* Hear this plainly: the alibi is the addiction. A man will protect the story that he *could have* for decades, at the price of ever finding out."
   },
   {
    "t": "p",
    "text": "**The Cost**"
   },
   {
    "t": "p",
    "text": "The only way to guarantee failure is to quit."
   },
   {
    "t": "p",
    "text": "That sentence is arithmetic, not motivation. Every pursuit a man stays in keeps its chance alive; the chance may be small, the road may be long, but it is not zero. The quit is the only move that takes the chance to exactly zero — permanently, for that pursuit, by his own hand."
   },
   {
    "t": "p",
    "text": "And the inverse is just as true, and far more hopeful: simply staying in the game long enough will put you ahead of most people. Not because most people lack talent. Because most people quit — at the first plateau, the first embarrassment, the first season where effort and results don't match. The field thins itself. The man who is still standing in year three is not always the most gifted man who started. He is simply the one who didn't leave."
   },
   {
    "t": "p",
    "text": "But the deepest cost of quitting is not any single abandoned pursuit. It's what the pattern does to the man's belief in himself. Every quiet quit is a broken promise, and the man was the witness. Over years, his word to himself loses value — he hears his own commitments the way you'd hear a forecast from a source that's always wrong: politely, and without changing any plans. A man who cannot trust his own word cannot lead himself, and a man who cannot lead himself will eventually stop being trusted by everyone watching — his team, his wife, his children — because they learned what he taught them: his beginnings are weather, not climate."
   },
   {
    "t": "p",
    "text": "**The Break**"
   },
   {
    "t": "p",
    "text": "You do not fix a quitting pattern with a bigger burst of motivation. Motivation is what got you started the last twelve times. You fix it by making quitting *cost something real* and staying *simple enough to survive a bad week*. Here is the protocol."
   },
   {
    "t": "p",
    "text": "**The practice, as given:** Commit to something and give your friend $100. If you quit — they get to keep the money."
   },
   {
    "t": "p",
    "text": "Do not smile past this. It is the most honest tool in this chapter, because it repairs the exact break in the machine: right now, quitting is free and staying is expensive. The $100 flips the wiring. Run it precisely:"
   },
   {
    "t": "p",
    "text": "1. **Choose ONE commitment.** Small enough to be unmistakably doable, specific enough to be unmistakably checkable. Not \"get in shape.\" *\"Train Monday, Wednesday, Friday at 6 a.m. for the next 30 days.\"* Not \"work on the business.\" *\"Ninety minutes on the offer, every weekday, before messages.\"* One commitment. One arena. This is a rep, not a life overhaul."
   },
   {
    "t": "p",
    "text": "2. **Define quitting in writing.** Before you start, write down exactly what counts as quitting — missing two sessions in a week, say — and what counts as a legitimate pause (illness, a family emergency). Quitting thrives in vagueness. Define it while you're strong, so the weak moment doesn't get to renegotiate."
   },
   {
    "t": "p",
    "text": "3. **Hand over the money — actually hand it over.** Cash or transfer, today, to a friend who will actually keep it. Tell him the terms out loud: *If I quit before the date, the money is yours. Don't give it back. Don't accept my excuses — I will have good ones.* Choose a friend who respects you enough to refuse your future negotiations. The money has to be gone enough to hurt and small enough to be safe. A hundred dollars. Real, but not rent."
   },
   {
    "t": "p",
    "text": "4. **Make the finish line visible.** Thirty days, marked on a calendar you see daily. Every day you keep the commitment, cross the day off where you can see it. You are building the one asset this addiction has been stealing: a visible streak of kept promises to yourself."
   },
   {
    "t": "p",
    "text": "5. **When you want to quit — and you will — use the 24-hour rule.** You are allowed to quit. Tomorrow. If, after 24 hours, with the urge slept on and the money counted, you still choose to stop, stop with your eyes open and pay like a man. What you will find is that almost no urge survives the night. The loop needs the quit to happen *now*, in the feeling. Delay is its natural predator."
   },
   {
    "t": "p",
    "text": "Finish the thirty days. Then do the most important part: stand there, at the end of a kept commitment, with your money coming back to you, and notice what you actually bought. Not the result — results vary. You bought *proof*. Proof that your word to yourself can be good again."
   },
   {
    "t": "p",
    "text": "That proof is the currency your best self runs on. And you're going to need to be able to focus it — which is hard, when the next addiction has been fragmenting your attention for years."
   }
  ]
 },
 {
  "id": "chapter-4",
  "part": "The Seven Addictions",
  "label": "Chapter 4",
  "title": "Distraction",
  "blocks": [
   {
    "t": "p",
    "text": "**What It Looks Like**"
   },
   {
    "t": "p",
    "text": "Answer this honestly, the way the original question was asked:"
   },
   {
    "t": "p",
    "text": "Do you distract yourself from real life? Not including sleep — is there ever a time when you're not watching, listening, or consuming some kind of information?"
   },
   {
    "t": "p",
    "text": "Run the audit on a normal day. You wake to a phone. The news or a feed plays while you dress. A podcast fills the drive — not because you chose it, but because silence in a car feels like a malfunction. Work is a river of messages, meetings, and tabs. The gym has a screen. Lunch has a screen. The evening has the big screen, with the small screen in your hand during the slow parts. The last thing your eyes touch before sleep is a feed."
   },
   {
    "t": "p",
    "text": "There is no gap. Not one unfilled minute. And that is precisely the point — though you never decided it. Somewhere along the way, *input became the default state of your mind*, and stillness started to feel like an error condition."
   },
   {
    "t": "p",
    "text": "Watch what happens in the rare moments a gap appears. In an elevator, in a line, in the thirty seconds while the coffee brews — feel the hand move. It moves on its own, the way a tongue finds a sore tooth. Nobody chooses it. That's the tell. When a behavior runs without a decision, you are no longer looking at a habit you have. You are looking at a loop that has you."
   },
   {
    "t": "p",
    "text": "For the high-functioning man, distraction wears its best disguise yet: it looks like being informed. Like staying sharp, staying current, staying connected. Some of it is. But be honest about the ratio. For every minute of input that made you better at your work or your life, there are twenty that made you nothing but *occupied* — filled, stimulated, and strangely less able to hear your own thoughts than when the day started."
   },
   {
    "t": "p",
    "text": "**The Hook**"
   },
   {
    "t": "p",
    "text": "Distraction is not really about the content. It's about what the content keeps you from having to feel."
   },
   {
    "t": "p",
    "text": "An unfilled mind drifts toward what's unresolved: the decision you've been avoiding, the grief that hasn't been processed, the quiet suspicion that your life — successful as it looks — is not the one you meant to build. Those thoughts arrive in silence the way weather arrives over water. Input is how a man keeps the sky permanently noisy so the weather never lands."
   },
   {
    "t": "p",
    "text": "Your nervous system is an accomplice. It prefers stimulation to stillness for the same reason it prefers comfort to the edge: stillness is where the unresolved lives, and the system reads unresolved as unsafe. So it reaches for the feed the way it reaches for anything that changes the internal state quickly. And the feed is engineered to reward the reach — variable, novel, endless. A hit of newness every few seconds. Your brain's reward chemistry cannot tell the difference between *learning something that matters* and *being startled by something new*. It just registers: input good, silence risky, reach again."
   },
   {
    "t": "p",
    "text": "Underneath it all is a quieter fear, and many men feel it the first time they sit in real silence: *if I stop consuming, I might have to start hearing — and I'm not sure I want to know what I think.* The loop's deepest service is that it lets a man reach fifty without ever having to sit alone in a room with his own life and listen to what it says."
   },
   {
    "t": "p",
    "text": "**The Cost**"
   },
   {
    "t": "p",
    "text": "The first cost is your own mind. A man who never has an unfilled minute never has an original thought — not because he isn't capable, but because original thoughts are born in the gaps: in the shower, on the walk, in the bored stare out the window that distraction has abolished. You are consuming the conclusions of ten thousand strangers and calling it thinking, while the one mind that knows your actual life never gets the floor."
   },
   {
    "t": "p",
    "text": "The second cost is emotional, and it's heavier. What is never felt is never finished. The avoided decision stays avoided. The unprocessed loss goes underground and starts making decisions for you — in your temper, in your numbness, in the flat feeling you call being tired. Distraction doesn't delete pain. It defers it, with interest, to a body that eventually collects in the middle of the night or the middle of a marriage."
   },
   {
    "t": "p",
    "text": "The third cost is presence. You cannot be somewhere your attention isn't. Every filled gap is practice at being elsewhere — and a man who has practiced being elsewhere ten thousand times becomes, reliably, a man who is elsewhere: at dinner, in conversation, in the moments his children will remember and he will not, because he wasn't actually there for them."
   },
   {
    "t": "p",
    "text": "**The Break**"
   },
   {
    "t": "p",
    "text": "You break distraction the way you break every loop in this book: not by willpower against the whole day, but by installing a small, protected gap and defending it until your system learns that silence is not an emergency."
   },
   {
    "t": "p",
    "text": "**The practice, as given:** Schedule two 15-minute blocks each day to do NOTHING. No inputs. No distraction."
   },
   {
    "t": "p",
    "text": "Read that again. Not meditate. Not journal. Not optimize. *Nothing.* This practice looks like the easiest one in the book and is, for most high-functioning men, the hardest — which is exactly the diagnosis. Run it precisely:"
   },
   {
    "t": "p",
    "text": "1. **Put the two blocks on the calendar like meetings.** Mid-morning and late afternoon work for most men; what matters is that they are scheduled, not \"when I get a chance\" — you will never get the chance, because the loop eats chances. Fifteen minutes, twice a day, with the same status as a client call."
   },
   {
    "t": "p",
    "text": "2. **Remove the inputs physically.** Phone in another room or face down in a drawer — not silenced in your pocket; your system can feel it there. No music, no podcast, no book, no screen. Sit, stand, or walk slowly. Walking is allowed and helps many men; the rule is no input, not no motion."
   },
   {
    "t": "p",
    "text": "3. **Expect the itch, and don't obey it.** Around minute three, the urge to check something will arrive dressed as an important thought: *I should write that down. I should check that message.* Let it pass. You are not doing nothing badly — the discomfort *is* the practice. You are teaching a nervous system that an unfilled minute is survivable. Every block you finish is evidence."
   },
   {
    "t": "p",
    "text": "4. **Let whatever comes, come.** Thoughts will surface — including the unresolved ones. You don't have to solve them in the block. Just notice: *that's still in there.* Some men finish a block and write one line afterward about what surfaced. That line, over weeks, becomes a map of everything the noise was covering."
   },
   {
    "t": "p",
    "text": "5. **Guard the edges of the day.** Once the two blocks are established, notice the gaps the loop fills automatically — the elevator, the line, the coffee brewing. Leave one of them empty each day. Don't reach. Just stand there like a man who owns his own attention."
   },
   {
    "t": "p",
    "text": "Two weeks of this and something quiet happens: your own thoughts start arriving again — in the blocks at first, then in the shower, on the drive, in the middle of ordinary days. Ideas about your actual life. The loop was never giving you the world. It was keeping you from your mind."
   },
   {
    "t": "p",
    "text": "But there is a delivery device for distraction more powerful than all the others combined, and it is in your pocket right now. Time to deal with it directly."
   }
  ]
 },
 {
  "id": "chapter-5",
  "part": "The Seven Addictions",
  "label": "Chapter 5",
  "title": "Your Phone",
  "blocks": [
   {
    "t": "p",
    "text": "**What It Looks Like**"
   },
   {
    "t": "p",
    "text": "You knew it was coming."
   },
   {
    "t": "p",
    "text": "It is the first thing you touch in the morning — before water, before your wife, before a single thought that is actually yours. It is the last thing you touch at night, its light the final image your brain files before sleep. In between, it interrupts everything: the meal, the conversation, the work, the workout, the moment your kid is mid-sentence. It buzzes, and a room full of adults watches a grown man break eye contact with his own family because a pocket vibrated."
   },
   {
    "t": "p",
    "text": "Run your own numbers if you doubt it. Your phone keeps them for you: the pickups, the screen hours, the notifications. Most high-functioning men, the first time they actually look, go quiet. Not because the number is the worst they've seen — because they realize those hours were not taken from nothing. They were taken from sleep, from presence, from books and boards and businesses and children. From the life the phone was supposedly helping them run."
   },
   {
    "t": "p",
    "text": "And notice the shape of the use. You do not pick it up with a purpose most of the time. You pick it up the way a smoker reaches — automatically, in transitions, in micro-moments of boredom or discomfort. Waiting rooms. Red lights. The thirty seconds after a hard email. The pause in a conversation. The phone is not a tool you use. It is a reflex you have."
   },
   {
    "t": "p",
    "text": "Phone addiction is real, and dangerous."
   },
   {
    "t": "p",
    "text": "Dangerous not because the device is evil — it runs your business, carries your family, maps your world. Dangerous because of *position*. Whatever a man touches first owns his morning. Whatever he touches last owns his night. And whatever interrupts him a hundred times a day owns his attention in between. Right now, for most men, a device designed by other people, optimized for other people's profits, holds all three positions in his life."
   },
   {
    "t": "p",
    "text": "**The Hook**"
   },
   {
    "t": "p",
    "text": "The phone is the perfect loop because it stacks every hook in this book into one object."
   },
   {
    "t": "p",
    "text": "It is comparison, on demand (Chapter 1). It is comfort — the easy scroll instead of the hard thing (Chapter 2). It is the quit button on every uncomfortable feeling: bored, reach; anxious, reach; lonely, reach; uncertain, reach (Chapter 3). It is distraction with infinite supply (Chapter 4). And it pays out in the exact currency the brain is built to chase: novelty, social signals, small unpredictable rewards — the same variable-reward pattern that makes a slot machine compelling, except this machine also holds your calendar, so you can call the compulsion *productivity*."
   },
   {
    "t": "p",
    "text": "But the deepest hook is the simplest: the phone has become the gatekeeper of your states. It decides what your brain does first (input from the world) and last (input from the world). A man who never begins or ends a day inside his own mind is a man whose mind is, functionally, rented. The first hour of the morning sets the nervous system's opening bid — reactive or grounded, scattered or aimed. Hand that hour to a feed and you start every day in response mode, answering the world's priorities before you've remembered your own. Hand the last hour to the feed and you carry the world's noise into your sleep, and wake up having never fully stood down."
   },
   {
    "t": "p",
    "text": "**The Cost**"
   },
   {
    "t": "p",
    "text": "Count it in the three currencies it takes."
   },
   {
    "t": "p",
    "text": "It takes your mornings. The first hour is the rudder of the day; a reactive first hour makes a reactive day, and a man who spends his days reacting spends his life on other people's agendas. It takes your nights. The last hour is the doorway to sleep; a stimulated last hour makes shallow sleep, and shallow sleep makes everything in this book harder — the loops all grip tighter on a tired brain. And it takes your presence, in installments too small to protest: the glance down during your son's story, the half-listened sentence your wife stops repeating, the idea that died because a notification arrived in its first fragile second."
   },
   {
    "t": "p",
    "text": "Add it up and the cost is not hours. It is authorship. A man's life is built from what his attention builds, and attention surrendered by reflex is a life being built by default — by feeds, by alerts, by whoever shouts loudest in the pocket."
   },
   {
    "t": "p",
    "text": "**The Break**"
   },
   {
    "t": "p",
    "text": "You do not need to throw the phone in a lake. You need to demote it — from gatekeeper to tool. The break is built on two walls, one at each end of the day, exactly as given."
   },
   {
    "t": "p",
    "text": "**The practice, as given:**"
   },
   {
    "t": "p",
    "text": "1. **Turn your phone off 1 hour before bed.**"
   },
   {
    "t": "p",
    "text": "2. **Don't turn it on for 1 hour after you wake.**"
   },
   {
    "t": "p",
    "text": "Your life will transform before your eyes."
   },
   {
    "t": "p",
    "text": "Not because two hours is magic — because of *which* two hours they are. You are reclaiming the doorway in and the doorway out. Run the walls like this:"
   },
   {
    "t": "p",
    "text": "1. **Set the off-time as an appointment.** One hour before bed, the phone goes off — off, not silenced — and it charges outside the bedroom. Buy a cheap alarm clock so the \"I need it for my alarm\" argument dies on day one. Tell your family and your key people the window, once, so nobody's emergency fantasy keeps the phone on the pillow. Real emergencies have a way of reaching a house; imagined ones just have a way of reaching you."
   },
   {
    "t": "p",
    "text": "2. **Fill the evening hour with the day you actually had.** This hour is where the 7 Signs work lives, if you're running it — the long exhale, the closing of the loop. Talk. Read something printed. Sit with your people unmediated. The first nights will feel strangely long. That length is what an evening used to be. It is not empty time. It is your time, returned."
   },
   {
    "t": "p",
    "text": "3. **Own the morning hour.** Wake, and for one hour the phone stays off. This is the hour for the gratitude practice from Chapter 1, for movement, for the plan of the day written by you before the world submits its requests. When you finally turn the phone on, you will notice something: the world survived without you, and almost nothing in it needed you at 6:03 instead of 7:00."
   },
   {
    "t": "p",
    "text": "4. **Expect the reach, and let it teach you.** You will reach for a phone that isn't there, in both windows, for days. Each reach is the loop showing you its wiring. Don't shame it. Count it. The reaches get fewer, then rarer, then funny. That progression *is* the break happening."
   },
   {
    "t": "p",
    "text": "5. **After seven days, tighten one daytime screw.** Not ten. One: no phone at meals, or no phone in the car, or notifications cut to calls and messages from real people only. One screw a week. The walls hold the ends of the day; the screws slowly take back the middle."
   },
   {
    "t": "p",
    "text": "Seven days behind these two walls and most men report the same discovery, in almost the same words: the hours were *in there* the whole time. The morning has a mind in it. The evening has a family in it. Neither needed to be created — only unblocked."
   },
   {
    "t": "p",
    "text": "You now have your attention back for whole hours at a time. The next question is what you do inside a single hour — because the next addiction can split one hour into worthless pieces without taking a single one away."
   }
  ]
 },
 {
  "id": "chapter-6",
  "part": "The Seven Addictions",
  "label": "Chapter 6",
  "title": "Multitasking",
  "blocks": [
   {
    "t": "p",
    "text": "**What It Looks Like**"
   },
   {
    "t": "p",
    "text": "You are on the call, and you are also answering the message. You are in the meeting, and you are also clearing the inbox under the table. You are \"watching\" your kid's game through a phone you are also scrolling. You are driving with a podcast, eating with a screen, working with fourteen tabs open and three conversations running — and if anyone asks, you have a word for all of it: *efficient*."
   },
   {
    "t": "p",
    "text": "Multitasking in a high-functioning man's day doesn't look like chaos. It looks like capacity. He is the man who can handle it all at once, and he has the output to prove it — a wide, shallow river of things getting done."
   },
   {
    "t": "p",
    "text": "But sit with him for one honest hour and watch the texture of it. The email gets read twice because the first read happened during a sentence someone was saying to him. The report takes an hour because it was written in nine fragments between alerts. The conversation with his wife restarts three times because his attention left twice. Nothing gets all of him, so everything takes longer, lands softer, and satisfies less. He ends the day exhausted from motion and strangely unable to name what actually got finished."
   },
   {
    "t": "p",
    "text": "And the original instruction in the draft names it without flinching:"
   },
   {
    "t": "p",
    "text": "Whether it be writing, reading, or even watching a movie — half-focusing leads to half-assing."
   },
   {
    "t": "p",
    "text": "Even leisure gets split now. The movie plays while the phone scrolls. The book is read in the gaps of the feed. A man can spend an entire evening \"relaxing\" and rise from the couch unrested, because his attention never once landed anywhere long enough to restore him."
   },
   {
    "t": "p",
    "text": "**The Hook**"
   },
   {
    "t": "p",
    "text": "Here is the mechanic your system never told you: the brain does not actually multitask. What it does is *switch* — rapidly, expensively, and with a tax on every switch. Each jump from the call to the message to the tab costs a small payment of focus and leaves a residue of the last task smeared across the next one. Switch all day and you spend the day paying taxes on attention you never get to spend."
   },
   {
    "t": "p",
    "text": "So why does a smart man keep doing something that measurably makes him worse at everything?"
   },
   {
    "t": "p",
    "text": "Because switching *feels* like working. Motion is the most convincing costume effort owns. The man answering four things at once feels productive in a way the man doing one thing quietly does not — even when the quiet man finishes more, better, and sooner. Your nervous system, once again, is optimizing for the feeling of the next five minutes: the small hit of *handled it* that comes with every reply fired off, every tab closed, every ball kept in the air. Multitasking is distraction wearing a productivity badge — the loop from Chapter 4, promoted into the office and given a salary."
   },
   {
    "t": "p",
    "text": "There is also fear under it, if we're honest. To do one thing fully is to be *findable* by it — to sit in the hard paragraph, the difficult conversation, the slow problem, with nowhere else to be. Splitting attention is an escape hatch installed in every moment: the instant one task gets heavy, another tab offers relief. The man isn't managing his workload. He's managing his discomfort, one switch at a time."
   },
   {
    "t": "p",
    "text": "**The Cost**"
   },
   {
    "t": "p",
    "text": "The first cost is quality, and it compounds silently. Half-focused work carries errors the focused man doesn't make, and the errors arrive later as rework, apologies, and quiet doubts about his competence — his and other people's. The man who is known for doing everything is rarely the man trusted with the one thing that matters most."
   },
   {
    "t": "p",
    "text": "The second cost is time, which is the great irony: the practice adopted to save time wastes it wholesale. Every task stretched across fragments takes longer than the same task taken whole. Men routinely spend three hours doing what one unbroken hour would have finished — and then conclude they need to multitask *more*, because look how behind they are."
   },
   {
    "t": "p",
    "text": "The third cost is the one nobody invoices: depth. The best things in a man's life do not yield to partial attention. Not the strategy that would change the business. Not the conversation that would change the marriage. Not the presence that makes a child feel known. Depth only opens to a man who stays. A life lived at half-focus is not half as good — it is a different, thinner life, in which the man is everywhere in general and nowhere in particular, and the people who love him learn to stop bringing him the parts of themselves that require all of him."
   },
   {
    "t": "p",
    "text": "**The Break**"
   },
   {
    "t": "p",
    "text": "The break for multitasking is embarrassingly simple to state and genuinely demanding to run — which is how you know it's the real one."
   },
   {
    "t": "p",
    "text": "**The practice, as given:** Commit your full focus to whatever you're doing."
   },
   {
    "t": "p",
    "text": "Whatever you're doing. The email gets the whole man. The conversation gets the whole man. The movie gets the whole man. Run it as a protocol, not a wish:"
   },
   {
    "t": "p",
    "text": "1. **Work in single-task blocks.** Take your most important task of the day and give it one unbroken block — start with 25 minutes. One tab, one document, one problem. Phone in another room (you built that muscle in Chapter 5 — use it). Everything else waits outside the door of the block like it used to wait outside the door of an office."
   },
   {
    "t": "p",
    "text": "2. **Park the intrusions, don't chase them.** Keep a notepad beside you. When the switch-urge arrives carrying an \"important\" thought — *check the quote, answer that message* — write it on the pad and return to the block. The pad is a promise to your brain that nothing will be lost, which removes its excuse for switching. Most parked items, read later, were never urgent. Some were never even important."
   },
   {
    "t": "p",
    "text": "3. **Close the loop before you open the next.** Finish the email before the call. Finish the call before the report. Teach your system the feeling it has been avoiding and secretly craving: *done.* One thing, completely done, delivers a satisfaction no amount of juggling can counterfeit."
   },
   {
    "t": "p",
    "text": "4. **Give people the same block treatment.** One conversation at a time, phone face-down or gone. When your kid talks, the whole man listens. When your wife talks, the whole man listens. You will be startled by how different your relationships feel when the people in them stop competing with a screen for your eyes. Presence is not a personality trait. It is an allocation decision, made one conversation at a time."
   },
   {
    "t": "p",
    "text": "5. **Let rest be single-tasked too.** Watch the movie — just the movie. Eat the meal — just the meal. The man who cannot single-task his pleasure will not single-task his work, because the muscle is the same muscle. Rest taken whole restores. Rest taken in fragments is just slower distraction."
   },
   {
    "t": "p",
    "text": "Run single-task blocks for a week and measure the only metric that matters: how much actually gets *finished*. Not touched. Not advanced. Finished. The results argue better than this chapter can."
   },
   {
    "t": "p",
    "text": "Six loops down, in a sense — because the man who can focus whole hours on one thing, with his phone behind walls and his attention un-split, is a man ready to move. Which raises the question this whole book has been walking toward: why hasn't he?"
   },
   {
    "t": "p",
    "text": "Because of the seventh addiction. The respectable one. The one that sounds like wisdom."
   }
  ]
 },
 {
  "id": "chapter-7",
  "part": "The Seven Addictions",
  "label": "Chapter 7",
  "title": "Waiting for Perfect Conditions to Start",
  "blocks": [
   {
    "t": "p",
    "text": "**What It Looks Like**"
   },
   {
    "t": "p",
    "text": "Your version of this one doesn't look like fear. It looks like preparation."
   },
   {
    "t": "p",
    "text": "The business will launch when the website is right. The offer will go out when you've done a little more research. The conversation will happen when the timing is better. The book, the move, the application, the apology, the first step — all of them scheduled for a date that has no name: *when I'm ready. When I know more. When conditions are right.*"
   },
   {
    "t": "p",
    "text": "Meanwhile, the research never quite completes, because research can always be extended by one more video, one more opinion, one more scenario to plan for. The plan gets polished in private while the thing itself stays unborn. And the man doing all this preparing is not lazy and not stupid — he is often the most capable man in his circle, which is exactly what makes his version of this loop so expensive."
   },
   {
    "t": "p",
    "text": "Now hear the sentence from the draft that should be taped above your desk:"
   },
   {
    "t": "p",
    "text": "There's someone out there who's way less qualified than you and is living the life you want. Simply because they took action."
   },
   {
    "t": "p",
    "text": "Read it without flinching. Somewhere, a man with less talent, less experience, less integrity, and a worse plan is occupying the position you keep preparing for — not because the world is unfair, but because the world can only reward what exists. His imperfect offer is in the market. Yours is in a folder. His imperfect business has customers correcting it in real time. Yours has a notes file. He is not better than you. He is just *started* — and started beats perfect, every single day, because started gets feedback and perfect gets dust."
   },
   {
    "t": "p",
    "text": "Waiting feels safe. Waiting feels smart. Waiting is the only addiction on this list that other people will praise you for — *he's so thorough, so careful, so prepared* — while it quietly consumes the only resource you cannot recover: your years."
   },
   {
    "t": "p",
    "text": "**The Hook**"
   },
   {
    "t": "p",
    "text": "Waiting is fear in a tailored suit."
   },
   {
    "t": "p",
    "text": "Underneath the research and the readiness is a simple calculation your nervous system made long ago: *if I never fully start, I can never fully fail.* An unlaunched thing cannot be judged. An unsent offer cannot be rejected. The man in permanent preparation keeps his potential perfectly intact — he remains, in his own mind, the man who *would* succeed, unburdened by evidence either way. It is the quitting loop from Chapter 3 wearing its most sophisticated disguise: quit before the start, and you never even have to call it quitting."
   },
   {
    "t": "p",
    "text": "Perfectionism feeds it a second hook: control. To act is to hand your work over to a world that responds unpredictably. To prepare is to stay in a room where everything is still yours to arrange. The system prefers the room. It will happily let you rearrange the plan for a decade, because rearranging never risks the verdict that starting invites."
   },
   {
    "t": "p",
    "text": "And there's a third hook, the quietest: information feels like progress. Every article read, every course bought, every scenario mapped gives the small satisfying hit of *moving forward* — while the distance to the actual start remains exactly what it was. A man can consume preparation the way he consumes a feed, and for the same reason: it simulates the thing it replaces."
   },
   {
    "t": "p",
    "text": "**The Cost**"
   },
   {
    "t": "p",
    "text": "The cost of waiting is not measured in what goes wrong. Nothing goes wrong — that's the seduction. The cost is measured in what never exists."
   },
   {
    "t": "p",
    "text": "The business that never launched doesn't show up in your life as a loss. It shows up as the salary you kept accepting. The conversation never had doesn't arrive as a fight. It arrives as the slow, unexplained distance. The years of waiting don't feel wasted day to day — each day was reasonably spent. They only total up at the end, in the one sentence no man wants to say: *I was ready the whole time. I just never went.*"
   },
   {
    "t": "p",
    "text": "Meanwhile the market, the moment, and the man's own fire all have shelf lives. The opportunity prepared for in one season expires in the next. The energy to build, abundant at one age, must be spent differently at another. And every year of waiting strengthens the loop's core lie — that readiness is a place you arrive — when the truth is that readiness is a *result*: it is produced by starting, the way strength is produced by lifting. Nobody feels ready before the first rep. The first rep is what ready is made of."
   },
   {
    "t": "p",
    "text": "The less qualified man living your life is not your enemy. He is your evidence. He is what the same years look like when they're spent acting at 70% instead of preparing for 100%."
   },
   {
    "t": "p",
    "text": "**The Break**"
   },
   {
    "t": "p",
    "text": "**The practice, as given:** Jeff Bezos' 70% Rule — take action when you have 70% of the information you wish you had."
   },
   {
    "t": "p",
    "text": "The logic is ruthless and freeing: most decisions are reversible, and waiting for the remaining 30% costs more — in time, in position, in fire — than the mistakes the missing information would have prevented. The last 30% is not learned in preparation anyway. It is learned in contact with reality, and reality only returns calls from men who have started. Run the rule as a protocol:"
   },
   {
    "t": "p",
    "text": "1. **Name the thing you've been preparing.** One thing. The start you've been researching, polishing, and postponing. Write it at the top of a page. Under it, write the honest start date you've been carrying in your head — the \"when I'm ready\" date. Look at how many times that date has already moved."
   },
   {
    "t": "p",
    "text": "2. **Audit your information honestly.** List what you actually know about doing this thing — the facts, the experience, the people you can ask. Then list what you *wish* you knew. Now score it: if you have roughly 70% of the picture — and after months of preparation, you almost certainly have more — the rule says the verdict is already in. You are not under-informed. You are over-waited."
   },
   {
    "t": "p",
    "text": "3. **Shrink the start to a first step that takes less than a day.** Not the launch — the first move. The registration filed. The offer sent to one person. The first session booked. The first page written. A start small enough to survive your worst week and real enough to break the seal. The loop dies by contact with reality; give it contact."
   },
   {
    "t": "p",
    "text": "4. **Set the deadline in the open.** Tell one person — the friend from Chapter 3 will do — the date by which the first step happens. Waiting thrives in private schedules. A witnessed date turns \"someday\" into a commitment your self-respect can get behind."
   },
   {
    "t": "p",
    "text": "5. **Adopt the started man's review cycle.** After the first step, schedule a weekly review: what did reality teach me that preparation couldn't? Write it down. Within a month you will own the deepest refutation of this addiction available to a man — a list of essential knowledge that *only existed on the other side of starting.* No one could have given it to you in advance. That's not a flaw in your preparation. That's the nature of the door: some rooms can only be seen from inside."
   },
   {
    "t": "p",
    "text": "Move at 70%. Let reality finish your education. The conditions are never coming — and the discovery waiting for you is that they were never required."
   },
   {
    "t": "p",
    "text": "Seven addictions. Seven breaks. Each one small enough to run and strong enough to matter. What remains is to put them together — not as seven separate efforts competing for your willpower, but as one plan, thirty days long, that installs them in the order your life can actually hold."
   },
   {
    "t": "p",
    "text": "That plan is the next chapter."
   }
  ]
 },
 {
  "id": "chapter-8",
  "part": "The 30-Day Break",
  "label": "Chapter 8",
  "title": "The 30-Day Break",
  "blocks": [
   {
    "t": "p",
    "text": "You now hold seven breaks. The temptation — and it is the old pattern in a new costume — is to start all seven on Monday, in a blaze of commitment, and be back to your old defaults by the following Monday."
   },
   {
    "t": "p",
    "text": "That is not a discipline problem. It is a design problem. Seven changes at once means seven fronts of resistance at once, and your nervous system, outnumbered, will do what it always does under siege: retreat to the familiar and call it realism."
   },
   {
    "t": "p",
    "text": "So we install them the way durable change is always installed: one layer at a time, each layer making the next one easier. Thirty days. Four weeks. Every practice in this plan comes from the chapters you have already read — nothing new is introduced here. This chapter is not more information. It is sequence."
   },
   {
    "t": "p",
    "text": "**Before Day 1 — Set the Board**"
   },
   {
    "t": "p",
    "text": "Three preparations, done once, in less than an hour:"
   },
   {
    "t": "p",
    "text": "1. **Choose your arena and your commitment.** From Chapter 2, pick the one arena where you'll run the 85% Rule. From Chapter 3, pick the one 30-day commitment — the thing the $100 protects. Notice: the commitment *is* the spine of this whole plan. The 30 days of the plan and the 30 days of the commitment are the same 30 days. Pick something that finishes when the plan finishes, so the month ends with a kept promise."
   },
   {
    "t": "p",
    "text": "2. **Enlist the friend.** Hand over the $100 before Day 1, with the terms spoken out loud and the definition of quitting written down. Do not start the month unprotected and promise to \"set it up later.\" Later is the seventh addiction talking."
   },
   {
    "t": "p",
    "text": "3. **Buy the alarm clock and the notebook.** The alarm clock kills the phone's excuse. The notebook carries the gratitude ledger, the edge-action tally, and the parked intrusions. Two cheap objects. They will do more than most expensive intentions."
   },
   {
    "t": "p",
    "text": "**Week 1 — The Scoreboard and the Edge (Comparison + Comfort)**"
   },
   {
    "t": "p",
    "text": "Two installations this week, both from the morning."
   },
   {
    "t": "list",
    "items": [
     "**Daily:** The gratitude practice, morning and evening, exactly as written in Chapter 1. Three specific gratitudes before the phone. One line at night: *what did I move forward today?*",
     "**Daily:** One edge action in your chosen arena, dosed at 85% (Chapter 2). Logged in the notebook — attempted, landed, or missed.",
     "**Once this week:** Mute or unfollow the three accounts that hit you hardest. Shrink the arena."
    ]
   },
   {
    "t": "p",
    "text": "Week 1 is deliberately front-loaded with evidence. By day seven you will have a week of your own ledger, a week of edge attempts, and mornings that begin with your life instead of everyone else's. That evidence is the fuel the rest of the month runs on."
   },
   {
    "t": "p",
    "text": "**Week 2 — The Walls (Your Phone + Distraction)**"
   },
   {
    "t": "p",
    "text": "Now the day gets its bookends."
   },
   {
    "t": "list",
    "items": [
     "**Daily:** The phone goes off one hour before bed and stays off for one hour after waking (Chapter 5). The alarm clock takes over. The notebook takes the morning.",
     "**Daily:** Two 15-minute nothing blocks, scheduled like meetings, phone in another room (Chapter 4).",
     "**Keep running:** Gratitude mornings and evenings. The daily edge action. The 30-day commitment, untouched — by now the first quit-urge has probably visited. Use the 24-hour rule if it knocks."
    ]
   },
   {
    "t": "p",
    "text": "Week 2 is where most men feel the month get real — the evenings get longer, the reaches for the phone get counted, the silence in the nothing blocks starts producing the thoughts it was always going to produce. This is not the plan failing. This is the plan *working*, at the exact depth it was designed for. Stay."
   },
   {
    "t": "p",
    "text": "**Week 3 — The Whole Man (Multitasking)**"
   },
   {
    "t": "p",
    "text": "With the ends of the day walled and two silences installed, take back the middle."
   },
   {
    "t": "list",
    "items": [
     "**Daily:** One single-task block of 25 unbroken minutes on the day's most important task — phone in another room, notepad beside you for parked intrusions (Chapter 6).",
     "**Daily:** One fully present conversation. Phone gone, whole man listening. Choose it deliberately each morning: the breakfast conversation, the call, the bedtime story.",
     "**Once this week:** One daytime phone screw tightened — no phone at meals, or notifications cut to real people. One screw only.",
     "**Keep running:** Everything from Weeks 1 and 2. By now the gratitude ledger has three weeks of entries. Read them back once this week. That reading is not nostalgia. It is a man reviewing the evidence of his own life instead of the scoreboard of everyone else's."
    ]
   },
   {
    "t": "p",
    "text": "**Week 4 — The Start (Waiting for Perfect Conditions)**"
   },
   {
    "t": "p",
    "text": "The final installation is the one the whole month has been preparing you for."
   },
   {
    "t": "list",
    "items": [
     "**Day 1 of this week:** The audit from Chapter 7. Name the thing you've been preparing. List what you know and what you wish you knew. Score it honestly.",
     "**This week:** The first step — the one that takes less than a day — taken at 70%, with the date spoken out loud to your friend. Not planned. *Taken.*",
     "**Daily:** All previous practices continue — but this week, notice their weight. Gratitude, edge actions, phone walls, nothing blocks, single-task blocks. Three weeks in, several of them will have stopped feeling like practices and started feeling like *how you live*. Mark which ones. Those are installed. The rest are simply younger.",
     "**Final day — Day 30:** The commitment completes. Collect your $100 — or don't; some men tell the friend to keep it as the best money they ever spent on proof. Either way, stand at the end of thirty days and do the final accounting in the notebook: the kept commitment, the edge tally, the ledger of mornings, the first step taken. Read it slowly. That page is the most honest document you own."
    ]
   },
   {
    "t": "p",
    "text": "**After Day 30**"
   },
   {
    "t": "p",
    "text": "Do not \"finish\" this plan and go back. The thirty days were never the destination — they were the installation. From here, the system runs on maintenance, and maintenance is simple:"
   },
   {
    "t": "p",
    "text": "Keep the morning gratitude and the phone walls permanently — they are the cheapest, highest-yield practices in this book. Keep one edge action a day in some arena, forever; when an arena becomes comfortable, that is information, not failure — move the edge. Keep one live commitment with something real at stake at all times; a man with no commitment in play is a man whose quitting loop is just resting. And every season, run the 70% audit on the next thing you've been preparing. There will always be a next thing. That is not the problem anymore. Now it's the invitation."
   },
   {
    "t": "p",
    "text": "Loops this old do not die in a month. But a month is long enough for a man to stop being ruled by them — long enough to gather proof that the defaults can be rewritten by the man living inside them."
   },
   {
    "t": "p",
    "text": "Which brings us to the only question this book was ever really asking."
   }
  ]
 },
 {
  "id": "closing",
  "part": "The Close",
  "label": "Closing",
  "title": "Become Your Best Self",
  "blocks": [
   {
    "t": "p",
    "text": "Look at what the seven addictions had in common."
   },
   {
    "t": "p",
    "text": "Not one of them was your character. Not one of them was your worth. Every one of them was a *default* — a loop installed by repetition, in seasons when it served you, running long after the season changed. Comparison kept you hungry once. Comfort kept you sane once. Quitting protected you once. Distraction, the phone, the split attention, the endless preparation — each of them was, at some point, a strategy that worked."
   },
   {
    "t": "p",
    "text": "You are not a man with seven flaws. You are a man with seven expired strategies — and an operating system that kept running them because nobody handed it the update."
   },
   {
    "t": "p",
    "text": "This book is the update. But understand what an update actually is: not a new man installed over the old one. The same man, with the defaults rewritten. The hunger that comparison poisoned becomes clean ambition when the scoreboard is your own life. The rest that comfort counterfeited becomes real rest when it's chosen after the edge instead of instead of it. The energy that quitting kept refunding you becomes momentum when your word is good again. The mind that distraction occupied becomes an instrument again. The attention the phone rented comes home. The focus that multitasking shredded gathers into a point. And the preparation that waiting wasted becomes what it was always supposed to be: the runway for a man who actually takes off."
   },
   {
    "t": "p",
    "text": "Your best self was never a stranger at the end of a transformation. He is not a future version of you waiting at some finish line, some revenue number, some condition finally perfect. He is the man who was underneath the loops the whole time — the one who existed before the defaults were installed, the one your family catches in unguarded moments, the one *you* catch, sometimes, in a quiet morning, and recognize."
   },
   {
    "t": "p",
    "text": "You don't become him by adding more."
   },
   {
    "t": "p",
    "text": "You become him by breaking what covers him — one loop, one practice, one kept promise at a time."
   },
   {
    "t": "p",
    "text": "So here is the whole book, reduced to the size of a first step:"
   },
   {
    "t": "p",
    "text": "Tomorrow morning, before the phone, write three gratitudes. Take one edge action. And when the day offers you the old loop — and it will, politely, reasonably, in the voice of your own reason — choose the break instead, once, and watch what one honest day feels like from the inside."
   },
   {
    "t": "p",
    "text": "Then do it again."
   },
   {
    "t": "p",
    "text": "You were never lost. Only forgotten. Remember who you are."
   }
  ]
 },
 {
  "id": "afterword",
  "part": "The Close",
  "label": "Afterword",
  "title": "",
  "blocks": [
   {
    "t": "p",
    "text": "If this book felt uncomfortably accurate, good."
   },
   {
    "t": "p",
    "text": "Not because discomfort is the goal — because accuracy is. The loops survived for years by being invisible, by being called *personality* and *just how things are.* A thing you can see, you can break. A thing you can name, you can choose against. You can see all seven now."
   },
   {
    "t": "p",
    "text": "Go gently, and go honestly. Nothing here needs to be conquered this week. The practices are patient, and thirty days is a short time to give a man who has been running the old defaults for decades. Start with tomorrow morning."
   },
   {
    "t": "p",
    "text": "Three gratitudes. Before the phone."
   },
   {
    "t": "p",
    "text": "The rest of the man follows from there."
   }
  ]
 },
 {
  "id": "about-the-author",
  "part": "The Close",
  "label": "About the Author",
  "title": "",
  "blocks": [
   {
    "t": "p",
    "text": "mrwonderfulhim™ is a transformational coach, creator of The Heart Reset™, and founder of The Wonder™ ecosystem."
   },
   {
    "t": "p",
    "text": "He works at the intersection of nervous system regulation, identity transformation, and emotional recalibration — turning healing into structured experience, not abstract theory."
   },
   {
    "t": "p",
    "text": "His work is built for the man nobody worries about: the high-functioning one, the reliable one, the one holding everything together while quietly living below the self he knows is in there. Through The Heart Reset™ — and its opening seven days, G.L.I.M.P.S.E. — he teaches men to regulate first, reconnect honestly, and return to the selves that their defaults covered but never destroyed."
   },
   {
    "t": "p",
    "text": "He is also an ordained minister, and the voice behind The Wonder™ body of work, including the WonderSafe™ framework: the simple, load-bearing promise that runs through everything he builds."
   },
   {
    "t": "p",
    "text": "You are safe while changing."
   },
   {
    "t": "p",
    "text": "Ordained Minister · Master Life Coach · Master NLP · Master Breathwork Coach · Human Design Practitioner · IICT Accreditation · CCE ICF International Accreditation"
   }
  ]
 },
 {
  "id": "closing-call",
  "part": "The Close",
  "label": "Closing Call",
  "title": "",
  "blocks": [
   {
    "t": "p",
    "text": "This is not the end of the book."
   },
   {
    "t": "p",
    "text": "This is the start of the system."
   },
   {
    "t": "p",
    "text": "If the seven addictions read like your biography, do not let this become one more thing you understood and filed away — that would be the fourth addiction, distraction, winning in the final pages. Loops do not break from insight. They break from practice — and practice is easier to keep when it is structured, guided, and not carried alone."
   },
   {
    "t": "p",
    "text": "Here is the path, in the order it was built:"
   },
   {
    "t": "p",
    "text": "**Start free.** G.L.I.M.P.S.E. is the first seven days of The Heart Reset™ — a guided week that installs the foundations one small practice at a time. It costs nothing but seven mornings. Begin inside the Wonder OS app: https://wonder-os.vercel.app/signup"
   },
   {
    "t": "p",
    "text": "**Go deeper.** The Heart Reset™ Program is the full eight-week journey — regulation, reconnection, repatterning, and reinforcement, built for high-functioning men who are done living below their best selves."
   },
   {
    "t": "p",
    "text": "**Stay connected.** Inside the app you will find the library, the community, and the continuing work of The Wonder™ — including WonderSafe™, the framework that holds it all."
   },
   {
    "t": "p",
    "text": "In other words… this stops being a book and starts being infrastructure."
   },
   {
    "t": "p",
    "text": "But none of it starts with a program. It starts where this book started: with a man deciding that tomorrow morning will begin with his own life — three gratitudes, one edge, and a phone that stays off until he says so."
   },
   {
    "t": "p",
    "text": "You were never lost."
   },
   {
    "t": "p",
    "text": "Only forgotten."
   },
   {
    "t": "p",
    "text": "Remember who you are."
   },
   {
    "t": "p",
    "text": "**— mrwonderfulhim™**"
   }
  ]
 }
];
