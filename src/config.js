// 所有可調數字與資料表。不碰畫面，Node 機器人與瀏覽器共用。
export const W = 720, H = 1280, WALL_Y = 775;
export const BOUND = { x0: 50, x1: 670, y0: 330, y1: 1130 };      // 俠客可以站的範圍

export const HEROES = [
  { id: 'archer', name: '追風', job: '弓', hp: 130, dmg: 7, cd: 0.6, range: 380, x: 130, y: 930, color: 0x3f7fd6 },
  { id: 'mage', name: '寒月', job: '冰', hp: 120, dmg: 10, cd: 1.6, range: 330, x: 285, y: 930, color: 0x9a5fe0 },
  { id: 'druid', name: '青木', job: '靈', hp: 140, dmg: 8, cd: 1.3, range: 300, x: 435, y: 930, color: 0x4fae4a },
  { id: 'fox', name: '白焰', job: '爪', hp: 240, dmg: 8.5, cd: 0.55, range: 105, x: 590, y: 930, color: 0xf08a3c },
];
export const MOVE_SPEED = 640, REVIVE = 8;
export const FOCUS = 0.4;                                          // 拖曳時時間變慢的倍率（凝神）
export const QI = { max: 100, regen: 16, perPx: 0.06, slash: 11, refund: 2 };  // 真氣：移動時陣線變斬擊，靠它供應

export const FORM = {
  sancai: { name: '三才劍陣', how: '三人站成三角', color: 0xffc83d, ref: 45000, line: 17, sword: 62, every: 0.9, n: 2 },
  taiji: { name: '太極陣', how: '四人圍成一圈', color: 0x4cc9f0, ref: 70000, line: 14, pulse: 80, every: 1.5, slow: 0.45 },
  snake: { name: '長蛇陣', how: '四人連成一線', color: 0xb06cff, ref: 480, line: 16, wave: 34, every: 2.2 },
};
export const MAX_LINK = 480;                                       // 兩人最遠連得到的距離

// hp 血、spd 速度、dmg 每下傷害、r 半徑、xp 經驗、h 畫面高度、art 圖名
export const ENEMIES = {
  beetle: { hp: 9.3, spd: 52, dmg: 1.7, r: 20, xp: 0.24, h: 54, art: 'e_beetle' },
  runner: { hp: 5.58, spd: 105, dmg: 1.36, r: 17, xp: 0.21, h: 44, art: 'e_runner' },
  shielder: { hp: 21.08, spd: 42, dmg: 2.72, r: 24, xp: 0.48, h: 68, art: 'e_shielder' },
  ghost: { hp: 12.4, spd: 58, dmg: 2.04, r: 21, xp: 0.42, h: 64, art: 'e_ghost' },
  splitter: { hp: 21.08, spd: 44, dmg: 2.38, r: 24, xp: 0.48, h: 66, art: 'e_splitter' },
  bomber: { hp: 9.92, spd: 72, dmg: 16, r: 20, xp: 0.48, h: 58, art: 'e_bomber' },
  archer: { hp: 13.64, spd: 46, dmg: 3.06, r: 21, xp: 0.48, h: 64, art: 'e_archer', shoot: 330 },
  turtle: { hp: 190, spd: 27, dmg: 13, r: 42, xp: 5, h: 100, art: 'e_turtle' },
  big: { hp: 260, spd: 31, dmg: 16, r: 46, xp: 6, h: 112, art: 'e_big' },
  general: { hp: 1300, spd: 22, dmg: 24, r: 62, xp: 14, h: 170, art: 'e_general', boss: true },
  warlord: { hp: 3700, spd: 20, dmg: 34, r: 66, xp: 0, h: 190, art: 'e_warlord', boss: true, summon: 6 },
};
// 第一次出現時的提示
export const TIPS = {
  ghost: '幽靈怕陣法：弓箭法術幾乎打不到，用陣線掃它',
  shielder: '盾甲蟲擋弓箭，陣法照樣穿過去',
  bomber: '炸彈蟲被打倒會炸到旁邊的怪',
  archer: '哥布林會射箭，太極陣可以彈回去',
};

