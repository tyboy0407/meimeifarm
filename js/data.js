/* 綿頭農場 — 遊戲資料：品種、養分、場景、設備 */
'use strict';

const HUM_NAMES = ['乾燥', '普通', '潮濕'];
const LIGHT_NAMES = ['陰暗', '柔光', '強光'];
const TEMP_NAMES = ['寒冷', '舒適', '炎熱'];

/* 各稀有度（★1～★5）收成可得的綿幣 */
const RARITY_COIN = [0, 8, 20, 50, 150, 600];

const FERTS = [
  { id: 'alcohol', name: '酒精', ico: '🧴', price: 30, uses: 10, desc: '涼涼的，很乾淨' },
  { id: 'oil', name: '精油', ico: '🌿', price: 60, uses: 10, desc: '香香的，很放鬆' },
  { id: 'dye', name: '染料', ico: '🎨', price: 60, uses: 10, desc: '會染上顏色' },
  { id: 'tea', name: '奶茶', ico: '🧋', price: 80, uses: 10, desc: '甜甜的茶香' },
  { id: 'glitter', name: '亮粉', ico: '✨', price: 200, uses: 10, desc: '閃到睜不開眼' },
];

const SCENES = [
  { id: 'sill', name: '窗台', ico: '🪟', price: 0, desc: '陽光剛好的老地方' },
  { id: 'bath', name: '浴室', ico: '🛁', price: 350, desc: '霧氣瀰漫、滑溜溜' },
  { id: 'vanity', name: '化妝台', ico: '💄', price: 1000, desc: '燈泡鏡前的華麗舞台' },
  { id: 'lab', name: '實驗室', ico: '🧪', price: 2500, desc: '請勿亂碰任何東西' },
];

const GEAR = {
  humid: { name: '加濕器', price: 80 },
  lamp: { name: '檯燈', price: 200 },
  ac: { name: '冷暖氣', price: 450 },
  feather: { name: '羽毛', price: 120 },
  musicbox: { name: '音樂盒', price: 500 },
};

const MUSIC_NAMES = { lull: '搖籃曲', rock: '搖滾樂' };
const MUSIC_DURATION = 3 * 60 * 1000;

/* 苗床擴充：格數與價格 */
const SLOT_STEPS = [
  { n: 5, price: 0 },
  { n: 7, price: 300 },
  { n: 9, price: 1500 },
];
/* 快長棉土：每級生長時間 ×0.85 */
const SPEED_STEPS = [0, 300, 900, 2500];

/* 放著不管的時間（毫秒） */
const NEGLECT_DUSTY = 8 * 60 * 1000;
const NEGLECT_ANTIQUE = 60 * 60 * 1000;

/*
 * 品種表。cond 欄位：
 *   scene / fert：指定場景、養分
 *   hum / light / temp：0～2
 *   pets / tickles：幼綿時期被摸、被搔癢的最少次數
 *   music：'lull' | 'rock' | 'any'
 *   night：true ＝ 現實時間 21:00～05:00
 * chance：條件符合時定型成該品種的機率
 * special：不走一般定型流程（預設、放置變化、傳說）
 */
