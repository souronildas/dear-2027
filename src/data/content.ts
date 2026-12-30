import type { ConstellationTheme, JourneyDefinition } from '../types/index.ts';

export const CONSTELLATION_LABELS: Record<ConstellationTheme, { label: string; color: string }> = {
  hope: { label: 'Hope', color: '#E6C77A' },
  peace: { label: 'Peace', color: '#C7DCEB' },
  love: { label: 'Love', color: '#F0BFB8' },
  courage: { label: 'Courage', color: '#F3D89A' },
  wonder: { label: 'Wonder', color: '#D1C7EC' },
  growth: { label: 'Growth', color: '#C3DDC1' },
};

export const JOURNEYS: JourneyDefinition[] = [
  {
    key: 'peaceful',
    numeral: '01',
    title: 'The Peaceful Year',
    subtitle: 'Healing, balance and peace',
    essence: 'Softness is not weakness. It is where real clarity begins.',
    message:
      'In 2027, you do not have to earn your rest by reaching exhaustion first. Let your calendar breathe, let silence feel safe again, and choose steady rhythms over frantic momentum. What is meant for you will not require you to lose yourself to hold it.',
    promise: 'I will protect my quiet hours as fiercely as my ambitions.',
    suggestedGoals: [
      'Begin three mornings a week without reaching for a screen first',
      'Take one unhurried walk outside every day to reset my mind',
      'Release conversations and expectations that drain my calm',
      'Keep a short evening journal with one honest line of gratitude',
      'Practice saying no gently and without lengthy justification',
    ],
    accentTint: '#5E8099',
    softBg: '#E6EFF5',
  },
  {
    key: 'ambitious',
    numeral: '02',
    title: 'The Ambitious Year',
    subtitle: 'Discipline, growth and achievement',
    essence: 'Quiet consistency outlasts every loud burst of motivation.',
    message:
      '2027 rewards depth over noise. Pick the handful of promises that truly alter your trajectory and return to them even on ordinary Tuesdays. When you stack small, faithful efforts for twelve months, you will look up and barely recognize how far you have climbed.',
    promise: 'I will show up for the craft even when no one is watching.',
    suggestedGoals: [
      'Define two flagship projects and give them focused daily blocks',
      'Review progress every Sunday evening with honest adjustments',
      'Finish one meaningful body of work before starting the next',
      'Surround myself with people who raise my standard of integrity',
      'Track energy alongside output so ambition stays sustainable',
    ],
    accentTint: '#A97F33',
    softBg: '#F6EBD3',
  },
  {
    key: 'love',
    numeral: '03',
    title: 'The Love Year',
    subtitle: 'Relationships and connection',
    essence: 'To be deeply known is one of the rarest gifts a life can hold.',
    message:
      'Let 2027 be the year you say the kind thing out loud instead of saving it for later. Reach back to old friends, listen without rushing to fix, and let yourself be cared for with the same generosity you offer everyone else.',
    promise: 'I will meet the people I love with full, unhurried presence.',
    suggestedGoals: [
      'Send one sincere voice note or letter to someone dear each week',
      'Plan regular phone-free dinners with family or close friends',
      'Speak needs clearly instead of expecting others to guess them',
      'Repair a small distance before it grows into a silent wall',
      'Practice offering myself the same patience I extend to others',
    ],
    accentTint: '#AD6153',
    softBg: '#F4E2DD',
  },
  {
    key: 'adventure',
    numeral: '04',
    title: 'The Adventure Year',
    subtitle: 'Travel and experiences',
    essence: 'A rich life is measured in moments that made time stand still.',
    message:
      'Break the autopilot of familiar streets in 2027. Whether it is a distant coastline or a quiet neighborhood cafe you have never stepped inside, say yes to curiosity. Stories grow the moment you step slightly beyond the script.',
    promise: 'I will choose wonder over comfort at least once every season.',
    suggestedGoals: [
      'Take one solo day trip to somewhere completely unfamiliar',
      'Save a dedicated fund for a journey I have postponed too long',
      'Say yes to one spontaneous invitation each month',
      'Photograph small details instead of rushing past every landmark',
      'Try one experience this year that genuinely makes my heart race',
    ],
    accentTint: '#7A6C99',
    softBg: '#EDE8F5',
  },
  {
    key: 'learning',
    numeral: '05',
    title: 'The Learning Year',
    subtitle: 'Skills and knowledge',
    essence: 'Curiosity keeps the mind wide open and the future full of doors.',
    message:
      'Allow yourself to be a beginner again in 2027. Ask honest questions, read slowly, build things with imperfect hands, and savor the moment a confusing idea suddenly clicks into light. Every skill learned quietly expands your world.',
    promise: 'I will stay humble enough to learn something new every single week.',
    suggestedGoals: [
      'Read twelve books that challenge how I see the world',
      'Dedicate thirty minutes daily to mastering one tangible skill',
      'Write down lessons from mistakes rather than hiding from them',
      'Attend workshops or talks outside my usual discipline',
      'Teach one concept I learn to someone else each month',
    ],
    accentTint: '#5B7C55',
    softBg: '#E6F0E3',
  },
  {
    key: 'fresh-start',
    numeral: '06',
    title: 'The Fresh Start',
    subtitle: 'New beginnings',
    essence: 'You are allowed to outgrow old versions of yourself without apology.',
    message:
      'You do not owe the coming year the weight of every mistake from the last one. 2027 is an uncreased page waiting for a steadier hand. Begin gently, shed what no longer fits, and trust that starting over is really starting wiser.',
    promise: 'I will travel lighter and greet this new chapter with open hands.',
    suggestedGoals: [
      'Declutter one physical space and one digital habit in January',
      'Rewrite a single daily routine that no longer serves who I am',
      'Forgive myself for the chapters where I was still figuring things out',
      'Create a fresh ritual to mark the start of every new month',
      'Take one brave first step before waiting to feel completely ready',
    ],
    accentTint: '#9C7C47',
    softBg: '#F4ECDD',
  },
];

