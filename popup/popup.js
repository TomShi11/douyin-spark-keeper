import { MSG, ABORT_REASON_TEXT } from '../shared/messages.js';

// 日志事件 -> 人话说明
const EVENT_TEXT = {
  scheduled: '已安排本次执行',
  skipped_today: '今天已经跑过了',
  auto_disabled: '自动执行是关闭的',
  run_start: '开始执行',
  run_done: '执行完成',
  run_abort: '中途停下了',
  run_failed: '执行失败',
  run_error: '执行出错',
  retry_scheduled: '稍后自动重试',
  retry_exhausted: '重试次数用完了',
  handshake_timeout: '页面加载太慢',
  chat_url_try: '正在打开聊天页',
  chat_url_no_list: '这个地址上没有会话列表',
  chat_frame_ready: '已找到会话列表',
  chat_page_unavailable: '打不开聊天页',
  ledger_cleared: '已清空今天的发送记录',
  session_start: '页面上开工了',
  payload_info: '发送内容',
  session_done: '页面上收工了',
  chat_unreadable: '聊天记录没加载出来，跳过',
  partial_progress: '中断前已发出部分',
  scan_done: '会话扫描完成',
  scroll_stuck: '列表滚不动了',
  dom_debug_input: '[排查] 输入框结构',
  dom_debug_chat: '[排查] 消息区',
  dom_debug_scan: '[排查] 扫描结果',
  targets_ready: '本次要续的人',
  truncated: '超出上限，剩下的下次再说',
  no_identity: '认不出是谁，已跳过',
  nothing_to_do: '没有需要续的人',
  sweep_again: '再找一遍漏掉的人',
  sent: '已发送',
  skipped_already_sent: '页面显示今天已聊过，跳过',
  send_failed: '发送失败',
  send_unverified: '已发送（页面上没确认到）',
  unreached: '这些人没轮到',
  wrong_conversation: '点开的不是这个人，已跳过',
  input_failed: '内容没写进输入框',
  blocked_login: '抖音没登录',
  blocked_captcha: '抖音要求安全验证',
  dom_list_missing: '找不到会话列表',
  consecutive_failures: '连续失败，已停下',
  logs_cleared: '日志已清空',
  run_skipped_busy: '上一次还在跑，跳过',
  config_updated: '设置已更新'
};

// 实心高对比状态图标 (遵循 Liquid Glass 悬浮/透光层使用实心图标原则)
const STATUS_SVG = {
  busy: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M13.6 2.2a.75.75 0 0 0-1.32-.48L4.4 12.2a.75.75 0 0 0 .6 1.2h5.25l-.85 8.4a.75.75 0 0 0 1.34.53l8.86-10.5a.75.75 0 0 0-.57-1.23h-5.43V2.2Z"/></svg>',
  ok: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm4.3 7.7-5.1 5.2a1 1 0 0 1-1.42 0l-2.1-2.1a1 1 0 1 1 1.42-1.42l1.39 1.4 4.39-4.5a1 1 0 1 1 1.42 1.42Z"/></svg>',
  warn: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0ZM12 9a1 1 0 0 1 1 1v3.5a1 1 0 1 1-2 0V10a1 1 0 0 1 1-1Zm0 8.2a1.15 1.15 0 1 1 0-2.3 1.15 1.15 0 0 1 0 2.3Z"/></svg>',
  err: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Zm3.7 12.3a1 1 0 1 1-1.4 1.4L12 13.4l-2.3 2.3a1 1 0 0 1-1.4-1.4l2.3-2.3-2.3-2.3a1 1 0 0 1 1.4-1.4l2.3 2.3 2.3-2.3a1 1 0 1 1 1.4 1.4L13.4 12l2.3 2.3Z"/></svg>',
  paused: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M8 5a2 2 0 0 0-2 2v10a2 2 0 0 0 4 0V7a2 2 0 0 0-2-2Zm8 0a2 2 0 0 0-2 2v10a2 2 0 0 0 4 0V7a2 2 0 0 0-2-2Z"/></svg>',
  idle: '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M12.7 2.4c-.3-.5-1-.4-1.2.1C9.5 7.4 5.5 9.8 5.5 14.7A6.5 6.5 0 0 0 12 21.2a6.5 6.5 0 0 0 6.5-6.5c0-3.4-2.1-6.2-4.6-7.8-.5-.3-1.1.1-1 .7.1 1 .1 2.2-.6 3-.6.6-1.6.4-1.8-.4-.4-1.9.7-4.5 2.2-7.8Z"/></svg>'
};