export const WAVES = [
  { t: 12, e: { beetle: 63 } },
  { t: 18, e: { beetle: 66, runner: 35 } },
  { t: 20, e: { beetle: 74, runner: 28, ghost: 28 } },
  { t: 22, e: { beetle: 77, shielder: 28, bomber: 8 } },
  { t: 26, e: { runner: 77, ghost: 28, turtle: 2, general: 1 } },
  { t: 24, e: { beetle: 91, archer: 10, bomber: 10, ghost: 24 } },
  { t: 26, e: { splitter: 46, runner: 80, shielder: 24 } },
  { t: 28, e: { ghost: 63, big: 3, beetle: 88, archer: 8 } },
  { t: 30, e: { runner: 112, splitter: 38, bomber: 14, turtle: 4, shielder: 24 } },
  { t: 32, e: { warlord: 1, beetle: 112, ghost: 46, archer: 8, big: 2 } },
];
export const EVOLVE_AFTER = 5;
export const SCALE = { hp: 0.13, hp2: 0.012, dmg: 0.05 };          // 每波怪變強多少
export const WALL_HP = 580;
export const xpNeed = (lv) => Math.round(3 + lv * 2.1);

// 三選一。form＝要先學會該陣才會出現
export const CARDS = [
  { id: 'learnTaiji', name: '學會太極陣', tag: '新陣法', icon: 'el_water', max: 1, learn: 'taiji', d: () => '四人圍成一圈：圈裡的怪變慢、被吸到中間，俠客回血，還能彈回箭' },
  { id: 'learnSnake', name: '學會長蛇陣', tag: '新陣法', icon: 'el_thunder', max: 1, learn: 'snake', d: () => '四人站成一直線：碰到線的怪被震退，還會往前放出雷浪' },
  { id: 'sword', name: '萬劍歸宗', tag: '三才劍陣', icon: 'ts_sword', max: 4, d: (n) => `三角裡每次多落 ${n} 把劍` },
  { id: 'yinyang', name: '陰陽流轉', tag: '太極陣', icon: 'ic_backup', max: 4, form: 'taiji', d: (n) => `太極震盪傷害加 ${n * 45}%` },
  { id: 'tide', name: '雷浪連環', tag: '長蛇陣', icon: 'sk_bolt', max: 4, form: 'snake', d: (n) => `雷浪傷害加 ${n * 45}%，放得更快` },
  { id: 'slash', name: '拖刀式', tag: '拖曳', icon: 'el_wind', max: 4, d: (n) => `拖動時陣線的斬擊加 ${n * 45}%` },
  { id: 'qi', name: '氣海', tag: '拖曳', icon: 'ic3_train', max: 3, d: (n) => `真氣上限加 ${n * 35}，恢復更快` },
  { id: 'eye', name: '坐鎮陣眼', tag: '三才劍陣', icon: 'ic3_medal', max: 3, d: (n) => `第四人站在三角裡，陣法威力多加 ${n * 20}%` },
  { id: 'multi', name: '連珠箭', tag: '追風', icon: 'g_bow', max: 3, d: (n) => `一次射 ${n + 1} 支箭` },
  { id: 'pierce', name: '穿雲箭', tag: '追風', icon: 'fx_arrow_big', max: 3, d: (n) => `箭多穿過 ${n} 隻，傷害加 ${n * 25}%` },
  { id: 'frost', name: '寒冰爆', tag: '寒月', icon: 'sk_ice', max: 3, d: (n) => `冰球範圍加 ${n * 20}%，傷害加 ${n * 35}%` },
  { id: 'meteor', name: '流星墜', tag: '寒月', icon: 'sk_meteor', max: 3, d: (n) => `每第 ${6 - n} 次出手改成砸下流星` },
  { id: 'thorn', name: '荊棘縛', tag: '青木', icon: 'sk_thorn', max: 3, d: (n) => `藤蔓一次纏住 ${n + 1} 隻，傷害加 ${n * 30}%` },
  { id: 'heal', name: '回春', tag: '青木', icon: 'el_wood', max: 3, d: (n) => `每 4 秒幫大家回 ${n * 5} 血、修牆 ${n * 4}` },
  { id: 'claw', name: '白焰爪', tag: '白焰', icon: 'el_fire', max: 3, d: (n) => `爪擊傷害加 ${n * 45}%` },
  { id: 'leap', name: '狐影步', tag: '白焰', icon: 'beast', max: 3, d: (n) => `攻擊範圍加 ${n * 25}%，血量加 ${n * 25}%` },
  { id: 'power', name: '內功心法', tag: '全員', icon: 'ic_codex', max: 5, d: (n) => `四人傷害都加 ${n * 15}%` },
  { id: 'wall', name: '築牆', tag: '城牆', icon: 'sk_rock', max: 3, d: () => '城牆上限加 70，並修好 120' },
];
export const EVOLVE = [
  { id: 'saint', name: '化境', icon: 'ic3_train', d: '陣法威力加 90%，真氣恢復快一倍，四人傷害加 25%。適合愛拖曳排陣的人' },
  { id: 'demon', name: '入魔', icon: 'fx_burst_fire', d: '四人傷害加 70%，怪被打倒會爆開。但俠客受的傷多一半' },
];
