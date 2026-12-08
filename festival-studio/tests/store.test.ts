import { createMemoryStorage, LocalSceneService } from '../miniprogram/services/sceneService';
import { DEFAULT_REVEAL_AT_MS } from '../miniprogram/themes/lantern-2027';

const assert = {
  equal<T>(actual: T, expected: T, msg?: string) {
    if (actual !== expected) {
      throw new Error(msg || `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
    }
  },
  ok(val: unknown, msg?: string) {
    if (!val) throw new Error(msg || 'Assertion failed: expected truthy value');
  },
};

function runTests() {
  const svc = new LocalSceneService(createMemoryStorage());

  // 1. Create personal scene without seed
  const scene = svc.createScene({
    title: '小茶的新春灯院',
    plaque: '灯火可亲',
    skinId: 'scene_plum_courtyard',
    mode: 'personal',
    revealAt: DEFAULT_REVEAL_AT_MS,
    allowAnonymous: true,
    withStarterDemo: false,
  });

  // 2. Empty atmosphere check
  const emptyView = svc.getSceneView(scene.id, 'owner', DEFAULT_REVEAL_AT_MS - 10_000);
  assert.equal(emptyView.atmosphere.level, 0);
  assert.equal(emptyView.contributions.length, 0);

  // 3. Add contribution with voucher + idempotency dedup check
  const firstAdd = svc.addContribution({
    sceneId: scene.id,
    lanternId: 'lantern_hotpot',
    message: '开春一起吃火锅！',
    senderName: '林小北',
    isAnonymous: false,
    preferredSlotIndex: 2,
    voucher: { title: '开春请你吃一顿热火锅', note: '见面撕票' },
    idempotencyKey: 'idem_fixed_1',
  });
  assert.equal(firstAdd.ok, true);

  const dupAdd = svc.addContribution({
    sceneId: scene.id,
    lanternId: 'lantern_hotpot',
    message: '开春一起吃火锅！',
    senderName: '林小北',
    isAnonymous: false,
    preferredSlotIndex: 2,
    idempotencyKey: 'idem_fixed_1',
  });
  assert.equal(dupAdd.ok, true);
  assert.equal(dupAdd.contribution?.id, firstAdd.contribution?.id, 'Idempotency must not duplicate');

  // 4. Time-lock security invariant: before revealAt, NEVER leak message or voucher!
  const lockedView = svc.getSceneView(scene.id, 'owner', DEFAULT_REVEAL_AT_MS - 1000);
  assert.equal(lockedView.isUnlocked, false);
  assert.equal(lockedView.contributions.length, 1);
  assert.equal(lockedView.contributions[0].isLocked, true);
  assert.equal(lockedView.contributions[0].message, null, 'Must never return message before revealAt');
  assert.equal(lockedView.contributions[0].voucher, null, 'Must never return voucher before revealAt');
  assert.equal(lockedView.contributions[0].hasVoucher, true);

  // 5. After revealAt: owner can read, visitor on personal scene STILL cannot read private letters!
  const unlockedOwner = svc.getSceneView(scene.id, 'owner', DEFAULT_REVEAL_AT_MS + 1000);
  assert.equal(unlockedOwner.isUnlocked, true);
  assert.equal(unlockedOwner.contributions[0].message, '开春一起吃火锅！');
  assert.equal(unlockedOwner.contributions[0].voucher?.status, 'active');

  const unlockedVisitor = svc.getSceneView(scene.id, 'visitor', DEFAULT_REVEAL_AT_MS + 1000);
  assert.equal(unlockedVisitor.contributions[0].isLocked, true);
  assert.equal(unlockedVisitor.contributions[0].message, null, 'Visitor must not read private personal letters');

  // 6. Voucher redeem time-lock & double-redeem guard
  const redeemEarly = svc.redeemVoucher(scene.id, firstAdd.contribution!.id, DEFAULT_REVEAL_AT_MS - 1000);
  assert.equal(redeemEarly.ok, false, 'Must not redeem voucher before revealAt');
  const redeem1 = svc.redeemVoucher(scene.id, firstAdd.contribution!.id, DEFAULT_REVEAL_AT_MS + 1000);
  assert.equal(redeem1.ok, true);
  const redeem2 = svc.redeemVoucher(scene.id, firstAdd.contribution!.id, DEFAULT_REVEAL_AT_MS + 2000);
  assert.equal(redeem2.ok, false);

  // 7. Moderation check blocks unsafe content
  const blocked = svc.addContribution({
    sceneId: scene.id,
    lanternId: 'lantern_lion',
    message: '这是一条违禁测试词内容',
    senderName: '坏人',
    isAnonymous: false,
    idempotencyKey: 'idem_bad',
  });
  assert.equal(blocked.ok, false);

  // 8. Invite token revocation invalidates old token
  const oldToken = scene.inviteToken;
  assert.equal(svc.validateInvite(scene.id, oldToken), true);
  const updatedScene = svc.revokeInviteToken(scene.id);
  assert.equal(svc.validateInvite(scene.id, oldToken), false);
  assert.equal(svc.validateInvite(scene.id, updatedScene.inviteToken), true);

  // 9. Slot overflow pagination (fill 9 more lanterns -> must cleanly expand to Page 2)
  for (let i = 0; i < 9; i++) {
    const r = svc.addContribution({
      sceneId: scene.id,
      lanternId: 'lantern_persimmon',
      message: `祝福 ${i + 1}`,
      senderName: `好友${i + 1}`,
      isAnonymous: false,
      preferredSlotIndex: 2, // intentionally collide to verify auto-allocation
      idempotencyKey: `idem_fill_${i}`,
    });
    assert.equal(r.ok, true);
  }
  const fullView = svc.getSceneView(scene.id, 'owner', DEFAULT_REVEAL_AT_MS + 1000);
  assert.equal(fullView.contributions.length, 10);
  assert.equal(fullView.totalPages >= 2, true);
  assert.equal(fullView.atmosphere.level, 3);
  assert.equal(fullView.atmosphere.title, '上元星海');

  // 10. Group mode unlocks for both owner & visitor after revealAt
  const groupScene = svc.createScene({
    title: '402 宿舍灯院',
    plaque: '岁岁常欢',
    skinId: 'scene_warm_corridor',
    mode: 'group',
    revealAt: DEFAULT_REVEAL_AT_MS,
    withStarterDemo: true,
  });
  const groupVisitorUnlocked = svc.getSceneView(groupScene.id, 'visitor', DEFAULT_REVEAL_AT_MS + 1000);
  assert.equal(groupVisitorUnlocked.contributions.length, 5);
  assert.equal(groupVisitorUnlocked.contributions[0].isLocked, false);
  assert.ok(groupVisitorUnlocked.contributions[0].message && groupVisitorUnlocked.contributions[0].message.length > 0);

  // 11. Unlimited scale test: 105 friends hang lanterns across 12+ courtyards with zero cap & zero slot collision
  const crowdScene = svc.createScene({
    title: '百人新春大院',
    plaque: '万事胜意',
    skinId: 'scene_plum_courtyard',
    mode: 'group',
    revealAt: DEFAULT_REVEAL_AT_MS,
    withStarterDemo: false,
  });
  const usedSlots = new Set<string>();
  for (let i = 0; i < 105; i++) {
    const res = svc.addContribution({
      sceneId: crowdScene.id,
      lanternId: 'lantern_lion',
      message: `第 ${i + 1} 位好友来送灯啦！`,
      senderName: `好友${i + 1}`,
      isAnonymous: false,
      idempotencyKey: `idem_crowd_${i}`,
    });
    assert.equal(res.ok, true);
    assert.ok(res.contribution);
    const key = `${res.contribution!.pageIndex}:${res.contribution!.slotIndex}`;
    assert.equal(usedSlots.has(key), false, `Duplicate slot allocated: ${key}`);
    usedSlots.add(key);
  }
  const crowdView = svc.getSceneView(crowdScene.id, 'owner', DEFAULT_REVEAL_AT_MS - 1000);
  assert.equal(crowdView.contributions.length, 105);
  assert.equal(crowdView.totalPages, 12); // 105 / 9 = 11 full courtyards + 6 on 12th courtyard

  console.log('ALL 11 SECURITY, UNLIMITED SCALE & INTERACTION CONTRACT TESTS PASSED!');
}

runTests();
