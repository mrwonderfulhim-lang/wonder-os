/** Couples Calm Card Deck — full deck content for the in-app card
 * experience at /portal/library/couples-calm.
 *
 * Generated from the author's deck text
 * (files/couples-calm/couples-calm-deck-full.md — intro card + 52 cards,
 * 13 in each of the four color-coded categories: REGULATE, REVEAL,
 * REPAIR, RECONNECT). Access is entitlement-gated by the
 * `deck-couples-calm` product key; this module is only imported by the
 * deck page, which renders it solely for members holding that
 * entitlement.
 */

export type CalmCategoryKey = "regulate" | "reveal" | "repair" | "reconnect";

export interface CalmCategory {
  key: CalmCategoryKey;
  label: string;
  tagline: string;
  /** Static Tailwind classes for the category color band. */
  bandClass: string;
  chipClass: string;
  buttonClass: string;
}

export const CALM_CATEGORIES: CalmCategory[] = [
  {
    key: "regulate",
    label: "Regulate",
    tagline: "Body First — used when tension rises",
    bandClass: "bg-emerald-500",
    chipClass: "border-emerald-500/60 bg-emerald-500/10 text-emerald-200",
    buttonClass: "bg-emerald-400 text-black hover:bg-emerald-300",
  },
  {
    key: "reveal",
    label: "Reveal",
    tagline: "Without Blame — prevents defensiveness",
    bandClass: "bg-sky-500",
    chipClass: "border-sky-500/60 bg-sky-500/10 text-sky-200",
    buttonClass: "bg-sky-400 text-black hover:bg-sky-300",
  },
  {
    key: "repair",
    label: "Repair",
    tagline: "After the Storm — used after tension",
    bandClass: "bg-amber-400",
    chipClass: "border-amber-500/60 bg-amber-500/10 text-amber-200",
    buttonClass: "bg-amber-400 text-black hover:bg-amber-300",
  },
  {
    key: "reconnect",
    label: "Reconnect",
    tagline: "Strengthening Safety — builds resilience before conflict",
    bandClass: "bg-rose-500",
    chipClass: "border-rose-500/60 bg-rose-500/10 text-rose-200",
    buttonClass: "bg-rose-400 text-black hover:bg-rose-300",
  },
];

export function calmCategory(key: CalmCategoryKey): CalmCategory {
  return CALM_CATEGORIES.find((c) => c.key === key) ?? CALM_CATEGORIES[0];
}

export interface CalmCard {
  id: string;
  category: CalmCategoryKey | "intro";
  /** Card number within its category (1–13); null for the intro card. */
  number: number | null;
  title: string;
  body: string[];
}

