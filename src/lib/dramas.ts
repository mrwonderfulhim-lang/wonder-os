/**
 * Dramas — the AI drama series inside Wonder OS.
 *
 * A Retention Tier feature (product_key 'retention-49'), ruled in by
 * mrwonderfulhim on Dec 27, 2026: the dramas live in the app for
 * Retention Tier members, hosted on the app's own Supabase storage
 * (app-media bucket, dramas/ prefix) while the free plan carries it.
 *
 * Episodes are added here as they are built and approved. Copy rules:
 * byline mrwonderfulhim, no prices anywhere in this feature.
 */

export interface DramaEpisode {
  number: number;
  label: string;
  title: string;
  logline: string;
  videoUrl: string;
  posterUrl: string;
}

export interface DramaSeries {
  key: string;
  title: string;
  tagline: string;
  episodes: DramaEpisode[];
}

const MEDIA_BASE =
  "https://pvyblktstivpxyxtgwon.supabase.co/storage/v1/object/public/app-media/dramas";

export const EMZ_SERIES: DramaSeries = {
  key: "emz-domain",
  title: "EMZ DOMAIN — The Series",
  tagline:
    "She built the Domain to read everybody in the room. Then somebody read her. The AI micro-drama from EMZ Domain: The Control Protocol — Book One, written by mrwonderfulhim.",
  episodes: [
    {
      number: 0,
      label: "Pilot",
      title: "Prologue",
      logline:
        "A black envelope reaches a man who was never supposed to be invited. “Interesting.” “Let's see what you're building.”",
      videoUrl: `${MEDIA_BASE}/emz/pilot-episode-0.mp4`,
      posterUrl: `${MEDIA_BASE}/emz/pilot-episode-0-cover.jpg`,
    },
    {
      number: 1,
      label: "Episode 1",
      title: "The Invitation Layer",
      logline:
        "She could read everybody in the room — until somebody read her.",
      videoUrl: `${MEDIA_BASE}/emz/episode-1.mp4`,
      posterUrl: `${MEDIA_BASE}/emz/episode-1-cover.jpg`,
    },
  ],
};

export const SEER_SERIES: DramaSeries = {
  key: "the-seer-who-stopped-building",
  title: "The Seer Who Stopped Building",
  tagline:
    "In Embergate, every soul is born with a fire in the belly that never went out. Zahír was born with none — what he has instead is the sight. The AI micro-drama from the novel by mrwonderfulhim.",
  episodes: [
    {
      number: 0,
      label: "Pilot",
      title: "The Fireless Child",
      logline:
        "“In the kingdom of Embergate, every soul was born with a fire in the belly that never went out.” His never lit — and the seeing never stopped.",
      videoUrl: `${MEDIA_BASE}/seer/pilot-episode-0.mp4`,
      posterUrl: `${MEDIA_BASE}/seer/pilot-episode-0-cover.jpg`,
    },
  ],
};

export const DRAMAS_AUTHOR = "mrwonderfulhim";

export const DRAMAS_CREDENTIALS_LINE =
  "Ordained Minister · Master Life Coach · Master NLP · Master Breathwork Coach · IICT Accreditation · CCE ICF International Accreditation · AI and Automation Masters Certification";
