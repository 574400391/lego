export const W = 16,
  D = 14
export const colors = [
  '#ff4042',
  '#ff9024',
  '#ffce23',
  '#68cd42',
  '#1abfaa',
  '#18b6ff',
  '#2972f6',
  '#9457ed',
  '#ff75ac',
  '#fafcff',
  '#a56a40',
  '#354360',
]
export const names = [
  '红色',
  '橙色',
  '黄色',
  '绿色',
  '青绿色',
  '天蓝色',
  '蓝色',
  '紫色',
  '粉色',
  '白色',
  '棕色',
  '深灰色',
]
export const shapes = [
  [1, 1],
  [2, 1],
  [2, 2],
  [3, 2],
  [4, 2],
  [1, 1, 'round'],
]
export const end = (p) => p.y + (p.h || 1)
export const overlap = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.z < b.z + b.d && b.z < a.z + a.d
export function place(parts, x, z, shape, col, rot) {
  let [w, d, kind] = shapes[shape]
  if (rot) [w, d] = [d, w]
  const p = {
    x: Math.max(0, Math.min(W - w, x - Math.floor((w - 1) / 2))),
    z: Math.max(0, Math.min(D - d, z - Math.floor((d - 1) / 2))),
    w,
    d,
    c: colors[col],
    kind,
    y: 0,
  }
  for (const a of parts) if (overlap(a, p)) p.y = Math.max(p.y, end(a))
  return p
}
export function remove(parts, target) {
  const out = []
  for (const p of parts.filter((a) => a !== target).sort((a, b) => a.y - b.y)) {
    let y = 0
    for (const a of out) if (overlap(a, p)) y = Math.max(end(a), y)
    out.push(y === p.y ? p : { ...p, y })
  }
  return out
}
export const red = 0,
  orange = 1,
  yellow = 2,
  green = 3,
  teal = 4,
  sky = 5,
  blue = 6,
  purple = 7,
  pink = 8,
  white = 9,
  brown = 10,
  black = 11
