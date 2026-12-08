/**
 * 生产云函数网关（cloudfunctions/lanternGateway/index.js）全量安全与契约单测
 * 覆盖全部 10 个云端动作：权限校验、时间锁、邀请撤销、内容安全、手绘复核、105 人跨 100 条分页与防重幂等。
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createHandler } = require('../cloudfunctions/lanternGateway/index.js');

function createMockCloud() {
  const collections = {
    scenes: new Map(),
    contributions: new Map(),
    reports: new Map(),
  };
  let seq = 1;
  let currentOpenId = 'openid_owner';
  const mediaChecks = [];

  function matches(doc, filter) {
    return Object.entries(filter).every(([k, v]) => doc[k] === v);
  }

  function makeQuery(colName, filter = {}, orderSpec = null, skipCount = 0, limitCount = 100) {
    const getFiltered = () => {
      let arr = Array.from(collections[colName].values())
        .filter((doc) => matches(doc, filter))
        .map((doc) => JSON.parse(JSON.stringify(doc)));
      if (orderSpec) {
        arr.sort((a, b) => {
          const av = a[orderSpec.field] || 0;
          const bv = b[orderSpec.field] || 0;
          return orderSpec.dir === 'desc' ? bv - av : av - bv;
        });
      }
      return arr;
    };
    return {
      orderBy(field, dir = 'asc') {
        return makeQuery(colName, filter, { field, dir }, skipCount, limitCount);
      },
      skip(n) {
        return makeQuery(colName, filter, orderSpec, n, limitCount);
      },
      limit(n) {
        // 强制模拟微信云开发单次最多返回 100 条的真实上限
        return makeQuery(colName, filter, orderSpec, skipCount, Math.min(n, 100));
      },
      async count() {
        return { total: getFiltered().length };
      },
      async get() {
        const sliced = getFiltered().slice(skipCount, skipCount + limitCount);
        return { data: sliced };
      },
    };
  }

  const cloud = {
    setOpenId(id) {
      currentOpenId = id;
    },
    mediaChecks,
    collections,
    getWXContext() {
      return { OPENID: currentOpenId };
    },
    async getTempFileURL({ fileList }) {
      return {
        fileList: fileList.map((fileID) => ({
          fileID,
          tempFileURL: `https://mock-tcb.example.com/${encodeURIComponent(fileID)}`,
        })),
      };
    },
    openapi: {
      security: {
        async msgSecCheck({ content }) {
          const unsafe = ['违禁词', '涉黄测试', '广告诈骗'].some((bad) => String(content).includes(bad));
          return { result: { suggest: unsafe ? 'risky' : 'pass' } };
        },
        async mediaCheckAsync(payload) {
          mediaChecks.push(payload);
          return { errCode: 0, traceId: `trace_${mediaChecks.length}` };
        },
      },
    },
    database() {
      return {
        collection(colName) {
          if (!collections[colName]) collections[colName] = new Map();
          return {
            where(filter) {
              return makeQuery(colName, filter);
            },
            doc(id) {
              return {
                async get() {
                  const found = collections[colName].get(id);
                  if (!found) throw new Error('document not found');
                  return { data: JSON.parse(JSON.stringify(found)) };
                },
                async update({ data }) {
                  const found = collections[colName].get(id);
                  if (!found) throw new Error('document not found');
                  collections[colName].set(id, { ...found, ...JSON.parse(JSON.stringify(data)) });
                  return { stats: { updated: 1 } };
                },
              };
            },
            async add({ data }) {
              const _id = `${colName}_${seq++}`;
              collections[colName].set(_id, { _id, ...JSON.parse(JSON.stringify(data)) });
              return { _id };
            },
          };
        },
      };
    },
  };

  return cloud;
}

async function runGatewayTests() {
  const cloud = createMockCloud();
  const main = createHandler(cloud);

  // 1. Rejects missing OPENID
  cloud.setOpenId('');
  const noAuth = await main({ action: 'getMySceneId' });
  assert.equal(noAuth.ok, false);

  // 2. createScene blocks unsafe title via msgSecCheck
  cloud.setOpenId('openid_owner');
  const badScene = await main({ action: 'createScene', title: '这是违禁词小院', plaque: '灯火可亲', skinId: 'scene_plum_courtyard', mode: 'personal' });
  assert.equal(badScene.ok, false);

  // 3. createScene succeeds & sanitizes unknown skin/plaque
  const futureUnlock = Date.now() + 3600_000 * 24;
  const createdRes = await main({
    action: 'createScene',
    title: '新春暖灯小院',
    plaque: '未知非法横批',
    skinId: 'invalid_skin',
    mode: 'personal',
    revealAt: futureUnlock,
    allowAnonymous: false,
  });
  assert.equal(createdRes.ok, true);
  const scene = createdRes.data;
  assert.ok(scene.id);
  assert.equal(scene.plaque, '灯火可亲');
  assert.equal(scene.skinId, 'scene_plum_courtyard');
  assert.equal(scene.allowAnonymous, false);
  assert.ok(scene.inviteToken.startsWith('inv_'));

  // 4. getMySceneId returns owner's scene & isolates other users
  const ownerIdRes = await main({ action: 'getMySceneId' });
  assert.equal(ownerIdRes.data, scene.id);
  cloud.setOpenId('openid_friend_a');
  const friendIdRes = await main({ action: 'getMySceneId' });
  assert.equal(friendIdRes.data, null);

  // 5. Visitor cannot view scene without valid inviteToken, and never receives inviteToken in response
  const badVisit = await main({ action: 'getScene', sceneId: scene.id, inviteToken: 'wrong_token' });
  assert.equal(badVisit.ok, false);
  assert.equal(badVisit.code, 'INVITE_REVOKED');

  const okVisit = await main({ action: 'getScene', sceneId: scene.id, inviteToken: scene.inviteToken });
  assert.equal(okVisit.ok, true);
  assert.equal(okVisit.data.viewerRole, 'visitor');
  assert.equal(okVisit.data.scene.inviteToken, '', 'Visitor response must strip inviteToken');

  // 6. addContribution: blocks unsafe message/sender/voucher, enforces allowAnonymous=false, uploads mediaCheckAsync, idempotent
  const badMsg = await main({
    action: 'addContribution',
    sceneId: scene.id,
    inviteToken: scene.inviteToken,
    lanternId: 'lantern_lion',
    message: '带广告诈骗的内容',
    senderName: '好友A',
    isAnonymous: true,
    idempotencyKey: 'gw_bad_1',
  });
  assert.equal(badMsg.ok, false);

  const badSender = await main({
    action: 'addContribution',
    sceneId: scene.id,
    inviteToken: scene.inviteToken,
    lanternId: 'lantern_lion',
    message: '新年快乐！',
    senderName: '违禁词昵称',
    isAnonymous: false,
    idempotencyKey: 'gw_bad_2',
  });
  assert.equal(badSender.ok, false);

  const add1 = await main({
    action: 'addContribution',
    sceneId: scene.id,
    inviteToken: scene.inviteToken,
    lanternId: 'lantern_diy',
    message: '祝你 2027 岁岁常欢！',
    senderName: '阿北',
    isAnonymous: true, // scene has allowAnonymous=false -> server MUST force false
    customDrawingPath: 'cloud://env-prod/drawings/d1.png',
    voucher: { title: '开春请你吃热火锅', note: '见面撕票' },
    idempotencyKey: 'gw_idem_1',
  });
  assert.equal(add1.ok, true);
  assert.equal(add1.data.isAnonymous, false, 'Server must enforce allowAnonymous=false');
  assert.equal(add1.data.senderName, '阿北');
  assert.equal(cloud.mediaChecks.length, 1, 'DIY cloud drawing must trigger mediaCheckAsync');

  const add1Dup = await main({
    action: 'addContribution',
    sceneId: scene.id,
    inviteToken: scene.inviteToken,
    lanternId: 'lantern_diy',
    message: '祝你 2027 岁岁常欢！',
    senderName: '阿北',
    isAnonymous: false,
    idempotencyKey: 'gw_idem_1',
  });
  assert.equal(add1Dup.ok, true);
  assert.equal(add1Dup.data.id, add1.data.id, 'Idempotency must prevent duplicate write');

  // 7. Time-lock: owner cannot read body OR redeem voucher before revealAt; DIY cloud:// URL auto-signed for free-tier storage
  cloud.setOpenId('openid_owner');
  const ownerLocked = await main({ action: 'getScene', sceneId: scene.id });
  assert.equal(ownerLocked.data.isUnlocked, false);
  assert.equal(ownerLocked.data.contributions[0].message, null);
  assert.equal(ownerLocked.data.contributions[0].voucher, null);
  assert.ok(
    ownerLocked.data.contributions[0].customDrawingPath.startsWith('https://'),
    'Gateway must resolve cloud:// drawing to signed temp HTTPS URL for free-tier private storage'
  );
  const earlyRedeem = await main({ action: 'redeemVoucher', sceneId: scene.id, contributionId: add1.data.id });
  assert.equal(earlyRedeem.ok, false);

  // 8. Owner-only settings guard & unlock
  cloud.setOpenId('openid_friend_a');
  const intruderEdit = await main({ action: 'updateSceneSettings', sceneId: scene.id, patch: { title: '黑客改名' } });
  assert.equal(intruderEdit.ok, false);
  const intruderRevoke = await main({ action: 'revokeInviteToken', sceneId: scene.id });
  assert.equal(intruderRevoke.ok, false);

  cloud.setOpenId('openid_owner');
  const unlockRes = await main({
    action: 'updateSceneSettings',
    sceneId: scene.id,
    patch: { revealAt: Date.now() - 5000, title: '暖灯已启封' },
  });
  assert.equal(unlockRes.ok, true);
  assert.equal(unlockRes.data.title, '暖灯已启封');

  // 9. After unlock: owner reads message & redeems once; visitor STILL cannot read personal message!
  const ownerUnlocked = await main({ action: 'getScene', sceneId: scene.id });
  assert.equal(ownerUnlocked.data.isUnlocked, true);
  assert.equal(ownerUnlocked.data.contributions[0].message, '祝你 2027 岁岁常欢！');

  cloud.setOpenId('openid_friend_a');
  const visitorUnlocked = await main({ action: 'getScene', sceneId: scene.id, inviteToken: scene.inviteToken });
  assert.equal(visitorUnlocked.data.contributions[0].message, null, 'Personal scene must never leak private letters to visitors');

  cloud.setOpenId('openid_owner');
  const redeemOk = await main({ action: 'redeemVoucher', sceneId: scene.id, contributionId: add1.data.id });
  assert.equal(redeemOk.ok, true);
  const redeemTwice = await main({ action: 'redeemVoucher', sceneId: scene.id, contributionId: add1.data.id });
  assert.equal(redeemTwice.ok, false);

  // 10. Revoke invite token immediately blocks old link for both getScene & addContribution
  const oldToken = scene.inviteToken;
  const revoked = await main({ action: 'revokeInviteToken', sceneId: scene.id });
  assert.equal(revoked.ok, true);
  assert.notEqual(revoked.data.inviteToken, oldToken);

  cloud.setOpenId('openid_friend_b');
  const oldGet = await main({ action: 'getScene', sceneId: scene.id, inviteToken: oldToken });
  assert.equal(oldGet.ok, false);
  assert.equal(oldGet.code, 'INVITE_REVOKED');
  const oldWrite = await main({
    action: 'addContribution',
    sceneId: scene.id,
    inviteToken: oldToken,
    lanternId: 'lantern_lion',
    message: '旧链接尝试写入',
    senderName: '好友B',
    isAnonymous: false,
    idempotencyKey: 'gw_old_token',
  });
  assert.equal(oldWrite.ok, false);
  assert.equal(oldWrite.code, 'INVITE_REVOKED');

  // 11. Delete permission check (third-party blocked, author/owner allowed) & report logging
  const thirdPartyDel = await main({ action: 'deleteContribution', sceneId: scene.id, contributionId: add1.data.id });
  assert.equal(thirdPartyDel.ok, false);
  const repRes = await main({ action: 'reportContribution', sceneId: scene.id, contributionId: add1.data.id, reason: 'spam' });
  assert.equal(repRes.ok, true);
  assert.equal(cloud.collections.reports.size, 1);

  cloud.setOpenId('openid_owner');
  const ownerDel = await main({ action: 'deleteContribution', sceneId: scene.id, contributionId: add1.data.id });
  assert.equal(ownerDel.ok, true);

  // 12. 105-friend pagination & unlimited slot allocation beyond CloudBase 100-doc limit!
  const crowdRes = await main({
    action: 'createScene',
    title: '百人共创灯院',
    plaque: '万事胜意',
    skinId: 'scene_warm_corridor',
    mode: 'group',
    revealAt: Date.now() - 1000,
    allowAnonymous: true,
  });
  assert.equal(crowdRes.ok, true);
  const crowdId = crowdRes.data.id;
  const crowdToken = crowdRes.data.inviteToken;

  cloud.setOpenId('openid_friend_c');
  const slotSet = new Set();
  for (let i = 0; i < 105; i++) {
    const r = await main({
      action: 'addContribution',
      sceneId: crowdId,
      inviteToken: crowdToken,
      lanternId: 'lantern_persimmon',
      message: `祝福 ${i + 1}`,
      senderName: `朋友${i + 1}`,
      isAnonymous: false,
      idempotencyKey: `gw_crowd_${i}`,
    });
    assert.equal(r.ok, true);
    const key = `${r.data.pageIndex}:${r.data.slotIndex}`;
    assert.equal(slotSet.has(key), false, `Slot collision in gateway: ${key}`);
    slotSet.add(key);
  }
  const crowdView = await main({ action: 'getScene', sceneId: crowdId, inviteToken: crowdToken });
  assert.equal(crowdView.ok, true);
  assert.equal(crowdView.data.contributions.length, 105, 'Must paginate past 100-doc CloudBase limit');
  assert.equal(crowdView.data.totalPages, 12);
  assert.equal(crowdView.data.contributions[104].message, '祝福 105', 'Group unlocked scene shares blessings with visitors');

  console.log('ALL 12 CLOUDBASE GATEWAY SECURITY, AUTH, PAGINATION & SCALE TESTS PASSED!');
}

runGatewayTests().catch((err) => {
  console.error('GATEWAY TEST FAILED:', err);
  process.exit(1);
});
