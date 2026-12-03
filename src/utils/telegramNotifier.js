/**
 * Send a formatted Khmer announcement message to a Telegram Group via Telegram Bot API.
 */
export const sendTelegramMessage = async ({ botToken, chatId, text }) => {
  const token = String(botToken || '').trim();
  const chat = String(chatId || '').trim();
  if (!token || !chat) {
    return { ok: false, error: 'សូមបញ្ចូល Bot Token និង Group Chat ID ជាមុនសិន!' };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chat,
        text,
        parse_mode: 'HTML',
        disable_web_page_preview: true
      })
    });

    const data = await res.json();
    if (!res.ok || !data?.ok) {
      return {
        ok: false,
        error: data?.description || `HTTP ${res.status}`
      };
    }
    return { ok: true, result: data.result };
  } catch (err) {
    return {
      ok: false,
      error: err?.message || 'មិនអាចតភ្ជាប់ទៅ Telegram API បានទេ'
    };
  }
};

const escapeHtml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

export const sendTelegramAnnouncement = async ({
  botToken,
  chatId,
  title,
  content,
  author,
  date
}) => {
  const bodyText = escapeHtml(content || title);

  const lines = [
    `                      📢សារជូនដំណឹង!`,
    `______________________________`,
    '',
    bodyText,
    `______________________________`,
    `📅 កាលបរិច្ឆេទ៖ ${escapeHtml(date || new Date().toISOString().split('T')[0])}`
  ];

  return sendTelegramMessage({
    botToken,
    chatId,
    text: lines.join('\n')
  });
};

export const sendTelegramTestMessage = async ({ botToken, chatId, schoolName }) => {
  const text = [
    `✅ <b>តេស្តការភ្ជាប់ Telegram Bot ជោគជ័យ!</b>`,
    `🏫 <b>${escapeHtml(schoolName || 'សាលាបឋមសិក្សាបុស្សធំ')}</b>`,
    `ប្រព័ន្ធគ្រប់គ្រងសាលារៀនអាចផ្ញើសេចក្តីជូនដំណឹងចូល Group នេះបានដោយស្វ័យប្រវត្តិហើយ។`
  ].join('\n');

  return sendTelegramMessage({ botToken, chatId, text });
};

/**
 * Send announcement directly (1-to-1) to individual staff members who have telegramChatId set.
 */
export const sendTelegramToStaffList = async ({
  botToken,
  staffList = [],
  title,
  category,
  content,
  author,
  schoolName,
  date
}) => {
  const targets = (staffList || []).filter(
    (st) => st && st.status !== 'inactive' && String(st.telegramChatId || '').trim() !== ''
  );

  if (targets.length === 0) {
    return { sentCount: 0, failedCount: 0, totalTargets: 0 };
  }

  const results = await Promise.allSettled(
    targets.map((st) =>
      sendTelegramAnnouncement({
        botToken,
        chatId: st.telegramChatId,
        title,
        category,
        content,
        author,
        schoolName,
        date
      })
    )
  );

  let sentCount = 0;
  let failedCount = 0;
  results.forEach((r) => {
    if (r.status === 'fulfilled' && r.value?.ok) sentCount += 1;
    else failedCount += 1;
  });

  return { sentCount, failedCount, totalTargets: targets.length };
};

/**
 * Fetch recent private users & groups who interacted with the Telegram Bot (/getUpdates).
 */
export const fetchTelegramRecentChats = async (botToken) => {
  const token = String(botToken || '').trim();
  if (!token) {
    return { ok: false, error: 'សូមបញ្ចូល Telegram Bot Token ក្នុង «ការកំណត់» ជាមុនសិន!' };
  }

  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/getUpdates?limit=100`);
    const data = await res.json();
    if (!res.ok || !data?.ok) {
      return { ok: false, error: data?.description || `HTTP ${res.status}` };
    }

    const privateMap = new Map();
    const groupMap = new Map();

    (data.result || []).forEach((upd) => {
      const msg = upd.message || upd.edited_message || upd.my_chat_member?.chat ? upd.message || upd.edited_message : null;
      const chat = msg?.chat || upd.my_chat_member?.chat || upd.channel_post?.chat;
      if (!chat || chat.id === undefined) return;

      const chatIdStr = String(chat.id);
      if (chat.type === 'private') {
        const fullName = [chat.first_name, chat.last_name].filter(Boolean).join(' ').trim() || chat.username || chatIdStr;
        privateMap.set(chatIdStr, {
          chatId: chatIdStr,
          fullName,
          username: chat.username ? `@${chat.username}` : '',
          lastText: msg?.text || ''
        });
      } else if (chat.type === 'group' || chat.type === 'supergroup') {
        groupMap.set(chatIdStr, {
          chatId: chatIdStr,
          title: chat.title || chatIdStr,
          type: chat.type
        });
      }
    });

    return {
      ok: true,
      privateUsers: Array.from(privateMap.values()),
      groups: Array.from(groupMap.values())
    };
  } catch (err) {
    return { ok: false, error: err?.message || 'មិនអាចទាញទិន្នន័យពី Telegram API បានទេ' };
  }
};
