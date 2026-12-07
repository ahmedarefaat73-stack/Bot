const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const client = new Client({ authStrategy: new LocalAuth(), puppeteer: { args: ['--no-sandbox', '--disable-setuid-sandbox'] } });
let sleepingAll = false;
let sleepingChats = new Set();
let xoGames = {};
function drawBoard(board) {
    let emojis = board.map((c, idx) => c === ' ' ? `${idx+1}️⃣` : (c === 'X' ? '❌' : '⭕'));
    return `${emojis[0]} ${emojis[1]} ${emojis[2]}\n${emojis[3]} ${emojis[4]} ${emojis[5]}\n${emojis[6]} ${emojis[7]} ${emojis[8]}`;
}
function checkWin(b, s) {
    const wins = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
    return wins.some(w => w.every(i => b[i] === s));
}
client.on('qr', qr => { console.log('QRCODE:' + qr); qrcode.generate(qr, {small: true}); });
client.on('ready', () => console.log('البوت اشتغل!'));
client.on('message', async msg => {
    const chat = await msg.getChat();
    if (!chat.isGroup) return;
    const body = msg.body.trim();
    if (sleepingAll && body !== '.اصحي') return;
    if (sleepingChats.has(chat.id._serialized) && body !== '.فرعي اصحي' && body !== '.اصحي') return;
    if (/^[1-9]$/.test(body) && xoGames[chat.id._serialized]) {
        let game = xoGames[chat.id._serialized];
        let pos = parseInt(body) - 1;
        if (msg.author !== game.turn) return;
        if (game.board[pos] !== ' ') return msg.reply('المكان ده متاخد! اختار مكان تاني');
        let mySymbol = game.turn === game.player1 ? 'X' : 'O';
        game.board[pos] = mySymbol;
        if (checkWin(game.board, mySymbol)) {
            let boardTxt = drawBoard(game.board);
            delete xoGames[chat.id._serialized];
            return msg.reply(`🏆 كسبت! ${mySymbol === 'X' ? '❌' : '⭕'}\n\n${boardTxt}`);
        }
        if (!game.board.includes(' ')) { delete xoGames[chat.id._serialized]; return msg.reply(`تعادل! 🤝\n\n${drawBoard(game.board)}`); }
        if (game.vsBot) {
            let empty = game.board.map((v,i) => v === ' ' ? i : -1).filter(i => i !== -1);
            let botMove = empty[Math.floor(Math.random() * empty.length)];
            game.board[botMove] = 'O';
            if (checkWin(game.board, 'O')) { delete xoGames[chat.id._serialized]; return msg.reply(`البوت كسب! 🤖⭕\n\n${drawBoard(game.board)}`); }
            if (!game.board.includes(' ')) { delete xoGames[chat.id._serialized]; return msg.reply(`تعادل! 🤝\n\n${drawBoard(game.board)}`); }
            return msg.reply(`دورك تاني ❌\n\n${drawBoard(game.board)}\nاكتب رقم من 1 لـ 9`);
        } else {
            game.turn = game.turn === game.player1 ? game.player2 : game.player1;
            return msg.reply(`دور ${game.turn === game.player1 ? '❌' : '⭕'}\n\n${drawBoard(game.board)}\nاكتب رقم من 1 لـ 9`);
        }
    }
    if (!body.startsWith('.')) return;
    const args = body.slice(1).split(' ');
    const cmd = args[0];
    if (cmd === 'نام') { sleepingAll = true; return msg.reply('نمت في كل الجروبات 😴'); }
    if (cmd === 'اصحي') { sleepingAll = false; sleepingChats.clear(); return msg.reply('صحيت! انا موجود 👀'); }
    if (body === '.فرعي نام') { sleepingChats.add(chat.id._serialized); return msg.reply('نمت في الجروب ده بس 😴'); }
    if (body === '.فرعي اصحي') { sleepingChats.delete(chat.id._serialized); return msg.reply('صحيت في الجروب ده 👀'); }
    if (cmd === 'منشن') {
        let text = 'تعالوا يا جدعان 📢\n';
        let mentions = [];
        for (let p of chat.participants) { mentions.push(p.id._serialized); text += `@${p.id.user} `; }
        return chat.sendMessage(text, { mentions });
    }
    if (cmd === 'طرد') {
        if (!msg.mentionedIds.length) return msg.reply('منشن حد عشان اطرده');
        for (let id of msg.mentionedIds) { await chat.removeParticipants([id]); }
        return msg.reply('تم الطرد ✅');
    }
    if (cmd === 'اضافه') {
        if (!args[1]) return msg.reply('اكتب الرقم كده: .اضافه 2010xxxxxxx');
        await chat.addParticipants([args[1] + '@c.us']);
        return msg.reply('حاولت اضيفه ✅');
    }
    if (cmd === 'ادمن') {
        if (!msg.mentionedIds.length) return msg.reply('منشن حد عشان اديله ادمن');
        await chat.promoteParticipants(msg.mentionedIds);
        return msg.reply('بقى ادمن 👑');
    }
    if (cmd === 'العاب') { return msg.reply(`🎮 قايمة الالعاب:\n.لعبه حظ\n.لعبه نرد\n.لعبه عمله\n.xo - العب اكس او مع البوت\n.xo @حد - العب اكس او مع حد`); }
    if (body === '.لعبه حظ') { const h = Math.floor(Math.random() * 100); return msg.reply(`حظك النهاردة: ${h}% ${h > 70 ? '🔥' : '😅'}`); }
    if (body === '.لعبه نرد') { return msg.reply(`🎲 طلعلك: ${Math.floor(Math.random()*6)+1}`); }
    if (body === '.لعبه عمله') { return msg.reply(Math.random() > 0.5 ? '👑 ملك' : '📖 كتابه'); }
    if (cmd === 'xo') {
        const chatId = chat.id._serialized;
        if (xoGames[chatId]) return msg.reply('في لعبة شغالة اصلا! خلصها الاول بـ .انهي');
        let vsBot = true; let opponent = null;
        if (msg.mentionedIds.length > 0) { vsBot = false; opponent = msg.mentionedIds[0]; }
        xoGames[chatId] = { board: Array(9).fill(' '), player1: msg.author, player2: vsBot ? 'bot' : opponent, turn: msg.author, vsBot: vsBot };
        return msg.reply(`🎮 لعبة XO بدأت!\n${vsBot ? 'انت ❌ ضد البوت ⭕' : 'انت ❌ ضد ⭕'}\n\n${drawBoard(xoGames[chatId].board)}\n\nاكتب رقم المربع من 1 لـ 9 عشان تلعب\nعشان تنهي: .انهي`);
    }
    if (cmd === 'انهي') { delete xoGames[chat.id._serialized]; return msg.reply('اللعبة اتلغت ❌'); }
    if (cmd === 'اخرج') { await chat.sendMessage('سلام، انا ماشي 👋'); return chat.leave(); }
    if (cmd === 'قفل') { await chat.setMessagesAdminsOnly(true); return msg.reply('الجروب اتقفل 🔒'); }
    if (cmd === 'فتح') { await chat.setMessagesAdminsOnly(false); return msg.reply('الجروب اتفتح 🔓'); }
});
client.initialize();