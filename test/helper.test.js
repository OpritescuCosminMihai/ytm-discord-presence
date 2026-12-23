import test from "node:test";
import assert from "node:assert/strict";
import { buildActivity, sameActivity } from "../helper/activity.js";

const track = { title: "Song", artist: "Artist", album: "Album", artwork: "https://lh3.googleusercontent.com/x=w60-h60-l90-rj", videoId: "abcdefghijk", position: 10, duration: 100 };

test("builds a listening activity", () => {
  const a = buildActivity(track, { now: 1_000_000 });
  assert.equal(a.type, 2);
  assert.deepEqual(a.timestamps, { start: 990_000, end: 1_090_000 });
  assert.equal(a.assets.large_image, "https://lh3.googleusercontent.com/x=w512-h512-l90-rj");
  assert.equal(a.buttons[0].url, "https://music.youtube.com/watch?v=abcdefghijk");
});

test("keeps text within Discord's limits", () => {
  const a = buildActivity({ ...track, title: "X", artist: "a".repeat(300), album: "" });
  assert.equal(a.details.length, 2);
  assert.equal(a.state.length, 128);
  assert.equal(a.assets.large_text, undefined);
});

test("ignores clock drift but notices a seek", () => {
  const a = buildActivity(track, { now: 1_000_000 });
  assert.ok(sameActivity(a, buildActivity({ ...track, position: 20 }, { now: 1_010_500 })));
  assert.ok(!sameActivity(a, buildActivity({ ...track, position: 60 }, { now: 1_010_000 })));
});
