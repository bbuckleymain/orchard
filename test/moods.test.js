const test = require("node:test");
const assert = require("node:assert/strict");
const { classify, classifyOne, MOODS } = require("../moods.js");

const track = (title, artist = "Someone") => ({ id: title, title, artist });

test("a metal act lands in angry", () => {
  assert.equal(classifyOne(track("Psycho"), ["metal", "aggressive", "heavy metal", "rock"]).mood, "angry");
});

test("an emo act lands in sad", () => {
  assert.equal(classifyOne(track("The Question"), ["emo", "melancholy", "sad", "post-hardcore"]).mood, "sad");
});

test("a party act lands in hyper", () => {
  assert.equal(classifyOne(track("Dance All Night"), ["dance", "electronic", "party", "edm"]).mood, "hyper");
});

test("an upbeat pop act lands in happy", () => {
  assert.equal(classifyOne(track("Sunshine"), ["upbeat", "feel good", "pop", "disco"]).mood, "happy");
});

test("a title can carry a mood on its own", () => {
  assert.equal(classifyOne(track("Sad Song"), []).mood, "sad");
  assert.equal(classifyOne(track("Party Time"), []).mood, "hyper");
});

test("a song that is a bit of everything has no clear mood", () => {
  assert.equal(classifyOne(track("Untitled"), ["rock", "pop", "alternative"]).mood, "");
});

test("every song is filed, even with no signal at all", () => {
  const out = classify([track("Untitled"), track("Also Untitled")], () => []);
  const total = ["sad", "happy", "angry", "hyper"].reduce((n, m) => n + out[m].length, 0);
  assert.equal(total, 2);
  assert.equal(out.excluded, 0);
});

test("Christmas songs are counted and left out", () => {
  const out = classify([
    track("All I Want for Christmas Is You", "A"),
    track("Winter Wonderland", "B"),
    track("Psycho", "C"),
  ], t => (t.artist === "C" ? ["metal", "aggressive"] : ["pop"]));
  assert.equal(out.excluded, 2);
  assert.deepEqual(out.angry.map(t => t.title), ["Psycho"]);
});

test("a Christmas tag excludes a song whose title says nothing", () => {
  const out = classify([track("Wonderful Time", "A")], () => ["christmas", "pop"]);
  assert.equal(out.excluded, 1);
});

test("no limit by default, and a limit still applies when asked for", () => {
  const many = Array.from({ length: 140 }, (_, i) => track(`Song ${i}`, "Metal"));
  assert.equal(classify(many, () => ["metal", "aggressive"]).angry.length, 140);
  assert.equal(classify(many, () => ["metal", "aggressive"], { limit: 10 }).angry.length, 10);
});

test("a limit keeps the clearest songs", () => {
  const many = Array.from({ length: 140 }, (_, i) => track(`Song ${i}`, "Metal"));
  const out = classify(many, () => ["metal", "aggressive"], { limit: 100 });
  assert.equal(out.angry.length, 100);
  assert.equal(out.sad.length, 0);
});

test("a short mood fills up from the next-best songs for it, never from zero-scoring ones", () => {
  const tracks = [
    track("One", "A"),      // clearly sad
    track("Two", "B"),      // mildly sad (one genre tag)
    track("Three", "C"),    // nothing to do with sad
  ];
  const tags = { A: ["emo", "sad"], B: ["emo"], C: ["dance", "party"] };
  const out = classify(tracks, t => tags[t.artist], { limit: 5 });
  assert.deepEqual(out.sad.map(t => t.title), ["One", "Two"]);
  assert.ok(!out.sad.some(t => t.title === "Three"));
});

test("classify groups tracks and keeps every mood present", () => {
  const tags = {
    A: ["metal", "aggressive"],
    B: ["emo", "sad"],
    C: ["dance", "party"],
    D: ["upbeat", "happy"],
    E: ["rock"],
  };
  const out = classify([track("One", "A"), track("Two", "B"), track("Three", "C"), track("Four", "D"), track("Five", "E")],
    t => tags[t.artist]);
  assert.deepEqual(MOODS, ["sad", "happy", "angry", "hyper"]);
  assert.deepEqual(out.sad.map(t => t.artist), ["B"]);
  assert.deepEqual(out.happy.map(t => t.artist), ["D"]);
  assert.ok(out.angry.some(t => t.artist === "A"));
  assert.deepEqual(out.hyper.map(t => t.artist), ["C"]);
  // "E" only had the word "rock", so it still lands somewhere; nothing is dropped.
  assert.equal(MOODS.reduce((n, m) => n + out[m].length, 0), 5);
});