export interface LetterBlock {
  kind: 'greeting' | 'body' | 'emphasis' | 'closing' | 'signatureSlot' | 'sender' | 'postscript';
  text: string;
}

export const NEW_YEAR_LETTER_BLOCKS = (name?: string): LetterBlock[] => [
  { kind: 'greeting', text: `Dear ${name ? name : 'Friend'},` },
  {
    kind: 'body',
    text: `Before the calendar turns and another year quietly arrives, take one slow breath. Look back gently at everything you carried through 2026 — the ordinary mornings, the unexpected detours, the quiet victories no one clapped for, and the nights you wondered how things would ever feel lighter.`,
  },
  {
    kind: 'emphasis',
    text: `And please remember this: you haven't met the best moments of 2027 yet.`,
  },
  {
    kind: 'body',
    text: `Not every door stayed open, and not every plan unfolded the way you hoped. Still, here you are — softer in some ways, steadier in others, and still capable of welcoming something wonderful.`,
  },
  {
    kind: 'emphasis',
    text: `Stay curious. Be brave enough to try. Give yourself permission to grow. Take chances on the things that make your heart feel alive.`,
  },
  {
    kind: 'body',
    text: `Carry forward only what makes your days warmer. Leave the heavy guilt behind with 2026. You deserve slow mornings, kind company, unexpected laughter, and small surprises that remind you how bright the world can be.`,
  },
  {
    kind: 'emphasis',
    text: `Your next beautiful chapter hasn't been written yet.`,
  },
  { kind: 'closing', text: `With a little hope and lots of possibilities,` },
  { kind: 'signatureSlot', text: '' },
  { kind: 'sender', text: `Someone who believes in your tomorrow.` },
  { kind: 'postscript', text: `💌 Happy New Year 2027!` },
];

export const NEW_YEAR_LETTER_PARAGRAPHS = (name?: string): string[] =>
  NEW_YEAR_LETTER_BLOCKS(name)
    .filter((b) => b.kind !== 'signatureSlot')
    .map((b) => b.text);

export const IMAGE_ASSETS = {
  heroSky: '/src/assets/images/hero_night_sky_1798648483635.jpg',
  envelope: '/src/assets/images/envelope_wax_seal_1798648485671.jpg',
  fireworks: '/src/assets/images/midnight_fireworks_1798648485613.jpg',
  memoryBackdrop: '/src/assets/images/memory_card_backdrop_1798648483580.jpg',
  oldBookPage: '/src/assets/images/old_book_page_1798649528577.jpg',
  penguinEnvelope: '/src/assets/images/watercolor_penguin_envelope_1798650415688.jpg',
  penguinDelivery: '/src/assets/images/watercolor_penguin_delivery_1798650416901.jpg',
  pandaReflection: '/src/assets/images/watercolor_panda_reflection_1798650417898.jpg',
  friendsConstellation: '/src/assets/images/watercolor_friends_constellation_1798650417463.jpg',
  // Consistent storybook watercolor suite (pastel-blue scarf penguin & soft lavender scarf panda)
  welcomeGarden: '/src/assets/images/storybook_welcome_garden_1798651825228.jpg',
  pandaLavender: '/src/assets/images/storybook_panda_lavender_1798651824018.jpg',
  woodenDesk: '/src/assets/images/storybook_wooden_desk_1798651825592.jpg',
  closingFarewell: '/src/assets/images/storybook_closing_farewell_1798651827401.jpg',
  celebration: '/src/assets/images/storybook_celebration_1798651826880.jpg',
};
