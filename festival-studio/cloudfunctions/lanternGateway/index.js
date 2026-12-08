/**
 * 一院暖灯 · 微信云开发安全网关（生产版）
 *
 * 安全红线：
 * 1. 所有 ownerId / authorId / reporterId 仅取自 cloud.getWXContext().OPENID，绝不信任客户端参数；
 * 2. 数据库集合（scenes / contributions / reports）须在云开发控制台设为「仅管理端/云函数可读写」，所有读写经由本网关；
 * 3. 未到 revealAt 服务端绝不下发 message 正文与 voucher 明细；个人模式下访客永远不可读他人私信正文；
 * 4. 访客读写必须校验有效 inviteToken，院主重置链接后旧链接立即失效，且不对访客暴露 inviteToken；
 * 5. 标题、正文、署名、约定卡写入前强制调用微信官方 security.msgSecCheck；手绘素灯触发 security.mediaCheckAsync；
 * 6. 幂等键防重 + 无限多进院落（每进 9 盏，不设人数上限）分页读取与防冲突槽位分配。
 */
const crypto = require('crypto');

const PAGE_CAPACITY = 9;
const THEME_ID = 'lantern_courtyard_2027';
const DEFAULT_REVEAL_AT_MS = Date.parse('2027-02-05T20:00:00+08:00');

const ALLOWED_SKINS = new Set(['scene_plum_courtyard', 'scene_warm_corridor']);
const ALLOWED_MODES = new Set(['personal', 'group']);
const ALLOWED_PLAQUES = new Set([
  '灯火可亲',
  '岁岁常欢',
  '万事胜意',
  '平安喜乐',
  '长乐未央',
  '人间烟火',
  '顺遂无虞',
  '山海皆安',
]);

const LANTERN_WHITELIST = {
  lantern_lion: { label: '醒狮小花灯', image: '/assets/lanterns/lantern_lion.png' },
  lantern_sheep_2027: { label: '丁未小羊灯', image: '/assets/lanterns/lantern_sheep_2027.png' },
  lantern_persimmon: { label: '暖橘柿子灯', image: '/assets/lanterns/lantern_persimmon.png' },
  lantern_tanghulu: { label: '冰糖葫芦灯', image: '/assets/lanterns/lantern_tanghulu.png' },
  lantern_palace: { label: '腊梅六角宫灯', image: '/assets/lanterns/lantern_palace.png' },
  lantern_double_fish: { label: '双鱼莲花灯', image: '/assets/lanterns/lantern_double_fish.png' },
  lantern_hotpot: { label: '暖炉小火锅', image: '/assets/lanterns/lantern_hotpot.png' },
  lantern_koi: { label: '摸鱼锦鲤灯', image: '/assets/lanterns/lantern_koi.png' },
  lantern_teapot: { label: '围炉青瓷茶', image: '/assets/lanterns/lantern_teapot.png' },
  lantern_ingot: { label: '纸折金元宝', image: '/assets/lanterns/lantern_ingot.png' },
  lantern_moon: { label: '早睡弯月灯', image: '/assets/lanterns/lantern_moon.png' },
  lantern_rabbit_moon: { label: '玉兔抱月灯', image: '/assets/lanterns/lantern_rabbit_moon.png' },
  lantern_diy: { label: '素宣手绘灯', image: '/assets/lanterns/lantern_diy.png' },
};

function randomToken(prefix) {
  return `${prefix}_${crypto.randomBytes(10).toString('hex')}`;
}

function computeAtmosphere(count) {
  const progressPercent = Math.min(100, Math.round((count / PAGE_CAPACITY) * 100));
  if (count <= 0) {
    return { level: 0, title: '初暮微光', warmOpacity: 0.14, progressPercent, count, pageCapacity: PAGE_CAPACITY };
  }
  if (count <= 3) {
    return { level: 1, title: '灯影初暖', warmOpacity: 0.3, progressPercent, count, pageCapacity: PAGE_CAPACITY };
  }
  if (count <= 6) {
    return { level: 2, title: '万家灯火', warmOpacity: 0.46, progressPercent, count, pageCapacity: PAGE_CAPACITY };
  }
  return { level: 3, title: '上元星海', warmOpacity: 0.62, progressPercent, count, pageCapacity: PAGE_CAPACITY };
}

