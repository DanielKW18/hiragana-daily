// Static learning content: kana, chapters, lookalikes and practice words.
// Mnemonics here are the app's own defaults. Tofugu's mnemonics and pictures are
// only ever loaded on-device from the learner's own saved copy (see importer.js).

export const TOFUGU_URL = 'https://www.tofugu.com/japanese/learn-hiragana/';
export const KANA_QUIZ_URL = 'https://kana-quiz.tofugu.com/';

// kana -> { k, r (display romaji), alts (accepted romaji), set, row }
export const KANA = {};
const ORDER = [];

function add(set, row, list) {
  for (const [k, r, ...alts] of list) {
    KANA[k] = { k, r, alts: [r, ...alts], set, row };
    ORDER.push(k);
  }
}

add('basic', 'a', [['あ', 'a'], ['い', 'i'], ['う', 'u'], ['え', 'e'], ['お', 'o']]);
add('basic', 'k', [['か', 'ka'], ['き', 'ki'], ['く', 'ku'], ['け', 'ke'], ['こ', 'ko']]);
add('basic', 's', [['さ', 'sa'], ['し', 'shi', 'si'], ['す', 'su'], ['せ', 'se'], ['そ', 'so']]);
add('basic', 't', [['た', 'ta'], ['ち', 'chi', 'ti'], ['つ', 'tsu', 'tu'], ['て', 'te'], ['と', 'to']]);
add('basic', 'n', [['な', 'na'], ['に', 'ni'], ['ぬ', 'nu'], ['ね', 'ne'], ['の', 'no']]);
add('basic', 'h', [['は', 'ha'], ['ひ', 'hi'], ['ふ', 'fu', 'hu'], ['へ', 'he'], ['ほ', 'ho']]);
add('basic', 'm', [['ま', 'ma'], ['み', 'mi'], ['む', 'mu'], ['め', 'me'], ['も', 'mo']]);
add('basic', 'y', [['や', 'ya'], ['ゆ', 'yu'], ['よ', 'yo']]);
add('basic', 'r', [['ら', 'ra'], ['り', 'ri'], ['る', 'ru'], ['れ', 're'], ['ろ', 'ro']]);
add('basic', 'w', [['わ', 'wa'], ['を', 'wo', 'o'], ['ん', 'n', 'nn']]);

add('dakuten', 'g', [['が', 'ga'], ['ぎ', 'gi'], ['ぐ', 'gu'], ['げ', 'ge'], ['ご', 'go']]);
add('dakuten', 'z', [['ざ', 'za'], ['じ', 'ji', 'zi'], ['ず', 'zu'], ['ぜ', 'ze'], ['ぞ', 'zo']]);
add('dakuten', 'd', [['だ', 'da'], ['ぢ', 'ji', 'di'], ['づ', 'zu', 'du'], ['で', 'de'], ['ど', 'do']]);
add('dakuten', 'b', [['ば', 'ba'], ['び', 'bi'], ['ぶ', 'bu'], ['べ', 'be'], ['ぼ', 'bo']]);
add('dakuten', 'p', [['ぱ', 'pa'], ['ぴ', 'pi'], ['ぷ', 'pu'], ['ぺ', 'pe'], ['ぽ', 'po']]);

