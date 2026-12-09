import assert from "node:assert/strict";
import { test } from "node:test";
import { oauthReturnPath } from "../oauth-return-path";

test("keeps a safe local OAuth consent path, query, and fragment", () => {
  assert.equal(
    oauthReturnPath("/.lovable/oauth/consent?authorization_id=abc#review"),
    "/.lovable/oauth/consent?authorization_id=abc#review",
  );
});

test("rejects external, network-path, backslash, and control-character redirects", () => {
  assert.equal(oauthReturnPath("https://attacker.invalid/path"), "/");
  assert.equal(oauthReturnPath("//attacker.invalid/path"), "/");
  assert.equal(oauthReturnPath("/\\attacker.invalid/path"), "/");
  assert.equal(oauthReturnPath("/safe\u0000path"), "/");
});