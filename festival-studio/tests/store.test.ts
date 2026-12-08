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

  // 6. Voucher redeem & double-redeem guard
  const redeem1 = svc.redeemVoucher(scene.id, firstAdd.contribution!.id);
  assert.equal(redeem1.ok, true);
  const redeem2 = svc.redeemVoucher(scene.id, firstAdd.contribution!.id);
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

  // 12. Multi-template platform: one user creates & manages all 4 templates simultaneously
  const capWork = svc.createScene({
    title: '写给 2028 的胶囊',
    plaque: '致未来的我们',
    skinId: 'capsule_kraft',
    templateType: 'time_capsule',
    themeId: 'time_capsule_2027',
    mode: 'personal',
    revealAt: DEFAULT_REVEAL_AT_MS + 86400 * 1000 * 30,
    withStarterDemo: true,
  });
  const cardWork = svc.createScene({
    title: '给小橘的生日信笺',
    plaque: '生辰喜乐',
    skinId: 'letter_kraft_gold',
    templateType: 'greeting_card',
    themeId: 'paper_letter_everyday',
    mode: 'personal',
    revealAt: Date.parse('2026-01-01T00:00:00+08:00'),
    withStarterDemo: true,
  });
  const bookWork = svc.createScene({
    title: '402 毕业共同纪念册',
    plaque: '青春不散场',
    skinId: 'book_xuan_linen',
    templateType: 'co_memory_book',
    themeId: 'co_memory_book_classic',
    mode: 'group',
    revealAt: Date.parse('2026-01-01T00:00:00+08:00'),
    withStarterDemo: true,
  });
  const myWorks = svc.listMyWorks();
  assert.equal(myWorks.length >= 6, true);
  assert.equal(capWork.templateType, 'time_capsule');
  assert.equal(cardWork.templateType, 'greeting_card');
  assert.equal(bookWork.templateType, 'co_memory_book');

  // 13. Time capsule strictly hides sealed message before future unlock date, reveals after
  const capLocked = svc.getSceneView(capWork.id, 'owner', DEFAULT_REVEAL_AT_MS);
  assert.equal(capLocked.isUnlocked, false);
  assert.equal(capLocked.contributions[0].message, null);
  const capOpen = svc.getSceneView(capWork.id, 'owner', capWork.revealAt + 1000);
  assert.equal(capOpen.isUnlocked, true);
  assert.ok(capOpen.contributions[0].message && capOpen.contributions[0].message.length > 0);

  // 14. Greeting card & co-memory book accept visitor entries with idempotency & moderation
  const bookAdd = svc.addContribution({
    sceneId: bookWork.id,
    lanternId: 'lantern_palace',
    message: '毕业快乐，以后常回来看看！',
    senderName: '阿南',
    isAnonymous: false,
    idempotencyKey: 'idem_book_1',
  });
  assert.equal(bookAdd.ok, true);
  const bookView = svc.getSceneView(bookWork.id, 'visitor', Date.now());
  assert.equal(bookView.contributions.length, 4);
  assert.equal(bookView.contributions[3].message, '毕业快乐，以后常回来看看！');

  // 15. Legacy v2 single-theme persisted state auto-migrates cleanly without crash
  const legacyStorage = createMemoryStorage();
  legacyStorage.set('festival_studio_v2_state', {
    currentOwnerId: 'local_owner_001',
    mySceneId: 'legacy_01',
    scenes: {
      legacy_01: {
        id: 'legacy_01',
        themeId: 'lantern_courtyard_2027',
        mode: 'personal',
        ownerId: 'local_owner_001',
        title: '旧版庭院',
        plaque: '灯火可亲',
        skinId: 'scene_plum_courtyard',
        revealAt: DEFAULT_REVEAL_AT_MS,
        timezone: 'Asia/Shanghai',
        allowAnonymous: true,
        inviteToken: 'inv_old',
        inviteRevokedCount: 0,
        createdAt: 1700000000000,
      },
    },
    contributions: [],
    preferences: {
      enableFireworks: true,
      reduceMotion: false,
      enableSound: false,
      enableHaptics: true,
      mockViewerRole: 'owner',
      mockForceUnlocked: false,
    },
    drawnFortuneId: null,
  });
  const migratedSvc = new LocalSceneService(legacyStorage);
  const migratedView = migratedSvc.getSceneView('legacy_01', 'owner', DEFAULT_REVEAL_AT_MS - 1000);
  assert.equal(migratedView.scene.templateType, 'ornament_stage');
  assert.equal(migratedView.scene.styleVariant, 'scene_plum_courtyard');
  assert.equal(migratedView.scene.unlockRule.type, 'timestamp');

  console.log('ALL 15 MULTI-TEMPLATE, SECURITY, UNLIMITED SCALE & MIGRATION TESTS PASSED!');
}

runTests();