add('combo', 'ky', [['きゃ', 'kya'], ['きゅ', 'kyu'], ['きょ', 'kyo']]);
add('combo', 'sh', [['しゃ', 'sha', 'sya'], ['しゅ', 'shu', 'syu'], ['しょ', 'sho', 'syo']]);
add('combo', 'ch', [['ちゃ', 'cha', 'tya', 'cya'], ['ちゅ', 'chu', 'tyu', 'cyu'], ['ちょ', 'cho', 'tyo', 'cyo']]);
add('combo', 'ny', [['にゃ', 'nya'], ['にゅ', 'nyu'], ['にょ', 'nyo']]);
add('combo', 'hy', [['ひゃ', 'hya'], ['ひゅ', 'hyu'], ['ひょ', 'hyo']]);
add('combo', 'my', [['みゃ', 'mya'], ['みゅ', 'myu'], ['みょ', 'myo']]);
add('combo', 'ry', [['りゃ', 'rya'], ['りゅ', 'ryu'], ['りょ', 'ryo']]);
add('combo', 'gy', [['ぎゃ', 'gya'], ['ぎゅ', 'gyu'], ['ぎょ', 'gyo']]);
add('combo', 'j', [['じゃ', 'ja', 'jya', 'zya'], ['じゅ', 'ju', 'jyu', 'zyu'], ['じょ', 'jo', 'jyo', 'zyo']]);
add('combo', 'dy', [['ぢゃ', 'ja', 'dya'], ['ぢゅ', 'ju', 'dyu'], ['ぢょ', 'jo', 'dyo']]);
add('combo', 'by', [['びゃ', 'bya'], ['びゅ', 'byu'], ['びょ', 'byo']]);
add('combo', 'py', [['ぴゃ', 'pya'], ['ぴゅ', 'pyu'], ['ぴょ', 'pyo']]);

export const KANA_ORDER = ORDER;
export const kanaOfRow = (row) => ORDER.filter((k) => KANA[k].row === row);