export const b = (x, z, y, w, d, c, kind, h = 1) => ({ x, z, y, w, d, c: colors[c] || c, kind, h })
export function tree(x, z) {
  return [
    b(x, z, 0, 2, 2, brown, null, 3),
    b(x - 1, z - 1, 3, 4, 4, '#21b956'),
    b(x - 1, z - 1, 4, 4, 4, green),
    b(x, z, 5, 2, 2, '#99de31'),
  ]
}
export function flower(x, z, c) {
  return [b(x, z, 0, 1, 1, teal, 'round'), b(x, z, 1, 1, 1, c, 'flower', 0.45)]
}
const walls = []
for (let i = 0; i < 4; i++) {
  const side = i % 2 ? 3 : 4
  walls.push(
    b(3, 3, i, side, 4, yellow),
    b(3 + side, 3, i, 8 - side, 4, yellow),
    b(3, 7, i, 1, 2, yellow),
    b(4, 7, i, 2, 1, yellow),
    b(6, 7, i, 1, 2, yellow),
    b(7, 7, i, 3, 1, yellow),
    b(10, 7, i, 1, 2, yellow),
  )
}
const roof = []
for (let i = 0; i < 4; i++) {
  for (const z of [2, 6]) for (const x of [2 + i, 7]) roof.push(b(x, z, 4 + i, 5 - i, 4, red))
}
export const cottage = [
  ...walls,
  b(4, 8, 0, 2, 1, blue, 'door', 4),
  b(7, 8, 0, 3, 1, yellow),
  b(7, 8, 1, 3, 1, white, 'window', 2),
  b(7, 8, 3, 3, 1, yellow),
  ...roof,
  b(9, 3, 7, 1, 2, brown, null, 2),
  b(9, 3, 9, 1, 2, '#814633', null, 0.45),
  ...tree(13, 6),
  ...flower(2, 10, pink),
  ...flower(3, 11, yellow),
  ...flower(11, 11, red),
  ...flower(12, 10, white),
  ...[9, 11, 13].map((z) => b(4, z, 0, 2, 1, '#ffe1a0', null, 0.32)),
]
export function lesson(name, tip, ...steps) {
  return {
    name,
    tip,
    steps: steps.map(([text, ...parts]) => ({ text, parts })),
    parts: steps.flatMap((a) => a.slice(1)),
  }
}
export const starters = [
  lesson(
    '小黄鸭',
    '换个颜色，给小鸭搭一个朋友吧！',
    ['用黄色长积木搭身体', b(5, 6, 0, 6, 3, yellow)],
    ['搭高身体，翘起小尾巴', b(6, 6, 1, 6, 3, yellow), b(5, 6, 1, 1, 3, orange)],
    ['在右边搭一个方脑袋', b(8, 6, 2, 3, 3, yellow, 'eye', 3)],
    ['加上扁扁的橙色嘴巴', b(11, 6, 2, 2, 3, orange)],
  ),
  lesson(
    '彩虹桥',
    '试试看，让一辆小车从桥下穿过。',
    ['先放两个蓝色桥墩', b(2, 6, 0, 3, 3, blue), b(11, 6, 0, 3, 3, blue)],
    ['给两边加上绿色积木', b(2, 6, 1, 3, 3, green), b(11, 6, 1, 3, 3, green)],
    ['黄色积木向中间伸一点', b(2, 6, 2, 4, 3, yellow), b(10, 6, 2, 4, 3, yellow)],
    ['用橙色积木连起来', b(4, 6, 3, 8, 3, orange)],
    ['在桥顶加一条红色积木', b(5, 6, 4, 6, 3, red)],
  ),
  lesson(
    '小火箭',
    '给火箭加一对更大的翅膀！',
    ['放好两个喷火口', b(6, 6, 0, 2, 3, orange), b(8, 6, 0, 2, 3, orange)],
    ['拼一个蓝色底座', b(5, 6, 1, 6, 3, blue)],
    ['搭白色的火箭身体', b(6, 6, 2, 4, 3, white, null, 2)],
    ['两边装上红色翅膀', b(5, 6, 2, 1, 3, red, null, 2), b(10, 6, 2, 1, 3, red, null, 2)],
    ['装好蓝色小窗', b(6, 6, 4, 4, 3, white, 'port', 2)],
    ['搭一个尖尖的红色头顶', b(6, 6, 6, 4, 3, red), b(7, 6, 7, 2, 3, red)],
  ),
  lesson(
    '花花森林',
    '再种一些不同颜色的小花吧！',
    ['搭一个粗粗的树干', ...tree(7, 5).slice(0, 1)],
    ['放上深绿色的树叶', ...tree(7, 5).slice(1, 2)],
    ['树尖的叶子更小更亮', ...tree(7, 5).slice(2)],
    ['在树旁种花', ...flower(4, 7, pink), ...flower(6, 9, red), ...flower(10, 8, yellow)],
  ),
  lesson(
    '小机器人',
    '试着改变手臂的位置，让它打招呼。',
    ['两只脚要分开', b(5, 6, 0, 2, 3, blue), b(9, 6, 0, 2, 3, blue)],
    ['用长积木把脚连起来', b(5, 6, 1, 6, 3, sky, null, 3)],
    ['安装左右两只手', b(4, 6, 0, 1, 3, yellow, null, 3), b(11, 6, 0, 1, 3, yellow, null, 3)],
    ['给它装上笑脸', b(5, 6, 4, 6, 3, white, 'face', 3)],
    ['头顶加一根小天线', b(7, 7, 7, 2, 1, blue), b(7, 7, 8, 1, 1, red, 'round')],
  ),
  lesson(
    '红顶小屋',
    '想一想，可以在屋子后面搭什么？',
    ...[0, 1, 2, 3].map((i) => [
      ['先围一圈黄墙，给门窗留空', '把墙缝错开，搭第二层', '对齐墙角，搭第三层', '再加一层，数数有几层'][i],
      ...walls.slice(i * 7, i * 7 + 7),
    ]),
    ['安装蓝色门和小窗户', ...cottage.slice(walls.length, walls.length + 4)],
    ...[0, 1, 2, 3].map((i) => [
      ['用红积木盖一层屋顶', '两边往里收一格', '再往里收一格', '合上屋顶，装烟囱'][i],
      ...roof.slice(i * 4, i * 4 + 4),
      ...(i === 3 ? cottage.slice(walls.length + 20, walls.length + 22) : []),
    ]),
    ['种一棵大树', ...tree(13, 6)],
    ['种花，铺好小路', ...cottage.slice(-11)],
  ),
]
export const challenges = [
  [
    '变身小动物',
    0,
    '从小黄鸭开始，试着把它变成另一种动物。',
    '拆掉扁嘴巴',
    '在头顶加两只长耳朵',
    '再把尾巴换成圆积木。猜猜它是谁？',
  ],
  [
    '神奇隧道',
    1,
    '让小桥变成一条能钻进去的隧道。',
    '在桥后面照着搭两个桥墩',
    '用长积木盖上顶',
    '给入口安两盏圆圆的灯',
  ],
  [
    '飞往星球',
    2,
    '你的火箭要去哪颗星球？',
    '在火箭旁铺一块彩色地面',
    '用圆积木做几块太空石头',
    '试着搭一个外星朋友',
  ],
  [
    '树上小屋',
    3,
    '给小鸟造一个高高的家。',
    '在树顶铺两块长积木做地板',
    '在两边搭矮墙，中间留一个口',
    '用亮色积木盖上屋顶',
  ],
]
