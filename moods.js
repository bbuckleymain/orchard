// Mood buckets for building playlists out of favourites. Last.fm tags are the signal: they carry words like
// "melancholy" or "aggressive" that Apple's genre names never do. A core word in the title counts a little.
// Everything here is pure so it can be tested without a network.
const CORE = {
  sad: ["sad", "sadness", "melancholy", "melancholic", "depressing", "depression", "heartbreak", "heartbroken",
        "breakup", "lonely", "loneliness", "grief", "mourning", "somber", "sombre", "tearjerker", "cry"],
  happy: ["happy", "happiness", "joyful", "joy", "cheerful", "upbeat", "feel good", "euphoric", "sunny", "playful"],
  angry: ["angry", "anger", "rage", "aggressive", "aggression", "furious", "hostile", "hateful", "violent"],
  hyper: ["energetic", "energy", "hyper", "hype", "party", "adrenaline", "workout", "frantic", "dance"],
};

// Genre words only nudge: "rock" and "pop" are on almost every artist, so they can't decide on their own.
const GENRE = {
  sad: ["emo", "sadcore", "slowcore", "ballad", "shoegaze", "post-rock", "acoustic", "singer-songwriter", "doom metal"],
  happy: ["disco", "funk", "soul", "sunshine pop", "bubblegum", "ska", "reggae", "tropical"],
  angry: ["metal", "metalcore", "hardcore", "punk", "screamo", "grunge", "industrial", "thrash", "nu metal"],
  hyper: ["edm", "electronic", "dance", "house", "techno", "drum and bass", "dnb", "hyperpop", "trance", "pop punk", "breakcore"],
};

const MOODS = Object.keys(CORE);
const lower = s => String(s || "").toLowerCase();
const wordHit = (text, word) => new RegExp(`\\b${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text);

function tagScore(tag, mood) {
  const t = lower(tag);
  if (CORE[mood].some(w => wordHit(t, w))) return 3;
  if (GENRE[mood].some(w => wordHit(t, w))) return 1;
  return 0;
}

// One track: its tags (most important first) and its title. The mood only wins if it is clearly ahead, so a
// song that is a bit of everything is left out rather than filed wrongly.
function classifyOne(track, tags = []) {
  const title = lower(track?.title);
  const scores = {};
  for (const mood of MOODS) {
    let s = 0;
    tags.forEach((tag, i) => { s += tagScore(tag, mood) * (1 - Math.min(i, 10) * 0.05); });
    for (const w of CORE[mood]) if (wordHit(title, w)) s += 2.5;
    scores[mood] = Math.round(s * 100) / 100;
  }
  const ranked = MOODS.map(m => [m, scores[m]]).sort((a, b) => b[1] - a[1]);
  const [best, top] = ranked[0];
  const second = ranked[1]?.[1] || 0;
  return top >= 2.5 && top - second >= 0.5 ? { mood: best, score: top, scores } : { mood: "", score: top, scores };
}

// `tagsFor` returns an artist's tags, so callers can cache them per artist instead of per track. Each mood
// takes its clearest songs first and stops at `limit`; if it is short, the next-best songs for that mood fill
// it up (still only ones that scored something there), so a playlist reaches the target when the taste allows.
function classify(tracks, tagsFor, { limit = 100 } = {}) {
  const rows = (tracks || []).map(t => ({ t, ...classifyOne(t, tagsFor ? tagsFor(t) : []) }));
  const out = { sad: [], happy: [], angry: [], hyper: [] };
  for (const r of rows) if (r.mood) out[r.mood].push(r);
  for (const mood of MOODS) {
    const picked = out[mood].sort((a, b) => b.score - a.score).map(r => r.t);
    if (picked.length < limit) {
      const extra = rows
        .filter(r => !picked.includes(r.t) && (r.scores?.[mood] || 0) > 0)
        .sort((a, b) => (b.scores[mood] || 0) - (a.scores[mood] || 0))
        .map(r => r.t);
      picked.push(...extra.slice(0, limit - picked.length));
    }
    out[mood] = picked.slice(0, limit);
  }
  return out;
}

module.exports = { classify, classifyOne, MOODS, tagScore };