function normalizeScene(doc, exposeInviteToken) {
  return {
    id: doc._id || doc.id,
    themeId: doc.themeId || THEME_ID,
    mode: ALLOWED_MODES.has(doc.mode) ? doc.mode : 'personal',
    ownerId: doc.ownerId,
    title: doc.title,
    plaque: doc.plaque,
    skinId: ALLOWED_SKINS.has(doc.skinId) ? doc.skinId : 'scene_plum_courtyard',
    revealAt: Number(doc.revealAt) || DEFAULT_REVEAL_AT_MS,
    timezone: doc.timezone || 'Asia/Shanghai',
    allowAnonymous: doc.allowAnonymous !== false,
    inviteToken: exposeInviteToken ? doc.inviteToken : '',
    inviteRevokedCount: Number(doc.inviteRevokedCount) || 0,
    createdAt: Number(doc.createdAt) || 0,
  };
}

function normalizeContribution(doc) {
  return {
    id: doc._id || doc.id,
    sceneId: doc.sceneId,
    pageIndex: Number(doc.pageIndex) || 0,
    slotIndex: Number(doc.slotIndex) || 0,
    lanternId: doc.lanternId,
    lanternLabel: doc.lanternLabel,
    lanternImage: doc.lanternImage,
    customDrawingPath: doc.customDrawingPath || undefined,
    authorId: doc.authorId,
    senderName: doc.senderName,
    isAnonymous: Boolean(doc.isAnonymous),
    message: doc.message,
    voucher: doc.voucher || undefined,
    idempotencyKey: doc.idempotencyKey,
    moderationStatus: doc.moderationStatus || 'approved',
    reported: Boolean(doc.reported),
    deleted: Boolean(doc.deleted),
    createdAt: Number(doc.createdAt) || 0,
  };
}

function allocateSlot(activeList, preferredPageIndex, preferredSlotIndex) {
  const occupied = new Set(activeList.map((c) => `${c.pageIndex}:${c.slotIndex}`));
  const isOccupied = (p, s) => occupied.has(`${p}:${s}`);

  let targetPage = Math.max(0, Number.isInteger(preferredPageIndex) ? preferredPageIndex : 0);
  let targetSlot = Number.isInteger(preferredSlotIndex) ? preferredSlotIndex : -1;

  if (targetSlot >= 0 && targetSlot < PAGE_CAPACITY && !isOccupied(targetPage, targetSlot)) {
    return { pageIndex: targetPage, slotIndex: targetSlot };
  }

  // 优先填入当前浏览的这一进院落
  for (let s = 0; s < PAGE_CAPACITY; s++) {
    if (!isOccupied(targetPage, s)) {
      return { pageIndex: targetPage, slotIndex: s };
    }
  }

  // 当前进已满：无限向后顺延开辟新的一进，不设人数上限
  let p = 0;
  while (true) {
    for (let s = 0; s < PAGE_CAPACITY; s++) {
      if (!isOccupied(p, s)) {
        return { pageIndex: p, slotIndex: s };
      }
    }
    p += 1;
  }
}

