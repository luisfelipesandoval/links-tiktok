import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const rulesText = fs.readFileSync('DRAFT_firestore.rules', 'utf8');

test('Dirty Dozen Security Invariants in Firestore Rules', () => {
  // 1. Default deny catch-all exists
  assert.match(rulesText, /match \/\{document=\*\*\} \{\s*allow read, write: if false;\s*\}/);
  // 2. Email verified check and exclusive owner email enforced in isSignedIn()
  assert.match(rulesText, /request\.auth != null &&\s*request\.auth\.token\.email_verified == true &&\s*request\.auth\.token\.email == 'chat\.gpt\.sandoval@gmail\.com'/);
  // 3. Identity integrity enforced (data.ownerId == request.auth.uid)
  assert.match(rulesText, /data\.ownerId == request\.auth\.uid/);
  // 4. Strict key allowlist on create/update via hasAll and hasOnly
  assert.match(rulesText, /data\.keys\(\)\.hasAll\(/);
  assert.match(rulesText, /data\.keys\(\)\.hasOnly\(/);
  // 5. Action-based update with affectedKeys().hasOnly()
  assert.match(rulesText, /incoming\(\)\.diff\(existing\(\)\)\.affectedKeys\(\)\.hasOnly\(/);
  // 6. Immutable ownerId and createdAt on update
  assert.match(rulesText, /incoming\(\)\.ownerId == existing\(\)\.ownerId/);
  assert.match(rulesText, /incoming\(\)\.createdAt == existing\(\)\.createdAt/);
  // 7. Temporal integrity using request.time
  assert.match(rulesText, /incoming\(\)\.createdAt == request\.time/);
  assert.match(rulesText, /incoming\(\)\.updatedAt == request\.time/);
  // 8. Size constraints on strings & arrays
  assert.match(rulesText, /data\.description\.size\(\) <= 4000/);
  assert.match(rulesText, /data\.hashtags\.size\(\) <= 10/);
  // 9. Path variable hardening isValidId(clipId)
  assert.match(rulesText, /isValidId\(clipId\)/);
  // 10. Query enforcer on allow list
  assert.match(rulesText, /allow list: if isSignedIn\(\) && resource\.data\.ownerId == request\.auth\.uid;/);
});
