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

// `tagsFor` returns an artist's tags, so callers can cache them per artist instead of per track.
function classify(tracks, tagsFor) {
  const out = { sad: [], happy: [], angry: [], hyper: [] };
  for (const t of tracks || []) {
    const { mood } = classifyOne(t, tagsFor ? tagsFor(t) : []);
    if (mood) out[mood].push(t);
  }
  return out;
}

module.exports = { classify, classifyOne, MOODS, tagScore };