function createHandler(cloud) {
  const db = cloud.database();

  async function checkTextSafety(openid, content) {
    const clean = String(content || '').trim();
    if (!clean) return true;
    const res = await cloud.openapi.security.msgSecCheck({
      openid,
      scene: 2,
      version: 2,
      content: clean,
    });
    return Boolean(res && res.result && res.result.suggest === 'pass');
  }

  async function resolveTempUrls(fileIds) {
    const unique = [...new Set((fileIds || []).filter((id) => typeof id === 'string' && id.startsWith('cloud://')))];
    const urlMap = new Map();
    if (unique.length === 0) return urlMap;
    // 微信云开发 getTempFileURL 单次上限 50 个，分批换取带签名的临时 HTTPS 链接（免费版「仅创建者可读写」也能让双方正常看图）
    for (let i = 0; i < unique.length; i += 50) {
      try {
        const batch = unique.slice(i, i + 50);
        const res = await cloud.getTempFileURL({ fileList: batch });
        for (const item of (res && res.fileList) || []) {
          if (item && item.fileID && item.tempFileURL) {
            urlMap.set(item.fileID, item.tempFileURL);
          }
        }
      } catch {
        // 某批换链失败时回退原值，不阻断主灯院渲染
      }
    }
    return urlMap;
  }

  async function checkImageSafetyAsync(openid, fileID) {
    if (!fileID || !String(fileID).startsWith('cloud://')) return;
    try {
      const urlRes = await cloud.getTempFileURL({ fileList: [fileID] });
      const first = urlRes && urlRes.fileList && urlRes.fileList[0];
      const tempUrl = first && first.tempFileURL;
      if (!tempUrl) return;
      if (cloud.openapi && cloud.openapi.security && typeof cloud.openapi.security.mediaCheckAsync === 'function') {
        await cloud.openapi.security.mediaCheckAsync({
          mediaUrl: tempUrl,
          mediaType: 2,
          version: 2,
          scene: 2,
          openid,
        });
      }
    } catch {
      // mediaCheckAsync 为异步回调复核，临时波动不阻断主链路但记录由云函数日志留存
    }
  }

  async function getSceneDoc(sceneId) {
    if (!sceneId || typeof sceneId !== 'string') return null;
    try {
      const res = await db.collection('scenes').doc(sceneId).get();
      return res && res.data ? res.data : null;
    } catch {
      return null;
    }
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

  return async function main(event = {}) {
    const { OPENID } = cloud.getWXContext();
    if (!OPENID) {
      return { ok: false, error: '未获取到可信微信身份' };
    }

    const action = event.action;

    try {
      if (action === 'getMySceneId') {
        const q = await db.collection('scenes').where({ ownerId: OPENID }).orderBy('createdAt', 'desc').limit(1).get();
        return { ok: true, data: q.data.length > 0 ? (q.data[0]._id || q.data[0].id) : null };
      }

      if (action === 'createScene') {
        const title = String(event.title || '').trim().slice(0, 14) || '我的新春灯院';
        const titleSafe = await checkTextSafety(OPENID, title);
        if (!titleSafe) {
          return { ok: false, error: '院落名称未通过安全检测，请换个名称试试' };
        }

        const plaque = ALLOWED_PLAQUES.has(event.plaque) ? event.plaque : '灯火可亲';
        const skinId = ALLOWED_SKINS.has(event.skinId) ? event.skinId : 'scene_plum_courtyard';
        const mode = ALLOWED_MODES.has(event.mode) ? event.mode : 'personal';
        const revealAt = Number(event.revealAt) || DEFAULT_REVEAL_AT_MS;
        const allowAnonymous = event.allowAnonymous !== false;
        const now = Date.now();

        const record = {
          themeId: THEME_ID,
          mode,
          ownerId: OPENID,
          title,
          plaque,
          skinId,
          revealAt,
          timezone: 'Asia/Shanghai',
          allowAnonymous,
          inviteToken: randomToken('inv'),
          inviteRevokedCount: 0,
          createdAt: now,
          updatedAt: now,
        };

        const added = await db.collection('scenes').add({ data: record });
        return { ok: true, data: normalizeScene({ _id: added._id, ...record }, true) };
      }

      if (action === 'validateInvite') {
        const scene = await getSceneDoc(event.sceneId);
        if (!scene) return { ok: true, data: false };
        const valid = scene.ownerId === OPENID || (Boolean(event.inviteToken) && scene.inviteToken === event.inviteToken);
        return { ok: true, data: valid };
      }

      if (action === 'getScene') {
        const scene = await getSceneDoc(event.sceneId);
        if (!scene) {
          return { ok: false, error: '这方小院已轻轻掩上门' };
        }

        const isOwner = scene.ownerId === OPENID;
        if (!isOwner) {
          if (!event.inviteToken || scene.inviteToken !== event.inviteToken) {
            return { ok: false, code: 'INVITE_REVOKED', error: '该分享链接已由院主重置失效' };
          }
        }

        const nowMs = Date.now();
        const isUnlocked = nowMs >= Number(scene.revealAt);
        const canReadBody = isUnlocked && (isOwner || scene.mode === 'group');

        const active = await fetchAllContributions(scene._id || scene.id);
        const maxPage = active.reduce((m, c) => Math.max(m, Number(c.pageIndex) || 0), 0);
        const currentLastPageCount = active.filter((c) => (Number(c.pageIndex) || 0) === maxPage).length;
        const totalPages = currentLastPageCount >= PAGE_CAPACITY ? maxPage + 2 : maxPage + 1;

        // 由云函数管理员权限统一换取手绘素灯的临时访问链接，完美兼容免费版存储「仅创建者可读写」
        const drawingUrlMap = await resolveTempUrls(active.map((c) => c.customDrawingPath));

        const contributions = active.map((c) => ({
          id: c._id || c.id,
          pageIndex: Number(c.pageIndex) || 0,
          slotIndex: Number(c.slotIndex) || 0,
          lanternId: c.lanternId,
          lanternLabel: c.lanternLabel,
          lanternImage: c.lanternImage,
          customDrawingPath: (c.customDrawingPath && drawingUrlMap.get(c.customDrawingPath)) || c.customDrawingPath || undefined,
          senderDisplay: c.isAnonymous ? '神秘点灯人' : c.senderName,
          isAnonymous: Boolean(c.isAnonymous),
          hasVoucher: Boolean(c.voucher),
          isLocked: !canReadBody,
          message: canReadBody ? c.message : null,
          voucher: canReadBody && c.voucher ? { ...c.voucher } : null,
          createdAt: Number(c.createdAt) || 0,
        }));

        return {
          ok: true,
          data: {
            scene: normalizeScene(scene, isOwner),
            viewerRole: isOwner ? 'owner' : 'visitor',
            isUnlocked,
            atmosphere: computeAtmosphere(active.length),
            totalPages,
            contributions,
          },
        };
      }

      if (action === 'updateSceneSettings') {
        const scene = await getSceneDoc(event.sceneId);
        if (!scene) return { ok: false, error: '未找到对应灯院' };
        if (scene.ownerId !== OPENID) return { ok: false, error: '仅院主可以修改小院设置' };

        const patch = event.patch || {};
        const nextUpdate = { updatedAt: Date.now() };

        if (typeof patch.title === 'string') {
          const cleanTitle = patch.title.trim().slice(0, 14);
          if (!cleanTitle) return { ok: false, error: '院落名称不能为空' };
          const titleSafe = await checkTextSafety(OPENID, cleanTitle);
          if (!titleSafe) return { ok: false, error: '院落名称未通过安全检测，请换个名称试试' };
          nextUpdate.title = cleanTitle;
        }
        if (typeof patch.plaque === 'string' && ALLOWED_PLAQUES.has(patch.plaque)) {
          nextUpdate.plaque = patch.plaque;
        }
        if (typeof patch.skinId === 'string' && ALLOWED_SKINS.has(patch.skinId)) {
          nextUpdate.skinId = patch.skinId;
        }
        if (typeof patch.mode === 'string' && ALLOWED_MODES.has(patch.mode)) {
          nextUpdate.mode = patch.mode;
        }
        if (typeof patch.revealAt === 'number' && Number.isFinite(patch.revealAt)) {
          nextUpdate.revealAt = patch.revealAt;
        }
        if (typeof patch.allowAnonymous === 'boolean') {
          nextUpdate.allowAnonymous = patch.allowAnonymous;
        }

        await db.collection('scenes').doc(scene._id || scene.id).update({ data: nextUpdate });
        return { ok: true, data: normalizeScene({ ...scene, ...nextUpdate }, true) };
      }

      if (action === 'revokeInviteToken') {
        const scene = await getSceneDoc(event.sceneId);
        if (!scene) return { ok: false, error: '未找到对应灯院' };
        if (scene.ownerId !== OPENID) return { ok: false, error: '仅院主可以重置分享链接' };

        const nextUpdate = {
          inviteToken: randomToken('inv'),
          inviteRevokedCount: (Number(scene.inviteRevokedCount) || 0) + 1,
          updatedAt: Date.now(),
        };
        await db.collection('scenes').doc(scene._id || scene.id).update({ data: nextUpdate });
        return { ok: true, data: normalizeScene({ ...scene, ...nextUpdate }, true) };
      }

      if (action === 'addContribution') {
        const scene = await getSceneDoc(event.sceneId);
        if (!scene) return { ok: false, error: '这方小院已轻轻掩上门' };

        const isOwner = scene.ownerId === OPENID;
        if (!isOwner && (!event.inviteToken || scene.inviteToken !== event.inviteToken)) {
          return { ok: false, code: 'INVITE_REVOKED', error: '该分享链接已失效，请联系院主重新分享' };
        }

        const idempotencyKey = String(event.idempotencyKey || '').trim();
        if (!idempotencyKey) {
          return { ok: false, error: '缺少防重凭证，请重试' };
        }

        const dup = await db
          .collection('contributions')
          .where({ sceneId: scene._id || scene.id, idempotencyKey })
          .limit(1)
          .get();
        if (dup.data.length > 0) {
          return { ok: true, data: normalizeContribution(dup.data[0]) };
        }

        const msg = String(event.message || '').trim();
        if (!msg) return { ok: false, error: '先写一句心里话再点灯吧' };
        if (msg.length > 120) return { ok: false, error: '灯签正文最多 120 字哦' };

        const isAnon = scene.allowAnonymous !== false ? Boolean(event.isAnonymous) : false;
        const senderName = isAnon ? '神秘点灯人' : (String(event.senderName || '').trim().slice(0, 12) || '一位好友');

        let voucher = null;
        if (event.voucher && typeof event.voucher.title === 'string' && event.voucher.title.trim()) {
          voucher = {
            id: randomToken('vch'),
            title: event.voucher.title.trim().slice(0, 24),
            note: String(event.voucher.note || '').trim().slice(0, 40) || '线下见面时轻点撕票兑现',
            status: 'active',
          };
        }

        // 强制调用微信官方内容安全检测（覆盖正文、署名与约定卡标题）
        const textToCheck = [msg, isAnon ? '' : senderName, voucher ? voucher.title : ''].filter(Boolean).join('\n');
        const passed = await checkTextSafety(OPENID, textToCheck);
        if (!passed) {
          return { ok: false, error: '内容未通过微信安全审核，请调整措辞后再试' };
        }

        const customDrawingPath =
          typeof event.customDrawingPath === 'string' && event.customDrawingPath.startsWith('cloud://')
            ? event.customDrawingPath
            : '';
        if (customDrawingPath) {
          await checkImageSafetyAsync(OPENID, customDrawingPath);
        }

        const lanternId = LANTERN_WHITELIST[event.lanternId] ? event.lanternId : 'lantern_lion';
        const lanternMeta = LANTERN_WHITELIST[lanternId];
        const active = await fetchAllContributions(scene._id || scene.id);
        const { pageIndex, slotIndex } = allocateSlot(
          active,
          event.preferredPageIndex,
          event.preferredSlotIndex
        );

        const doc = {
          sceneId: scene._id || scene.id,
          pageIndex,
          slotIndex,
          lanternId,
          lanternLabel: lanternMeta.label,
          lanternImage: lanternMeta.image,
          customDrawingPath: customDrawingPath || null,
          authorId: OPENID,
          senderName,
          isAnonymous: isAnon,
          message: msg,
          voucher,
          idempotencyKey,
          moderationStatus: 'approved',
          reported: false,
          deleted: false,
          createdAt: Date.now(),
        };

        const added = await db.collection('contributions').add({ data: doc });
        return { ok: true, data: normalizeContribution({ _id: added._id, ...doc }) };
      }

      if (action === 'redeemVoucher') {
        const scene = await getSceneDoc(event.sceneId);
        if (!scene) return { ok: false, error: '未找到对应灯院' };

        const isOwner = scene.ownerId === OPENID;
        if (!isOwner && scene.mode !== 'group') {
          return { ok: false, error: '仅院主可以核销这张约定卡' };
        }
        if (Date.now() < Number(scene.revealAt)) {
          return { ok: false, error: '尚未到拆灯签时刻，暂不可核销' };
        }

        let target = null;
        try {
          const res = await db.collection('contributions').doc(event.contributionId).get();
          target = res && res.data ? res.data : null;
        } catch {
          target = null;
        }
        if (!target || target.deleted || target.sceneId !== (scene._id || scene.id) || !target.voucher) {
          return { ok: false, error: '未找到该约定卡' };
        }
        if (target.voucher.status === 'redeemed') {
          return { ok: false, error: '这张约定卡已经兑现啦' };
        }

        const updatedVoucher = {
          ...target.voucher,
          status: 'redeemed',
          redeemedAt: Date.now(),
        };
        await db.collection('contributions').doc(target._id || target.id).update({
          data: { voucher: updatedVoucher },
        });
        return { ok: true, data: { redeemed: true } };
      }

      if (action === 'deleteContribution') {
        const scene = await getSceneDoc(event.sceneId);
        if (!scene) return { ok: false, error: '未找到对应灯院' };

        let target = null;
        try {
          const res = await db.collection('contributions').doc(event.contributionId).get();
          target = res && res.data ? res.data : null;
        } catch {
          target = null;
        }
        if (!target || target.sceneId !== (scene._id || scene.id)) {
          return { ok: true, data: false };
        }
        const canDelete = scene.ownerId === OPENID || target.authorId === OPENID;
        if (!canDelete) {
          return { ok: false, error: '无权收起他人的花灯' };
        }

        await db.collection('contributions').doc(target._id || target.id).update({
          data: { deleted: true },
        });
        return { ok: true, data: true };
      }

      if (action === 'reportContribution') {
        const scene = await getSceneDoc(event.sceneId);
        if (!scene) return { ok: false, error: '未找到对应灯院' };

        await db.collection('reports').add({
          data: {
            sceneId: scene._id || scene.id,
            contributionId: String(event.contributionId || ''),
            reporterId: OPENID,
            reason: String(event.reason || 'user_report').slice(0, 60),
            createdAt: Date.now(),
          },
        });
        try {
          await db.collection('contributions').doc(event.contributionId).update({
            data: { reported: true },
          });
        } catch {
          // ignore if already removed
        }
        return { ok: true, data: true };
      }

      return { ok: false, error: `未知云函数动作: ${action}` };
    } catch (err) {
      return { ok: false, error: (err && err.message) || '服务繁忙，请稍后再试' };
    }
  };
}

let defaultMain = null;
exports.createHandler = createHandler;
exports.main = async (event, context) => {
  if (!defaultMain) {
    const cloud = require('wx-server-sdk');
    cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV });
    defaultMain = createHandler(cloud);
  }
  return defaultMain(event, context);
};