const BREEDS = [
  { id: 'white', name: '白白綿頭', r: 1, special: 'base',
    desc: '最普通的綿頭。頭軟軟的，腦袋空空的，每天都過得很開心。',
    hint: '什麼都不做就會長出來。', art: {} },

  { id: 'wet', name: '水水綿頭', r: 1, cond: { hum: 2 }, chance: 0.5,
    desc: '吸飽了水，走路會滴滴答答。本人覺得這樣很水潤。',
    hint: '喜歡濕答答的空氣。', art: { c: '#d6eefb', face: 'happy', acc: ['drip'] } },

  { id: 'dry', name: '乾乾綿頭', r: 1, cond: { hum: 0 }, chance: 0.5,
    desc: '太乾了所以整顆頭都炸開。靜電很強，請勿靠近毛衣。',
    hint: '空氣太乾的時候會炸毛。', art: { shape: 'frizz', c: '#fbf3e0', face: 'blank' } },

  { id: 'sun', name: '曬曬綿頭', r: 2, cond: { light: 2 }, chance: 0.35,
    desc: '曬成了漂亮的小麥色。墨鏡是出生就戴著的。',
    hint: '在很亮很亮的地方做日光浴。', art: { c: '#f5d6a4', pat: [['tip', '#e2ad6e']], face: 'cool' } },

  { id: 'glow', name: '螢光綿頭', r: 2, cond: { light: 0 }, chance: 0.35,
    desc: '在黑暗中會發出淡淡的綠光。半夜上廁所時很實用。',
    hint: '關燈之後才看得見牠。', art: { c: '#d8ffc8', c2: '#9eea8c', face: 'smile', acc: ['glow'] } },

  { id: 'ice', name: '冰冰綿頭', r: 2, cond: { temp: 0 }, chance: 0.35,
    desc: '頭頂結了一層霜，一直在發抖，但堅持說自己不冷。',
    hint: '冷到發抖的溫度。', art: { c: '#d3ecff', pat: ['frost'], face: 'cold', acc: ['snowflake'] } },

  { id: 'hot', name: '燙燙綿頭', r: 2, cond: { temp: 2 }, chance: 0.35,
    desc: '熱到冒煙。摸的時候請小心，建議吹一吹再摸。',
    hint: '熱到快融化的溫度。', art: { c: '#ffc0ae', face: 'hot', acc: ['steam', 'sweat'] } },

  { id: 'mold', name: '黴黴綿頭', r: 3, cond: { hum: 2, light: 0 }, chance: 0.3,
    desc: '長了綠綠的斑點。牠說那是雀斑，請不要戳破牠。',
    hint: '又濕又暗的角落，放久了就……', art: { c: '#eef2de', pat: ['spots'], face: 'blank' } },

  { id: 'popcorn', name: '爆米花綿頭', r: 3, cond: { temp: 2, hum: 0 }, chance: 0.3,
    desc: '又熱又乾，「啵」的一聲就爆開了。聞起來有奶油香。',
    hint: '又熱又乾，會「啵」地爆開。', art: { shape: 'popcorn', c: '#fff8de', c2: '#f3d27c', face: 'happy' } },

  { id: 'snowman', name: '雪人綿頭', r: 3, cond: { temp: 0, hum: 2 }, chance: 0.28,
    desc: '濕氣在低溫裡結成了雪球。紅蘿蔔鼻子是自己長的。',
    hint: '又冷又濕的日子會下雪。', art: { shape: 'snowman', c: '#ffffff', c2: '#d3e6f6', face: 'smile', stick: '#c69a6c', acc: ['scarf', 'carrot'] } },

  { id: 'rainbow', name: '彩虹綿頭', r: 4, cond: { hum: 2, light: 2 }, chance: 0.15,
    desc: '雨後的陽光把牠染成七個顏色。看到的人整天都會有好事。',
    hint: '下過雨又出大太陽的時候……', art: { pat: ['stripes'], face: 'happy', acc: ['sparkles'] } },

  { id: 'clean', name: '消毒綿頭', r: 2, cond: { fert: 'alcohol' }, chance: 0.5,
    desc: '乾淨到發亮。出門一定戴口罩，回家一定洗手。',
    hint: '給牠一點涼涼的、殺菌的東西。', art: { c: '#f1fffa', face: 'mask', acc: ['cross', 'sparkles'] } },

  { id: 'drunk', name: '醉醉綿頭', r: 3, cond: { fert: 'alcohol', temp: 2 }, chance: 0.35,
    desc: '酒精加熱之後就醉了。站不太直，一直說自己沒醉。',
    hint: '酒精遇到高溫會怎麼樣呢？', art: { c: '#ffe1dc', face: 'drunk', tilt: 9 } },

  { id: 'lavender', name: '薰衣草綿頭', r: 2, cond: { fert: 'oil' }, chance: 0.5,
    desc: '全身散發著讓人想睡的香味。待在牠旁邊會不小心打哈欠。',
    hint: '滴幾滴香香的東西。', art: { c: '#dccef6', face: 'smile', acc: ['flower'] } },

  { id: 'mint', name: '薄荷綿頭', r: 3, cond: { fert: 'oil', temp: 0 }, chance: 0.35,
    desc: '涼上加涼。靠近牠的時候鼻子會整個通掉。',
    hint: '香香的東西，配上冷冷的空氣。', art: { c: '#c5f2dd', face: 'happy', acc: ['leaf'] } },

  { id: 'pink', name: '染染綿頭', r: 2, cond: { fert: 'dye' }, chance: 0.5,
    desc: '被染成了粉紅色。本人非常滿意，一直照鏡子。',
    hint: '幫牠上點顏色。', art: { c: '#ffbdd5', face: 'smile', stick: '#ffe3ec' } },

  { id: 'tiedye', name: '暈染綿頭', r: 3, cond: { fert: 'dye', hum: 2 }, chance: 0.35,
    desc: '顏料遇到水就暈開了。每一隻的花紋都不一樣（大概）。',
    hint: '顏料碰到濕氣會暈開。', art: { pat: ['tiedye'], face: 'happy' } },

  { id: 'tea', name: '奶茶綿頭', r: 2, cond: { fert: 'tea' }, chance: 0.5,
    desc: '泡在奶茶裡長大的。半糖少冰，個性溫和。',
    hint: '請牠喝一杯下午茶。', art: { c: '#e7cca7', face: 'smile' } },

  { id: 'boba', name: '珍珠綿頭', r: 3, cond: { fert: 'tea', temp: 0 }, chance: 0.35,
    desc: '冰奶茶裡自然而然就長出了珍珠。QQ的，請勿吸食。',
    hint: '奶茶當然要喝冰的。', art: { c: '#ead2af', pat: ['pearls'], face: 'happy', acc: ['straw'] } },

  { id: 'glitter', name: '亮晶晶綿頭', r: 3, cond: { fert: 'glitter' }, chance: 0.4,
    desc: '全身都是亮粉。牠走過的地方三個月內都掃不乾淨。',
    hint: '撒一點閃閃發亮的粉末。', art: { c: '#fff0fa', pat: ['glitter'], face: 'star', acc: ['sparkles'] } },

  { id: 'bubble', name: '泡泡綿頭', r: 2, cond: { scene: 'bath' }, chance: 0.4,
    desc: '頭上堆滿了泡泡。洗了很久，但其實只是在玩。',
    hint: '在洗澡的地方長大。', art: { shape: 'bubbles', c: '#f2fbff', face: 'happy' } },

  { id: 'onsen', name: '溫泉綿頭', r: 3, cond: { scene: 'bath', temp: 2 }, chance: 0.35,
    desc: '頭上頂著小毛巾，泡到整個軟掉。「啊～活過來了～」',
    hint: '在浴室裡把水溫開到最高。', art: { c: '#ffe0d2', face: 'sleepy', acc: ['towel', 'steam'] } },

  { id: 'used', name: '掏掏綿頭', r: 3, cond: { scene: 'bath', tickles: 3 }, chance: 0.5,
    desc: '完成了身為綿頭的使命。頭頂黃黃的，一臉滿足。',
    hint: '在浴室裡被搔了好幾下癢。', art: { pat: [['tip', '#e9c654']], face: 'shy' } },

  { id: 'blush', name: '腮紅綿頭', r: 2, cond: { scene: 'vanity' }, chance: 0.4,
    desc: '不小心沾到太多腮紅。看起來像是一直在害羞。',
    hint: '在化妝的地方長大。', art: { c: '#fff1f4', pat: [['tip', '#ffb3c7']], face: 'smile' } },

  { id: 'lipstick', name: '口紅綿頭', r: 3, cond: { scene: 'vanity', fert: 'dye' }, chance: 0.35,
    desc: '頭頂是正紅色。走路有風，飛吻很準。',
    hint: '化妝台上的顏料是什麼呢？', art: { c: '#fff1f4', pat: [['tip', '#e0445a']], face: 'kiss' } },

  { id: 'star', name: '明星綿頭', r: 3, cond: { scene: 'vanity', light: 2 }, chance: 0.3,
    desc: '站在聚光燈下的大明星。簽名要排隊，合照要預約。',
    hint: '化妝台的燈全部打開。', art: { face: 'glam', acc: ['bow', 'sparkles'] } },

  { id: 'swab', name: '採檢綿頭', r: 2, cond: { scene: 'lab' }, chance: 0.4,
    desc: '工作認真的綿頭。口頭禪是「會有一點點不舒服喔」。',
    hint: '在做實驗的地方長大。', art: { c: '#e9f5ff', face: 'blank', stick: '#ffffff', acc: ['tubecap'] } },

  { id: 'mutant', name: '雙頭綿頭', r: 4, cond: { scene: 'lab', light: 0, temp: 2 }, chance: 0.2,
    desc: '實驗出了一點小意外。兩顆頭的意見常常不一樣。',
    hint: '實驗室停電又過熱的那一晚……', art: { shape: 'double', c: '#e6f7d8' } },

  { id: 'diamond', name: '鑽石綿頭', r: 5, cond: { scene: 'lab', fert: 'glitter', temp: 2, light: 2 }, chance: 0.12,
    desc: '在高溫強光下結晶而成。硬度十，軟萌度也是十。',
    hint: '實驗室裡，亮粉在高溫強光下結晶。', art: { shape: 'crystal', c: '#dcf7ff', c2: '#8fd2f1', face: 'star', acc: ['sparkles'] } },

  { id: 'shy', name: '害羞綿頭', r: 2, cond: { pets: 3 }, chance: 0.6,
    desc: '被摸了太多下，整顆頭紅通通。其實還想再被摸。',
    hint: '小時候被摸了好幾下。', art: { c: '#fff2ef', face: 'shy', acc: ['sweat'] } },

  { id: 'love', name: '戀愛綿頭', r: 4, cond: { pets: 8, music: 'lull' }, chance: 0.5,
    desc: '被滿滿的愛養大，頭變成了愛心的形狀。看誰都覺得可愛。',
    hint: '聽著溫柔的音樂，被摸了很多很多下。', art: { shape: 'heart', c: '#ffb3c7', c2: '#ff8eae', face: 'hearts', acc: ['heartfloat'] } },

  { id: 'laugh', name: '笑笑綿頭', r: 2, cond: { tickles: 3 }, chance: 0.6,
    desc: '被搔癢搔到停不下來。長大之後看到羽毛就會笑。',
    hint: '小時候被搔了好幾下癢。', art: { face: 'laugh' } },

  { id: 'rock', name: '搖滾綿頭', r: 3, cond: { music: 'rock' }, chance: 0.35,
    desc: '聽搖滾樂長大的叛逆綿頭。龐克頭是用髮膠抓的。',
    hint: '放點吵一點的音樂。', art: { shape: 'spiky', c: '#4d4767', c2: '#332e4a', ink: '#fff7ea', face: 'cool', glass: '#ff6f9c', stick: '#4d4767', acc: ['note'] } },

  { id: 'sleepy', name: '愛睏綿頭', r: 2, cond: { music: 'lull' }, chance: 0.4,
    desc: '聽著搖籃曲長大，從來沒有完全醒過。睡帽是本體。',
    hint: '放點安靜的音樂。', art: { c: '#eef0ff', face: 'sleepy', acc: ['nightcap', 'zzz'] } },

  { id: 'cat', name: '夜貓綿頭', r: 3, cond: { night: true, light: 0 }, chance: 0.35,
    desc: '只在深夜出沒。白天叫不醒，半夜跑酷。',
    hint: '晚上九點以後，把燈關掉。', art: { c: '#5a5273', c2: '#3c3655', ink: '#fff7ea', face: 'cat', stick: '#5a5273', acc: ['catears'] } },

  { id: 'dusty', name: '灰灰綿頭', r: 2, special: 'neglect',
    desc: '長大之後一直沒人來收，積了一層灰。牠其實有點寂寞。',
    hint: '白白綿頭長大後，放著不管一陣子。', art: { c: '#d9d5cd', c2: '#b8b2a7', pat: ['dust'], face: 'blank' } },

  { id: 'antique', name: '古董綿頭', r: 4, special: 'neglect',
    desc: '放了很久很久，久到變成了古董。據說很有收藏價值。',
    hint: '灰灰綿頭再放更久更久……', art: { c: '#e9daa9', c2: '#c8b472', face: 'old', stick: '#c9a878', acc: ['cobweb'] } },

  { id: 'king', name: '綿頭王', r: 5, cond: { pets: 5, tickles: 5, music: 'any' }, chance: 0.3,
    desc: '被摸過、被逗笑過、聽過音樂，集萬千寵愛於一身的王者。',
    hint: '摸摸、搔癢、音樂，一樣都不能少。', art: { face: 'happy', acc: ['cape', 'crown'] } },

  { id: 'gold', name: '黃金綿頭', r: 5, special: 'gold',
    desc: '傳說中的綿頭。沒有人知道牠為什麼出現，只知道牠很值錢。',
    hint: '可遇不可求。圖鑑越完整，越容易遇見牠。', art: { c: '#ffe682', c2: '#f0b32a', pat: ['shineband'], face: 'star', stick: '#ffd95e', acc: ['sparkles'] } },
];

