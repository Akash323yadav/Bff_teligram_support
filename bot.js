require("dotenv").config();
const { Telegraf, Markup } = require("telegraf");
const axios = require("axios");

const bot = new Telegraf(process.env.BOT_TOKEN);
const API_BASE = "http://localhost:4000/api/parameters";

/* =========================
   USER SESSION (NUMBER SUPPORT)
========================= */
const userSession = new Map();

/* =========================
   SAFE CALLBACK
========================= */
async function safeAnswer(ctx) {
  try {
    await ctx.answerCbQuery();
  } catch {}
}

/* =========================
   SAFE API CALL (ANTI CRASH)
========================= */
async function safeGet(url) {
  try {
    return await axios.get(url);
  } catch (err) {
    return { data: null };
  }
}

/* =========================
   SEND MENU (BUTTON + NUMBER)
========================= */
async function sendMenu(ctx, parentKey = null) {
  const url = parentKey
    ? `${API_BASE}?parentKey=${parentKey}`
    : API_BASE;

  const res = await safeGet(url);
  const data = res.data || [];

  if (!data.length) {
    await ctx.reply(" No options available");
    return;
  }

  // 🔹 Save menu for number input
  userSession.set(ctx.from.id, {
    menu: data
  });

  // 🔹 Numbered text
  let text = "Please choose \n\n";
  data.forEach((n, i) => {
    text += `${i + 1}. ${n.label}\n`;
  });

  // 🔹 Buttons
 const buttons = data.map((n, index) => [
  Markup.button.callback(
    `${index + 1}. ${n.label}`,
    `NODE|${n.key}`
  )
]);


  await ctx.reply(
    "Menu",
    Markup.inlineKeyboard(buttons)
  );
}

/* =========================
   COMMON NODE HANDLER
========================= */
async function handleNode(ctx, key) {
  const nodeRes = await safeGet(`${API_BASE}/${key}`);
  const node = nodeRes.data;

  if (!node) {
    await ctx.reply("⚠️ Data not found");
    return;
  }

  /* -------- CONTENT NODE -------- */
  if (node.type === "CONTENT") {
    let msg = ` ${node.content.title}\n\n${node.content.description}\n\n`;

    (node.content.steps || []).forEach((s, i) => {
      msg += `${i + 1}. ${s}\n`;
    });

    await ctx.reply(msg);

   if (node.content.video) {
  try {
    //  Force Telegram to treat it as STREAMING VIDEO
    await ctx.replyWithVideo(
      node.content.video,
      {
        supports_streaming: true
      }
    );
  } catch (err) {
    try {
      //  Fallback if file_id is actually a document
      await ctx.replyWithDocument(node.content.video);
    } catch {
      await ctx.reply(" Video unavailable");
    }
  }
}
return;
  }

  /* -------- CHILD MENU -------- */
  await sendMenu(ctx, key);
}

/* =========================
   START (ROOT MENU)
========================= */
bot.on("message", async (ctx) => {
  await sendMenu(ctx, null);
});

/* =========================
   BUTTON CLICK HANDLER
========================= */
bot.action(/^NODE\|/, async (ctx) => {
  await safeAnswer(ctx);
  const key = ctx.callbackQuery.data.split("|")[1];
  await handleNode(ctx, key);
});

/* =========================
   NUMBER INPUT HANDLER
========================= */
bot.on("text", async (ctx) => {
  const input = ctx.message.text.trim();

  // only numbers allowed
  if (!/^\d+$/.test(input)) return;

  const session = userSession.get(ctx.from.id);
  if (!session || !session.menu) {
    await ctx.reply(" Please type /start");
    return;
  }

  const index = Number(input) - 1;
  const selected = session.menu[index];

  if (!selected) {
    await ctx.reply(" Invalid number");
    return;
  }

  await handleNode(ctx, selected.key);
});

/* =========================
   BOT START
========================= */
bot.launch();
console.log(" Telegram Bot Running");

/* =========================
   GRACEFUL SHUTDOWN
========================= */
process.once("SIGINT", () => bot.stop("SIGINT"));
process.once("SIGTERM", () => bot.stop("SIGTERM"));
