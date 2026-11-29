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

test("a song that is a bit of everything is left out", () => {
  assert.equal(classifyOne(track("Untitled"), ["rock", "pop", "alternative"]).mood, "");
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
  assert.deepEqual(out.angry.map(t => t.artist), ["A"]);
  assert.deepEqual(out.hyper.map(t => t.artist), ["C"]);
});