const BREED_MAP = {};
BREEDS.forEach((b, i) => { b.no = i + 1; BREED_MAP[b.id] = b; });

/* 定型時的檢查順序：越稀有、條件越多的越先擲骰 */
const BREED_ROLL_ORDER = BREEDS
  .filter(b => !b.special)
  .sort((a, b) => (b.r - a.r) || (Object.keys(b.cond).length - Object.keys(a.cond).length));

/* 把培育條件寫成玩家看得懂的筆記 */
function condNote(b) {
  if (b.id === 'white') return '預設品種，任何條件都會出現';
  if (b.id === 'dusty') return '白白綿頭成熟後放置 8 分鐘';
  if (b.id === 'antique') return '灰灰綿頭繼續放置滿 60 分鐘';
  if (b.id === 'gold') return '任何條件皆有極低機率';
  const c = b.cond, out = [];
  if (c.scene) out.push('場景：' + SCENES.find(s => s.id === c.scene).name);
  if (c.hum != null) out.push('濕度：' + HUM_NAMES[c.hum]);
  if (c.light != null) out.push('光照：' + LIGHT_NAMES[c.light]);
  if (c.temp != null) out.push('溫度：' + TEMP_NAMES[c.temp]);
  if (c.fert) out.push('養分：' + FERTS.find(f => f.id === c.fert).name);
  if (c.pets) out.push('摸摸 ' + c.pets + ' 次以上');
  if (c.tickles) out.push('搔癢 ' + c.tickles + ' 次以上');
  if (c.music) out.push('音樂：' + (c.music === 'any' ? '任一種' : MUSIC_NAMES[c.music]));
  if (c.night) out.push('現實時間 21:00～05:00');
  return out.join('／');
}