const $ = (id) => document.getElementById(id);
let runRequestPending = false;

// 指针跟随液态镜面高光 (Specular Rim Highlight)
document.querySelectorAll('[data-lg-specular]').forEach((el) => {
  el.addEventListener('pointermove', (event) => {
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--lg-mx', `${event.clientX - rect.left}px`);
    el.style.setProperty('--lg-my', `${event.clientY - rect.top}px`);
  });
});

function fmtTime(ts) {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function fmtDateTime(ts) {
  if (!ts) return '暂无';
  const d = new Date(ts);
  return `${d.getMonth() + 1}月${d.getDate()}日 ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function send(type, payload = {}) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      resolve({ ok: false, error: '后台响应超时，请重新加载扩展后重试。' });
    }, 10000);
    const finish = (response) => {
      clearTimeout(timer);
      resolve(response);
    };
    try {
      chrome.runtime.sendMessage({ type, ...payload }, (response) => {
        const error = chrome.runtime.lastError;
        if (error) {
          finish({ ok: false, error: error.message || '无法连接扩展后台' });
          return;
        }
        finish(response || { ok: false, error: '后台没有返回响应' });
      });
    } catch (error) {
      finish({ ok: false, error: error && error.message ? error.message : '无法连接扩展后台' });
    }
  });
}

function getLogLevelClass(event, level) {
  if (level === 'error') return 'error';
  if (level === 'warn') return 'warn';
  if (event === 'blocked_login' || event === 'blocked_captcha' || event === 'send_failed' || event === 'run_failed' || event === 'run_error') {
    return 'error';
  }
  if (event === 'wrong_conversation' || event === 'no_identity' || event === 'chat_unreadable') {
    return 'warn';
  }
  if (event === 'sent' || event === 'session_done' || event === 'run_done') {
    return 'ok';
  }
  return 'info';
}

function renderLogs(logs) {
  const ul = $('logs');
  if (!ul) return;
  ul.textContent = '';

  const countBadge = $('logCountBadge');
  if (countBadge) {
    countBadge.textContent = String((logs && logs.length) || 0);
  }

  if (!logs || logs.length === 0) {
    const li = document.createElement('li');
    li.className = 'empty';
    const txt = document.createElement('span');
    txt.textContent = '暂无执行日志';
    li.append(txt);
    ul.appendChild(li);
    return;
  }

  for (const entry of logs.slice(0, 25)) {
    const li = document.createElement('li');
    li.className = getLogLevelClass(entry.event, entry.level);

    const dot = document.createElement('span');
    dot.className = 'log-dot';
    dot.setAttribute('aria-hidden', 'true');

    const t = document.createElement('span');
    t.className = 't';
    t.textContent = fmtTime(entry.ts);

    const m = document.createElement('span');
    m.className = 'm';
    const label = EVENT_TEXT[entry.event] || entry.event;

    if (entry.nickname) {
      const who = document.createElement('span');
      who.className = 'who';
      who.textContent = entry.nickname;
      m.appendChild(who);
    }
    m.appendChild(document.createTextNode((entry.nickname ? ' ' : '') + label + (entry.detail ? ' — ' + entry.detail : '')));
    li.append(dot, t, m);
    ul.appendChild(li);
  }
}

function describeDashboard(state, today, busy, config) {
  if (busy) {
    return {
      iconKey: 'busy',
      tone: 'busy',
      headline: '正在检查火花会话…',
      subline: '正在读取聊天记录并确认今日发送状态',
      statusText: '正在执行…',
      statusCls: 'ok'
    };
  }
  if (state.lastSuccessDate === today) {
    const count = state.todaySentCount || 0;
    return {
      iconKey: 'ok',
      tone: 'ok',
      headline: '今日检查已完成',
      subline: count > 0 ? `已成功向 ${count} 位好友发送火花` : '今天没有需要续火花的好友',
      statusText: `已完成，发送 ${count} 人`,
      statusCls: 'ok'
    };
  }
  const r = state.lastResult;
  if (r && r.ok === false) {
    if (r.kind === 'abort') {
      const reasonText = ABORT_REASON_TEXT[r.reason] || r.detail || '需要人工处理';
      return {
        iconKey: 'warn',
        tone: 'warn',
        headline: '上次执行已中断',
        subline: reasonText,
        statusText: reasonText,
        statusCls: 'err'
      };
    }
    return {
      iconKey: 'err',
      tone: 'err',
      headline: '上次执行未完成',
      subline: r.detail || '等待下一次自动重试',
      statusText: '上次未完成，等待重试',
      statusCls: 'err'
    };
  }
  if (!config.autoRunEnabled) {
    return {
      iconKey: 'paused',
      tone: 'neutral',
      headline: '自动续火已暂停',
      subline: '可点击下方按钮手动执行一次',
      statusText: '自动执行已关闭',
      statusCls: ''
    };
  }
  const isDailyTime = config.scheduleMode === 'daily_time';
  return {
    iconKey: 'idle',
    tone: 'idle',
    headline: '今天尚未执行',
    subline: isDailyTime
      ? `已定时每日 ${config.scheduledTime || '09:00'} 自动执行，或点击下方立即运行`
      : '启动浏览器时立即自动执行，或点击下方手动运行',
    statusText: '今天尚未执行',
    statusCls: ''
  };
}

function describeResult(result) {
  if (!result) return { text: '暂无', cls: '' };
  if (result.ok) {
    return { text: `成功 ${result.sent} / 跳过 ${result.skipped}`, cls: 'ok' };
  }
  if (result.kind === 'abort') {
    return { text: ABORT_REASON_TEXT[result.reason] || result.detail || '已中止', cls: 'err' };
  }
  return { text: result.detail || '失败', cls: 'err' };
}

async function refresh() {
  const data = await send(MSG.GET_STATE);
  if (!data || !data.state) {
    if ($('todayHeadline')) $('todayHeadline').textContent = '无法读取后台状态';
    if ($('todayStatus')) $('todayStatus').textContent = '无法读取后台状态';
    const runBtn = $('runNow');
    if (runBtn && !runRequestPending) {
      runBtn.disabled = false;
      runBtn.classList.remove('loading');
      const textEl = runBtn.querySelector('.btn-text');
      if (textEl) textEl.textContent = '立即执行一次';
    }
    return;
  }
  const { config, state, logs, busy, today } = data;

  const autoEl = $('autoState');
  if (autoEl) {
    const isAuto = Boolean(config.autoRunEnabled);
    autoEl.className = 'lg-surface status-indicator pill ' + (isAuto ? 'on' : 'off');
    const textEl = autoEl.querySelector('.status-text');
    if (textEl) {
      textEl.textContent = isAuto ? '自动运行中' : '已暂停';
    } else {
      autoEl.textContent = isAuto ? '自动运行中' : '已暂停';
    }
  }

  const info = describeDashboard(state, today, busy, config);
  if (document.body) document.body.dataset.tone = info.tone;
  const banner = $('statusBanner');
  if (banner) banner.dataset.tone = info.tone;
  const iconEl = $('statusIcon');
  if (iconEl) iconEl.innerHTML = STATUS_SVG[info.iconKey] || STATUS_SVG.idle;
  if ($('todayHeadline')) $('todayHeadline').textContent = info.headline;
  if ($('todaySubline')) $('todaySubline').textContent = info.subline;
  if ($('todayStatus')) {
    $('todayStatus').textContent = info.statusText;
    $('todayStatus').className = 'sr-only value ' + info.statusCls;
  }

  if ($('statTodayCount')) $('statTodayCount').textContent = String(state.todaySentCount || 0);
  if ($('lastRun')) $('lastRun').textContent = fmtDateTime(state.lastRunAt);

  const resInfo = describeResult(state.lastResult);
  if ($('lastResult')) {
    $('lastResult').textContent = resInfo.text;
    $('lastResult').className = 'stat-val value ' + resInfo.cls;
  }

  const runBtn = $('runNow');
  if (runBtn) {
    runBtn.disabled = Boolean(busy) || runRequestPending;
    const textEl = runBtn.querySelector('.btn-text');
    if (busy || runRequestPending) {
      runBtn.classList.add('loading');
      if (textEl) textEl.textContent = busy ? '执行中…' : '正在启动…';
      else runBtn.textContent = busy ? '执行中…' : '正在启动…';
    } else {
      runBtn.classList.remove('loading');
      if (textEl) textEl.textContent = '立即执行一次';
      else runBtn.textContent = '立即执行一次';
    }
  }

  renderLogs(logs);
}

const runNowBtn = $('runNow');
function setRunFeedback(message, kind = '') {
  const feedback = $('runFeedback');
  if (!feedback) return;
  feedback.textContent = message;
  feedback.className = 'lg-notice run-feedback' + (kind ? ' ' + kind : '');
  feedback.hidden = !message;
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

if (runNowBtn) {
  runNowBtn.addEventListener('click', async () => {
    if (runRequestPending || runNowBtn.disabled) return;
    runRequestPending = true;
    runNowBtn.disabled = true;
    runNowBtn.classList.add('loading');
    const textEl = runNowBtn.querySelector('.btn-text');
    if (textEl) textEl.textContent = '正在启动…';
    setRunFeedback('正在连接后台并启动抖音私信…');

    const requestedAt = Date.now();
    const response = await send(MSG.MANUAL_RUN);
    if (!response.ok) {
      runRequestPending = false;
      setRunFeedback(response.error || '启动失败，请稍后重试。', 'error');
      await refresh();
      return;
    }

    setRunFeedback('后台已接收，正在准备执行…', 'success');
    for (let attempt = 0; attempt < 24; attempt += 1) {
      await wait(250);
      const status = await send(MSG.GET_STATE);
      if (status.busy || Number(status.state && status.state.lastRunAt) >= requestedAt) {
        runRequestPending = false;
        await refresh();
        setRunFeedback(status.busy ? '已启动，正在打开抖音私信…' : '本次执行已结束，请查看下方日志。', status.busy ? 'success' : '');
        return;
      }
      if (status.error) break;
    }

    runRequestPending = false;
    setRunFeedback('未能确认后台已启动，请检查扩展状态后重试。', 'error');
    await refresh();
  });
}

const openOptionsBtn = $('openOptions');
if (openOptionsBtn) {
  openOptionsBtn.addEventListener('click', () => {
    if (chrome.runtime && chrome.runtime.openOptionsPage) {
      chrome.runtime.openOptionsPage();
    } else {
      window.open(chrome.runtime.getURL('options/options.html'));
    }
  });
}

const openChatBtn = $('openChat');
if (openChatBtn) {
  openChatBtn.addEventListener('click', async () => {
    let targetUrl = 'https://www.douyin.com/chat?isPopup=1';
    try {
      const resp = await send(MSG.GET_STATE);
      if (resp && resp.state && resp.state.lastGoodUrl) {
        targetUrl = resp.state.lastGoodUrl;
      } else if (resp && resp.config && resp.config.chatUrl) {
        targetUrl = resp.config.chatUrl;
      }
    } catch (err) {}
    chrome.tabs.create({ url: targetUrl });
  });
}

const clearLogsBtn = $('clearLogs');
if (clearLogsBtn) {
  clearLogsBtn.addEventListener('click', async () => {
    await send(MSG.CLEAR_LOGS);
    refresh();
  });
}

refresh();
setInterval(refresh, 3000);
