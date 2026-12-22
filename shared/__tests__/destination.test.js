// SPDX-FileCopyrightText: 2026 Marcus Baw / Koloki Ltd
// SPDX-License-Identifier: GPL-3.0-only

import { expect, it } from "vitest";
import { positiveId, topicIdFromInput } from "../destination.js";

const site = "https://forum.example/community/";
it.each(["42", " 42 ", ...["42", "42/7", "topic/42/", "-/42/7?u=name#example", "café/42"].map(path => `${site}t/${path}`)])(
  "extracts the topic from %s", value => expect(topicIdFromInput(value, site)).toBe(42)
);
it.each(["", "0", "-4", "0xFF", "1e4", "1.2", "9007199254740992", "42/reply"])(
  "rejects invalid IDs: %s", value => expect(() => positiveId(value, "ID")).toThrow()
);
it.each(["https://elsewhere.example/community/t/42", "https://forum.example/t/42", "https://user@forum.example/community/t/42",
  "http://forum.example/community/t/42", `${site}t/slug/0`, `${site}t/slug/42/bad`, `${site}c/category/12`, "42xyz"])(
  "rejects foreign or malformed destinations: %s", value => expect(() => topicIdFromInput(value, site)).toThrow()
);
