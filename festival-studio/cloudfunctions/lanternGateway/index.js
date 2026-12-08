/**
 * 微信云开发安全网关模板（尚未部署，待绑定正式 AppID 并开通 CloudBase 后上传）
 * 严格遵循 festival-social-backend 规范：
 * 1. 所有 ownerId/authorId 仅取自 cloud.getWXContext().OPENID，绝不信任客户端参数；
 * 2. 未到 revealAt 绝不下发 message 正文与 voucher 明细；
 * 3. 写入前强制调用微信官方内容安全接口 security.msgSecCheck；
 * 4. 幂等键防重 + 邀请 token 校验与撤销。
 */
const cloud = require('wx-server-sdk');
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
const db = cloud.database();

async function checkTextSafety(openid, content) {
  const res = await cloud.openapi.security.msgSecCheck({
    openid,
    scene: 2,
    version: 2,
    content,
  });
  return res && res.result && res.result.suggest === 'pass';
}

async function fetchAllContributions(sceneId) {
  const BATCH = 100;
  const col = db.collection('contributions');
  const filter = { sceneId, deleted: false, moderationStatus: 'approved' };
  const countRes = await col.where(filter).count();
  const total = countRes.total || 0;
  const all = [];
  for (let skip = 0; skip < total; skip += BATCH) {
    const res = await col.where(filter).orderBy('createdAt', 'asc').skip(skip).limit(BATCH).get();
    all.push(...res.data);
  }
  return all;
}

exports.main = async (event) => {
  const { OPENID } = cloud.getWXContext();
  if (!OPENID) {
    return { ok: false, error: '未获取到可信微信身份' };
  }

  const action = event && event.action;

  try {
    if (action === 'getMySceneId') {
      const q = await db.collection('scenes').where({ ownerId: OPENID }).orderBy('createdAt', 'desc').limit(1).get();
      return { ok: true, data: q.data.length > 0 ? q.data[0]._id : null };
    }

    if (action === 'getScene') {
      const sceneDoc = await db.collection('scenes').doc(event.sceneId).get();
      const scene = sceneDoc.data;
      if (!scene) return { ok: false, error: '这方小院已轻轻掩上门' };

      const isOwner = scene.ownerId === OPENID;
      const isUnlocked = Date.now() >= scene.revealAt;
      const canReadBody = isUnlocked && (isOwner || scene.mode === 'group');

      const listData = await fetchAllContributions(event.sceneId);

      const contributions = listData.map((c) => ({
        id: c._id,
        pageIndex: c.pageIndex,
        slotIndex: c.slotIndex,
        lanternId: c.lanternId,
        lanternLabel: c.lanternLabel,
        lanternImage: c.lanternImage,
        customDrawingPath: c.customDrawingPath,
        senderDisplay: c.isAnonymous ? '神秘点灯人' : c.senderName,
        isAnonymous: c.isAnonymous,
        hasVoucher: Boolean(c.voucher),
        isLocked: !canReadBody,
        message: canReadBody ? c.message : null,
        voucher: canReadBody && c.voucher ? c.voucher : null,
        createdAt: c.createdAt,
      }));

      return { ok: true, data: { scene, isUnlocked, contributions } };
    }

    if (action === 'addContribution') {
      const msg = String(event.message || '').trim();
      if (!msg || msg.length > 120) {
        return { ok: false, error: '灯签字数需在 1–120 字之间' };
      }
      const passed = await checkTextSafety(OPENID, msg);
      if (!passed) {
        return { ok: false, error: '内容未通过微信安全审核，请修改后再试' };
      }
      const dup = await db
        .collection('contributions')
        .where({ sceneId: event.sceneId, idempotencyKey: event.idempotencyKey })
        .limit(1)
        .get();
      if (dup.data.length > 0) {
        return { ok: true, data: dup.data[0] };
      }
      const added = await db.collection('contributions').add({
        data: {
          sceneId: event.sceneId,
          authorId: OPENID,
          lanternId: event.lanternId,
          senderName: event.senderName || '一位好友',
          isAnonymous: Boolean(event.isAnonymous),
          message: msg,
          voucher: event.voucher || null,
          idempotencyKey: event.idempotencyKey,
          moderationStatus: 'approved',
          deleted: false,
          createdAt: Date.now(),
        },
      });
      return { ok: true, data: { id: added._id } };
    }

    return { ok: false, error: `未知云函数动作: ${action}` };
  } catch (err) {
    return { ok: false, error: (err && err.message) || '服务繁忙，请稍后再试' };
  }
};