export const ROW_LABELS = {
  a: 'あ vowels', k: 'か K', s: 'さ S', t: 'た T', n: 'な N', h: 'は H', m: 'ま M', y: 'や Y', r: 'ら R', w: 'わ W・ん',
  g: 'が G', z: 'ざ Z', d: 'だ D', b: 'ば B', p: 'ぱ P',
  ky: 'きゃ KY', sh: 'しゃ SH', ch: 'ちゃ CH', ny: 'にゃ NY', hy: 'ひゃ HY', my: 'みゃ MY', ry: 'りゃ RY',
  gy: 'ぎゃ GY', j: 'じゃ J', dy: 'ぢゃ J (ぢ)', by: 'びゃ BY', py: 'ぴゃ PY',
};
export const ROW_GROUPS = [
  { title: 'Basic', rows: ['a', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w'] },
  { title: 'Dakuten ゛ / Han-dakuten ゜', rows: ['g', 'z', 'd', 'b', 'p'] },
  { title: 'Combination', rows: ['ky', 'sh', 'ch', 'ny', 'hy', 'my', 'ry', 'gy', 'j', 'dy', 'by', 'py'] },
];

// Characters that are easy to mix up. Used to pick tricky multiple-choice options.
export const LOOKALIKES = [
  ['あ', 'お', 'め', 'ぬ', 'む'], ['い', 'り', 'こ', 'に', 'け'], ['う', 'ら', 'つ', 'ち', 'そ', 'ろ', 'る'],
  ['さ', 'き', 'ち', 'ら'], ['ぬ', 'め', 'ね', 'れ', 'わ'], ['ね', 'れ', 'わ'], ['る', 'ろ', 'そ'],
  ['は', 'ほ', 'け', 'ま', 'よ'], ['し', 'つ', 'く', 'へ', 'て', 'と', 'ん', 'も'], ['す', 'む', 'お', 'み', 'あ'],
  ['な', 'た', 'に', 'は', 'け'], ['こ', 'て', 'そ'], ['ゆ', 'よ', 'や', 'わ'], ['ひ', 'ふ', 'う'], ['を', 'ち', 'と'],
  ['じ', 'ぢ', 'し'], ['ず', 'づ', 'す', 'つ'], ['ば', 'ぱ', 'は', 'ほ', 'ぼ', 'ぽ'], ['び', 'ぴ', 'ひ'],
  ['ぶ', 'ぷ', 'ふ'], ['べ', 'ぺ', 'へ'],
];

const T = (id) => `${TOFUGU_URL}#${id}`;
const rowAnchor = (s) => 'ii-' + s.map((x) => `rubyrprprt${x}rtrprpruby`).join('ii-');

// Chapters follow the order of Tofugu's guide. Each ends in a quiz you must pass to unlock the next.
export const CHAPTERS = [
  {
    id: 'vowels', title: 'The vowels', jp: 'あいうえお', rows: ['a'], tofugu: T(rowAnchor(['a', 'i', 'u', 'e', 'o'])),
    intro: 'Every other hiragana is built on these five sounds, so learn them well. Japanese vowels are short and clean: <b>a</b> as in "f<b>a</b>ther", <b>i</b> as in "mach<b>i</b>ne", <b>u</b> like "f<b>oo</b>d" with relaxed lips, <b>e</b> as in "b<b>e</b>d", <b>o</b> as in "g<b>o</b>" (no "w" glide at the end).',
  },
  {
    id: 'k', title: 'The K row', jp: 'かきくけこ', rows: ['k'], tofugu: T(rowAnchor(['ka', 'ki', 'ku', 'ke', 'ko'])),
    intro: 'Add a K sound to each vowel: <b>ka ki ku ke ko</b>. From here on, every row follows the same a-i-u-e-o order, which makes the whole chart easy to navigate.',
  },
  {
    id: 's', title: 'The S row', jp: 'さしすせそ', rows: ['s'], tofugu: T(rowAnchor(['sa', 'shi', 'su', 'se', 'so'])),
    intro: 'S + vowel, with one exception: し is pronounced <b>shi</b>, not "si". Note: in some fonts さ (like き) has its bottom stroke split into two pieces. It is the same character.',
  },
  {
    id: 't', title: 'The T row', jp: 'たちつてと', rows: ['t'], tofugu: T(rowAnchor(['ta', 'chi', 'tsu', 'te', 'to'])),
    intro: 'T + vowel, with two exceptions: ち is <b>chi</b> and つ is <b>tsu</b> (say "cats" without the "ca").',
  },
  {
    id: 'n', title: 'The N row', jp: 'なにぬねの', rows: ['n'], tofugu: T(rowAnchor(['na', 'ni', 'nu', 'ne', 'no'])),
    intro: 'All regular: <b>na ni nu ne no</b>. Watch out for ぬ vs め (ぬ has the little loop at the end) and ね vs れ vs わ.',
  },
  {
    id: 'h', title: 'The H row', jp: 'はひふへほ', rows: ['h'], tofugu: T(rowAnchor(['ha', 'hi', 'hufu', 'he', 'ho'])),
    intro: 'H + vowel, except ふ, which sits between "hu" and "fu": blow softly through rounded lips. Typing either <b>fu</b> or <b>hu</b> is accepted.',
  },
  {
    id: 'm', title: 'The M row', jp: 'まみむめも', rows: ['m'], tofugu: T(rowAnchor(['ma', 'mi', 'mu', 'me', 'mo'])),
    intro: 'All regular: <b>ma mi mu me mo</b>. You are now past the halfway point of the basic hiragana.',
  },
  {
    id: 'y', title: 'The Y row', jp: 'やゆよ', rows: ['y'], tofugu: T(rowAnchor(['ya', 'yu', 'yo'])),
    intro: 'Only three this time: <b>ya yu yo</b>. These come back later as the small ゃゅょ in combination kana.',
  },
  {
    id: 'r', title: 'The R row', jp: 'らりるれろ', rows: ['r'], tofugu: T(rowAnchor(['ra', 'ri', 'ru', 're', 'ro'])),
    intro: 'The Japanese R is a quick tap of the tongue behind your teeth, somewhere between R, L and D. Think of the "tt" in an American "butter".',
  },
  {
    id: 'w', title: 'わ, を and ん', jp: 'わをん', rows: ['w'], tofugu: T(rowAnchor(['wa', 'wo', 'n'])),
    intro: 'The last of the basic kana. を is pronounced just like お (<b>o</b>) and is almost only used as a grammar particle. ん is the only consonant that stands alone: <b>n</b>.',
  },
  {
    id: 'basic-test', title: 'Checkpoint: all 46', jp: 'あ〜ん', test: true, rows: ['a', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w'],
    tofugu: T('hiragana-pronunciation'),
    intro: 'Time to prove you know every basic hiragana. You will type the romaji for all 46 characters in random order. Pass this and you can read any hiragana text written without the marks you learn next.',
  },
  {
    id: 'dakuten-1', title: 'Dakuten: G and Z', jp: 'がざ', rows: ['g', 'z'], rowCards: true, tofugu: T('dakuten--han-dakuten'),
    intro: 'The two little lines ゛ are called <b>dakuten</b>. They make the consonant "voiced" (your throat buzzes). <b>K → G</b> (か→が) and <b>S → Z</b> (さ→ざ). One exception: じ is <b>ji</b>. You already know the shapes, so this is just a new rule.',
  },
  {
    id: 'dakuten-2', title: 'Dakuten: D, B and P', jp: 'だばぱ', rows: ['d', 'b', 'p'], rowCards: true, tofugu: T('dakuten--han-dakuten'),
    intro: '<b>T → D</b> (た→だ) and <b>H → B</b> (は→ば). The H row also takes the little circle ゜ (<b>han-dakuten</b>): <b>H → P</b> (は→ぱ). ぢ and づ sound identical to じ and ず (<b>ji</b>, <b>zu</b>) and are rare. To type them, use <b>di</b> and <b>du</b>.',
  },
  {
    id: 'combo-1', title: 'Combination kana', jp: 'きゃしゅちょ', rows: ['ky', 'sh', 'ch', 'ny', 'hy', 'my', 'ry'], rowCards: true, tofugu: T('combination-hiragana'),
    intro: 'A small ゃ, ゅ or ょ after an "i"-column kana blends them into one syllable: き + ゃ = <b>kya</b> (not ki-ya). Look at the size: きや is "kiya", but きゃ is "kya". し and ち drop the y: <b>sha, shu, sho, cha, chu, cho</b>.',
  },
  {
    id: 'combo-2', title: 'Voiced combinations', jp: 'ぎゃじゅびょ', rows: ['gy', 'j', 'dy', 'by', 'py'], rowCards: true, tofugu: T('combination-hiragana'),
    intro: 'The same trick works with dakuten kana: ぎゃ <b>gya</b>, じゃ <b>ja</b>, びゃ <b>bya</b>, ぴゃ <b>pya</b>. ぢゃぢゅぢょ are rare and sound the same as じゃじゅじょ.',
  },
  {
    id: 'small-tsu', title: 'Small っ', jp: 'っ', rows: [], smallTsu: true, tofugu: T('small-tsu-'),
    intro: 'A small っ is a short pause. It doubles the consonant that follows it: きて <b>kite</b> becomes きって <b>kitte</b>. Hold your mouth ready for the next sound for one beat before releasing it. In romaji, double the next consonant (っち becomes <b>tchi</b>).',
    pairs: [['きて', 'きって'], ['かこ', 'かっこ'], ['さか', 'さっか'], ['おと', 'おっと'], ['にし', 'にっし'], ['まて', 'まって']],
  },
  {
    id: 'final-test', title: 'Final test', jp: '全部', test: true, final: true, rows: ['a', 'k', 's', 't', 'n', 'h', 'm', 'y', 'r', 'w', 'g', 'z', 'd', 'b', 'p', 'ky', 'sh', 'ch', 'ny', 'hy', 'my', 'ry', 'gy', 'j', 'by', 'py'],
    tofugu: T('what-next'),
    intro: 'A mixed test of everything: single kana, dakuten, combinations and real words. Pass it and you can read hiragana. After this, keep your daily reviews going and try reading real words.',
  },
];
CHAPTERS.forEach((c, i) => { c.index = i; c.kana = c.rows.flatMap(kanaOfRow); });
export const chapterById = (id) => CHAPTERS.find((c) => c.id === id);
export const chapterOfKana = (k) => CHAPTERS.find((c) => !c.test && c.kana.includes(k));

// The app's own default memory hooks (replaced by your imported Tofugu ones when available).
export const DEFAULT_MNEMONICS = {
  'あ': 'An <b>a</b>crobat twisting around a cross. "<b>Ah</b>!"',
  'い': 'Two strands of spaghetti side by side. "<b>Ee</b>, noodles!"',
  'う': 'Someone with a little hat leaning back to look up. "<b>Ooh</b>…"',
  'え': 'A runner in a cap kicking a leg out. "<b>Eh</b>? Which way?"',
  'お': 'A golfer mid-swing, with the ball flying off top right. "<b>Oh</b>, nice shot!"',
  'か': 'A karate chop with a flying spark. "<b>Ka</b>-ra-te!"',
  'き': 'A <b>ki</b>te frame: two cross-sticks, with the string hooking down below.',
  'く': 'A Pac-Man mouth biting a <b>coo</b>kie.',
  'け': 'A <b>ke</b>g stand: a post on the left, with a tap and hose on the right.',
  'こ': 'Two <b>co</b>ins lying flat on a table.',
  'さ': 'A <b>sa</b>ilboat flipped over, mast crossed and hull curving below.',
  'し': '<b>She</b> has one long strand of hair curling up at the end.',
  'す': 'Spaghetti twirled once around a fork. <b>Su</b>rely delicious.',
  'せ': 'A chair with a crossbar. <b>Se</b>t it at the table.',
  'そ': 'A zig-zag thread being <b>sew</b>n, then the needle curves away.',
  'た': 'The left half looks like a <b>t</b>, the right half like an <b>a</b>: <b>t + a = ta</b>.',
  'ち': 'A man with a big <b>chi</b>n looking to the left.',
  'つ': 'A fishhook that caught a <b>tsu</b>na (tuna).',
  'て': 'A hook hanging a <b>te</b>a towel.',
  'と': 'A peg poking into a curve, like a <b>to</b>othpick in a sandwich.',
  'な': 'A cross next to a knot. A <b>na</b>ughty knot.',
  'に': 'A post with two dashes, like a <b>knee</b> with kneepad straps.',
  'ぬ': 'A pretzel with a loop at the end: a <b>new</b> twist (め has no loop).',
  'ね': 'A <b>ne</b>t on a pole with the net curling round into a loop.',
  'の': 'A "<b>no</b>" sign: a circle with a slash through it.',
  'は': 'A door frame next to someone waving: "<b>Ha</b>llo!"',
  'ひ': 'A big grin. "<b>He he</b>!"',
  'ふ': 'Mount <b>Fu</b>ji: a little peak with clouds drifting on each side.',
  'へ': 'A small hill. Climb it and shout "<b>He</b>y!"',
  'ほ': 'Like は with an extra line on top: a <b>ho</b>use with a chimney.',
  'ま': 'A <b>ma</b>st with two sails and a loop of rope at the bottom.',
  'み': 'A musical note with a curly tail: do-re-<b>mi</b>.',
  'む': 'A cowboy swinging a lasso with a flick. "<b>Moo</b>ve along!"',
  'め': 'め means "eye" (目) in Japanese. It is a loopy eyeball, with no tail loop (compare ぬ).',
  'も': 'A fishing hook with two lines through it. <b>Mo</b>re bait!',
  'や': 'A <b>ya</b>k\'s head with one big horn sticking out.',
  'ゆ': 'A <b>U</b>-turn arrow on a road sign.',
  'よ': 'A <b>yo</b>-yo dangling from a finger.',
  'ら': 'A rapper with a cap doing a mic drop. "<b>Ra</b>!"',
  'り': 'A <b>ri</b>ver flowing between two banks.',
  'る': 'A <b>rou</b>te with a loop-de-loop at the very end.',
  'れ': 'A sprinter <b>re</b>ady at the line, one leg kicked back.',
  'ろ': 'る without the loop: a plain <b>ro</b>ad.',
  'わ': 'A person bending over a <b>wa</b>ll.',
  'を': '"<b>Wo</b>ah!" Someone tripping over a step. (Said "o")',
  'ん': 'Looks just like a lowercase <b>n</b>.',
};

// Practice words, all written in hiragana. A word appears once you've learned all its kana.
export const WORDS = [
  ['あい', 'love'], ['あお', 'blue'], ['いえ', 'house'], ['うえ', 'above'], ['いい', 'good'], ['おい', 'nephew'],
  ['かお', 'face'], ['えき', 'station'], ['いけ', 'pond'], ['こえ', 'voice'], ['あか', 'red'], ['あき', 'autumn'],
  ['かき', 'persimmon'], ['きく', 'to listen'], ['ここ', 'here'], ['いく', 'to go'], ['かう', 'to buy'], ['おく', 'to put'],
  ['すし', 'sushi'], ['あし', 'leg; foot'], ['いす', 'chair'], ['うし', 'cow'], ['さけ', 'salmon; sake'], ['しお', 'salt'],
  ['すいか', 'watermelon'], ['せかい', 'world'], ['そこ', 'there'], ['かさ', 'umbrella'], ['あさ', 'morning'], ['おかし', 'sweets'],
  ['たこ', 'octopus'], ['くつ', 'shoes'], ['ちかい', 'near'], ['した', 'below'], ['うた', 'song'], ['いち', 'one'],
  ['つくえ', 'desk'], ['そと', 'outside'], ['とけい', 'clock'], ['きた', 'north'], ['たかい', 'tall; expensive'], ['ちいさい', 'small'],
  ['ねこ', 'cat'], ['いぬ', 'dog'], ['なつ', 'summer'], ['なに', 'what'], ['さかな', 'fish'], ['あに', 'older brother'],
  ['おかね', 'money'], ['にく', 'meat'], ['きのこ', 'mushroom'], ['なか', 'inside'], ['あなた', 'you'], ['ぬの', 'cloth'],
  ['ひと', 'person'], ['はな', 'flower; nose'], ['ふね', 'boat'], ['へそ', 'belly button'], ['ほし', 'star'], ['はし', 'bridge; chopsticks'],
  ['ひこうき', 'aeroplane'], ['ふたつ', 'two things'], ['ほね', 'bone'], ['はなし', 'story'], ['へた', 'unskilled'], ['ひとつ', 'one thing'],
  ['みみ', 'ear'], ['むし', 'insect'], ['め', 'eye'], ['もも', 'peach'], ['まめ', 'bean'], ['あめ', 'rain; candy'],
  ['みせ', 'shop'], ['むすめ', 'daughter'], ['くも', 'cloud; spider'], ['もの', 'thing'], ['うま', 'horse'], ['あたま', 'head'],
  ['みなみ', 'south'], ['まち', 'town'], ['うみ', 'sea'], ['なまえ', 'name'],
  ['やま', 'mountain'], ['ゆき', 'snow'], ['よむ', 'to read'], ['やさい', 'vegetables'], ['ゆめ', 'dream'], ['よこ', 'beside'],
  ['へや', 'room'], ['つよい', 'strong'], ['おゆ', 'hot water'], ['やすみ', 'holiday; rest'], ['ふゆ', 'winter'], ['やおや', 'greengrocer'],
  ['さくら', 'cherry blossom'], ['はる', 'spring'], ['よる', 'night'], ['くるま', 'car'], ['そら', 'sky'], ['くすり', 'medicine'],
  ['みどり', 'green'], ['ふろ', 'bath'], ['いろ', 'colour'], ['さる', 'monkey'], ['とり', 'bird'], ['はれ', 'sunny weather'],
  ['わたし', 'I; me'], ['ほん', 'book'], ['みかん', 'mandarin'], ['かわ', 'river'], ['にわ', 'garden'], ['せんせい', 'teacher'],
  ['おんな', 'woman'], ['しんかんせん', 'bullet train'], ['わに', 'crocodile'], ['えん', 'yen'], ['てんき', 'weather'], ['ふとん', 'futon'],
  ['にほん', 'Japan'], ['ほんや', 'bookshop'], ['ありがとう', 'thank you'], ['すみません', 'excuse me'],
  ['かぎ', 'key'], ['ごご', 'afternoon'], ['かぜ', 'wind; a cold'], ['ちず', 'map'], ['みず', 'water'], ['ひざ', 'knee'],
  ['ぎんこう', 'bank'], ['がくせい', 'student'], ['かぞく', 'family'], ['ごはん', 'rice; meal'], ['りんご', 'apple'], ['なぜ', 'why'],
  ['にじ', 'rainbow'], ['じかん', 'time'], ['かんじ', 'kanji'], ['ぞう', 'elephant'], ['めがね', 'glasses'], ['えいご', 'English'],
  ['たまご', 'egg'], ['ひらがな', 'hiragana'], ['すずしい', 'cool (weather)'], ['ござ', 'straw mat'],
  ['でんわ', 'telephone'], ['まど', 'window'], ['からだ', 'body'], ['ともだち', 'friend'], ['ぶた', 'pig'], ['かばん', 'bag'],
  ['そば', 'soba noodles'], ['えんぴつ', 'pencil'], ['さんぽ', 'a walk'], ['てんぷら', 'tempura'], ['ぱん', 'bread'], ['たんぽぽ', 'dandelion'],
  ['ゆびわ', 'ring'], ['どこ', 'where'], ['だれ', 'who'], ['ばら', 'rose'], ['くび', 'neck'], ['ぼうし', 'hat'],
  ['べんとう', 'boxed lunch'], ['でぐち', 'exit'], ['ひだり', 'left'], ['しんぱい', 'worry'], ['かんぱい', 'cheers!'], ['はなび', 'fireworks'],
  ['きょう', 'today'], ['しゃしん', 'photo'], ['おちゃ', 'tea'], ['きゃく', 'guest'], ['ひゃく', 'hundred'], ['りょこう', 'travel'],
  ['とうきょう', 'Tokyo'], ['きょうしつ', 'classroom'], ['しゅくだい', 'homework'], ['かいしゃ', 'company'], ['いしゃ', 'doctor'], ['でんしゃ', 'train'],
  ['じしょ', 'dictionary'], ['としょかん', 'library'], ['りょうり', 'cooking'], ['ちゅうい', 'caution'], ['ちゅうしゃ', 'parking; injection'], ['みょうじ', 'surname'],
  ['じゅぎょう', 'class; lesson'], ['ぎゅうにゅう', 'milk'], ['びょういん', 'hospital'], ['さんびゃく', 'three hundred'], ['じゃま', 'in the way'], ['じゅうしょ', 'address'],
  ['にんぎょう', 'doll'], ['きんぎょ', 'goldfish'], ['びょうき', 'illness'], ['じょうず', 'skilful'], ['ぎゅうどん', 'beef bowl'], ['はっぴょう', 'presentation'],
  ['がっこう', 'school'], ['きって', 'postage stamp'], ['ざっし', 'magazine'], ['にっぽん', 'Japan'], ['ちょっと', 'a little'], ['まっすぐ', 'straight ahead'],
  ['きっぷ', 'ticket'], ['いっしょ', 'together'], ['みっつ', 'three things'], ['よっつ', 'four things'], ['ろっぴゃく', 'six hundred'], ['いっぱい', 'full'],
  ['しっぽ', 'tail'], ['おっと', 'husband'], ['せっけん', 'soap'], ['ずっと', 'all along'], ['らっぱ', 'trumpet'], ['いってきます', 'I\'m off!'],
  ['きって', 'stamp'],
].filter((w, i, arr) => arr.findIndex((x) => x[0] === w[0]) === i);