export const CALM_CARDS: CalmCard[] = [
 {
  "id": "intro",
  "category": "intro",
  "number": null,
  "title": "How to Use This Deck",
  "body": [
   "This is not therapy in a box. This is regulation first, conversation second.",
   "Made for: snapping during arguments. Emotional shutdown. Defensiveness. Repeating the same fight. Not feeling heard. Stress bleeding into the relationship.",
   "When tension rises, start with REGULATE. Calm enough to talk? REVEAL. After a storm, REPAIR. On good days, RECONNECT — that's where safety is built.",
   "Every card takes under 5 minutes. Body first. Then conversation. You are safe while changing."
  ]
 },
 {
  "id": "regulate-1",
  "category": "regulate",
  "number": 1,
  "title": "The 60-Second Reset",
  "body": [
   "Sit back-to-back. Inhale together. Long exhale. Repeat 5 times. No talking. Just syncing."
  ]
 },
 {
  "id": "regulate-2",
  "category": "regulate",
  "number": 2,
  "title": "Temperature Check",
  "body": [
   "Each partner says: “My stress level right now is ___ out of 10.” No explanation. Just awareness."
  ]
 },
 {
  "id": "regulate-3",
  "category": "regulate",
  "number": 3,
  "title": "Pause Agreement",
  "body": [
   "Say together: “We pause when we escalate.” Create a hand signal for time-out. Pre-decide it before conflict."
  ]
 },
 {
  "id": "regulate-4",
  "category": "regulate",
  "number": 4,
  "title": "Shoulder Drop",
  "body": [
   "Roll shoulders back. Unclench jaw. Release tongue from roof of mouth. You cannot argue calmly while physically braced."
  ]
 },
 {
  "id": "regulate-5",
  "category": "regulate",
  "number": 5,
  "title": "Box Breathing",
  "body": [
   "In for 4. Hold for 4. Out for 4. Hold for 4. Four rounds, together. The body settles before the words do."
  ]
 },
 {
  "id": "regulate-6",
  "category": "regulate",
  "number": 6,
  "title": "Cold Water Reset",
  "body": [
   "Run cold water over your wrists. Or hold something cold. Temperature tells the body: we are safe now."
  ]
 },
 {
  "id": "regulate-7",
  "category": "regulate",
  "number": 7,
  "title": "Feet on the Floor",
  "body": [
   "Press both feet flat into the floor. Name five things you can see. Come back to the room you're actually in."
  ]
 },
 {
  "id": "regulate-8",
  "category": "regulate",
  "number": 8,
  "title": "The Long Exhale",
  "body": [
   "Breathe in for 4. Out for 8. The exhale is the brake pedal. Use it before you answer."
  ]
 },
 {
  "id": "regulate-9",
  "category": "regulate",
  "number": 9,
  "title": "Step Outside",
  "body": [
   "Take the conversation to fresh air. Walk side by side. It's harder to fight a person you're walking with."
  ]
 },
 {
  "id": "regulate-10",
  "category": "regulate",
  "number": 10,
  "title": "Hands Open",
  "body": [
   "Unclench your fists. Palms up on your knees. Open hands, open body. The mind follows the body."
  ]
 },
 {
  "id": "regulate-11",
  "category": "regulate",
  "number": 11,
  "title": "Sip and Slow",
  "body": [
   "Get a glass of water. Drink it slowly before you respond. Buying time is not avoiding. It's regulating."
  ]
 },
 {
  "id": "regulate-12",
  "category": "regulate",
  "number": 12,
  "title": "Name the Weather",
  "body": [
   "Say it out loud: “There's a storm in me right now.” Naming it shrinks it. Weather passes."
  ]
 },
 {
  "id": "regulate-13",
  "category": "regulate",
  "number": 13,
  "title": "Two-Minute Silence",
  "body": [
   "Set a timer. Two minutes. No words, no sighs, no looks. Just breathe. Silence is a tool, not a punishment."
  ]
 },
 {
  "id": "reveal-1",
  "category": "reveal",
  "number": 1,
  "title": "“When this happens…”",
  "body": [
   "“When ___ happens, I feel ___.” No “you always.” No character attacks."
  ]
 },
 {
  "id": "reveal-2",
  "category": "reveal",
  "number": 2,
  "title": "The Underneath Emotion",
  "body": [
   "Finish this: “Under my anger, I actually feel ___.” Anger is armor. Find the soft spot."
  ]
 },
 {
  "id": "reveal-3",
  "category": "reveal",
  "number": 3,
  "title": "The Real Fear",
  "body": [
   "“What I'm afraid this means is…” Most conflict is fear in disguise."
  ]
 },
 {
  "id": "reveal-4",
  "category": "reveal",
  "number": 4,
  "title": "The 90-Second Rule",
  "body": [
   "One partner speaks for 90 seconds. Other only listens. No fixing. No interrupting. Switch. You'd be shocked how rarely people feel fully heard."
  ]
 },
 {
  "id": "reveal-5",
  "category": "reveal",
  "number": 5,
  "title": "The One-Sentence Rule",
  "body": [
   "Say it in one sentence. If it takes a paragraph, you're building a case, not sharing a feeling."
  ]
 },
 {
  "id": "reveal-6",
  "category": "reveal",
  "number": 6,
  "title": "Start Soft",
  "body": [
   "Begin with “I” and end with a need. “I feel stretched thin. I need an hour tonight.” Soft starts land softer."
  ]
 },
 {
  "id": "reveal-7",
  "category": "reveal",
  "number": 7,
  "title": "The Story I'm Telling Myself",
  "body": [
   "Say: “The story I'm telling myself is…” Check the story before you punish the person for it."
  ]
 },
 {
  "id": "reveal-8",
  "category": "reveal",
  "number": 8,
  "title": "What Hurts Most",
  "body": [
   "Point to the exact moment. “When you walked away, that's what hurt.” Specific is kind. Vague is war."
  ]
 },
 {
  "id": "reveal-9",
  "category": "reveal",
  "number": 9,
  "title": "Ask, Don't Assume",
  "body": [
   "Ask one question and mean it: “What did you mean by that?” Most fights are built on guesses."
  ]
 },
 {
  "id": "reveal-10",
  "category": "reveal",
  "number": 10,
  "title": "The Need Behind the No",
  "body": [
   "Before you refuse, say what you're protecting. “I'm not against you. I'm protecting my energy.”"
  ]
 },
 {
  "id": "reveal-11",
  "category": "reveal",
  "number": 11,
  "title": "Say the Quiet Part",
  "body": [
   "Name the thing you've been swallowing for weeks. Small and early beats big and explosive."
  ]
 },
 {
  "id": "reveal-12",
  "category": "reveal",
  "number": 12,
  "title": "Mirror Back",
  "body": [
   "Repeat what you heard, in your own words. “So you felt alone in that.” Don't move on until they say, “Yes, that's it.”"
  ]
 },
 {
  "id": "reveal-13",
  "category": "reveal",
  "number": 13,
  "title": "The Unsent Text",
  "body": [
   "Write what you want to say. Read it tomorrow. Send the calm version, not the 2 a.m. version."
  ]
 },
 {
  "id": "repair-1",
  "category": "repair",
  "number": 1,
  "title": "The Ownership Reset",
  "body": [
   "“I could have handled ___ better.” Own your part. Not theirs."
  ]
 },
 {
  "id": "repair-2",
  "category": "repair",
  "number": 2,
  "title": "The Nervous System Debrief",
  "body": [
   "“My body felt ___ during that.” It shifts from blame to biology."
  ]
 },
 {
  "id": "repair-3",
  "category": "repair",
  "number": 3,
  "title": "What I Needed",
  "body": [
   "“In that moment, I needed ___.” Needs are not weaknesses. They're instructions."
  ]
 },
 {
  "id": "repair-4",
  "category": "repair",
  "number": 4,
  "title": "The 24-Hour Rule",
  "body": [
   "We do not let conflict sit longer than 24 hours. Safety dies in silence."
  ]
 },
 {
  "id": "repair-5",
  "category": "repair",
  "number": 5,
  "title": "The First Step Back",
  "body": [
   "Someone has to go first. Say: “I don't want us on opposite sides.” Going first is strength, not surrender."
  ]
 },
 {
  "id": "repair-6",
  "category": "repair",
  "number": 6,
  "title": "Name Your Part Only",
  "body": [
   "List only what YOU did. No “but you.” Your part, fully owned, is the whole assignment."
  ]
 },
 {
  "id": "repair-7",
  "category": "repair",
  "number": 7,
  "title": "The Do-Over",
  "body": [
   "Ask: “Can we run that moment again?” Then redo it the way you wish you had. Practice counts."
  ]
 },
 {
  "id": "repair-8",
  "category": "repair",
  "number": 8,
  "title": "What Would Help Now",
  "body": [
   "Ask, don't guess: “What would help right now?” Then do that one thing. Repair is a verb."
  ]
 },
 {
  "id": "repair-9",
  "category": "repair",
  "number": 9,
  "title": "Close the Loop",
  "body": [
   "Before bed, finish this sentence: “We're not done loving each other, even when it's hard.” Don't sleep on an open wound."
  ]
 },
 {
  "id": "repair-10",
  "category": "repair",
  "number": 10,
  "title": "The Sorry With Substance",
  "body": [
   "Sorry plus specifics: “I'm sorry I raised my voice when you were already tired.” Empty sorry repairs nothing."
  ]
 },
 {
  "id": "repair-11",
  "category": "repair",
  "number": 11,
  "title": "Touch Base",
  "body": [
   "A hand on the shoulder. No speech. Sometimes the body apologizes before the mouth can."
  ]
 },
 {
  "id": "repair-12",
  "category": "repair",
  "number": 12,
  "title": "Learn the Trigger",
  "body": [
   "Ask: “What set that off in me?” Write it down. Next time, you'll see it coming."
  ]
 },
 {
  "id": "repair-13",
  "category": "repair",
  "number": 13,
  "title": "The Fresh Page",
  "body": [
   "Agree together: “That fight is closed. We don't replay it as evidence.” History is a teacher, not a weapon."
  ]
 },
 {
  "id": "reconnect-1",
  "category": "reconnect",
  "number": 1,
  "title": "Appreciation Anchor",
  "body": [
   "Say one specific thing you appreciated today. Not generic. Specific."
  ]
 },
 {
  "id": "reconnect-2",
  "category": "reconnect",
  "number": 2,
  "title": "Stress Spillover",
  "body": [
   "“What outside stress is affecting me today?” Work stress often pretends to be relationship conflict."
  ]
 },
 {
  "id": "reconnect-3",
  "category": "reconnect",
  "number": 3,
  "title": "Future Vision Flash",
  "body": [
   "“In one year, I want us to feel…” Shared direction reduces present tension."
  ]
 },
 {
  "id": "reconnect-4",
  "category": "reconnect",
  "number": 4,
  "title": "3-Minute Eye Contact",
  "body": [
   "Sit facing each other. No phones. Just presence. Uncomfortable at first. Powerful later."
  ]
 },
 {
  "id": "reconnect-5",
  "category": "reconnect",
  "number": 5,
  "title": "The Daily Deposits",
  "body": [
   "Small kindness, every day, on purpose. Coffee made. Door held. Text sent. Safety is built in drops."
  ]
 },
 {
  "id": "reconnect-6",
  "category": "reconnect",
  "number": 6,
  "title": "Two-Minute Catch-Up",
  "body": [
   "Before phones, two minutes: “Here's my day in one breath.” Stay current, or you'll drift quietly."
  ]
 },
 {
  "id": "reconnect-7",
  "category": "reconnect",
  "number": 7,
  "title": "The Thank-You Out Loud",
  "body": [
   "Thank them for something they think you don't notice. Being seen is the whole game."
  ]
 },
 {
  "id": "reconnect-8",
  "category": "reconnect",
  "number": 8,
  "title": "Dream Out Loud",
  "body": [
   "Share one dream that has nothing to do with bills. Remember who you were before the to-do list."
  ]
 },
 {
  "id": "reconnect-9",
  "category": "reconnect",
  "number": 9,
  "title": "The First-Date Question",
  "body": [
   "Ask something you'd ask a stranger you're curious about: “What's been on your mind lately?” Curiosity keeps love awake."
  ]
 },
 {
  "id": "reconnect-10",
  "category": "reconnect",
  "number": 10,
  "title": "Hand in Hand",
  "body": [
   "Hold hands for one full minute. No agenda. Touch that asks for nothing is its own language."
  ]
 },
 {
  "id": "reconnect-11",
  "category": "reconnect",
  "number": 11,
  "title": "The Weekly State of Us",
  "body": [
   "Same time each week: “How are WE doing?” Fifteen minutes. No ambushes. Just maintenance."
  ]
 },
 {
  "id": "reconnect-12",
  "category": "reconnect",
  "number": 12,
  "title": "Laugh on Purpose",
  "body": [
   "Send the funny video. Tell the dumb story. Couples who laugh together last longer in the storm."
  ]
 },
 {
  "id": "reconnect-13",
  "category": "reconnect",
  "number": 13,
  "title": "End the Day Together",
  "body": [
   "Last words of the day, face to face: “I'm glad it's you.” Every night. No exceptions for bad days.",
   "**Credits:** The Couples Calm Card Deck — by mrwonderfulhim™ — The Wonderful YOU. Regulation first, conversation second. You are safe while changing."
  ]
 }
];
