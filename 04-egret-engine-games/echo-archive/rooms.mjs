// SPDX-License-Identifier: Apache-2.0
// 关卡数据：《回声考古 · 新王国残卷》（五幕史诗主线 + 隐藏终章无名者壁廊，共 6 张地图）。
// 约定：tile 尺寸 32；字符含义见每个房间的 solid 与 colors；'.' 不绘制，露出房间背景纹理。

export const TOOLS = [
  { id: 'brush', name: '毛刷', key: '1', verb: '拂尘', color: 0xd98b5c },
  { id: 'ruler', name: '测绘尺', key: '2', verb: '摹刻', color: 0x8fd3c7 },
  { id: 'lamp', name: '圣油灯', key: '3', verb: '映照', color: 0xffe27a },
  { id: 'compass', name: '回声罗盘', key: '4', verb: '寻迹', color: 0xff9de0 },
  { id: 'book', name: '纸草手札', key: '5', verb: '翻阅', color: 0xf3d58b }
];

const obs = (tool, text) => ({ tool, text });

export const ROOMS = [
  // =========================================================================
  // 第一幕 · 卡纳克蓬特回廊（第十八王朝早期 · 哈特谢普苏特的被夺之名）
  // =========================================================================
  {
    id: 'karnak',
    era: '第十八王朝早期 · 约前1479–1458年',
    chapter: '第一幕',
    title: '第一幕 · 卡纳克蓬特回廊',
    subtitle: '被夺之名 · 寻回女法老被凿平的功绩',
    rewindSubtitle: '夜舟返航 · 重返玛阿特原点',
    cols: 20, rows: 11, tileSize: 32,
    music: {
      forward: { mood: 'calm', seed: 'nk-karnak-fwd', tempo: 74, bars: 8 },
      rewind: { mood: 'tense', seed: 'nk-karnak-rwd', tempo: 112, bars: 8 }
    },
    braziers: [
      { x: 48, y: 52 }, { x: 592, y: 52 },
      { x: 144, y: 176 }, { x: 496, y: 176 }, { x: 48, y: 300 }
    ],
    tilePalette: {
      forward: {
        wallTop: 0xb57b4c, wallFace: 0x754a30, wallTrim: 0xe6be78, wallShadow: 0x1a1019,
        floorA: 0xcfa065, floorB: 0xc29258, floorAccent: 0x996b3d,
        door: 0x5c4f63, doorGlow: 0xffd36a, sand: 0xdcb46c, sandLine: 0xb88946, pillar: 0x9c6e42
      },
      rewind: {
        wallTop: 0x3b4d6e, wallFace: 0x222f47, wallTrim: 0x6ea0bd, wallShadow: 0x0a0d19,
        floorA: 0x2e3f5c, floorB: 0x26354f, floorAccent: 0x1b273d,
        door: 0x394866, doorGlow: 0x5eece0, sand: 0x456080, sandLine: 0x2f4561, pillar: 0x4e6485
      }
    },
    map: [
      '####################',
      '#..................#',
      '#..................#',
      '#....##########....#',
      '#....#........#....#',
      '#..................#',
      '#....#........#....#',
      '#....#........#....#',
      '#....##########....#',
      '#.......SSSS.......#',
      '####################'
    ],
    solid: '#DS~B',
    colors: { '#': 0xb3864f, 'D': 0x7b6b7d, 'S': 0xd8b06a, '~': 0x2f5b6b },
    ground: { forward: 0xc8995d, rewind: 0x2a3954 },
    background: { forward: './assets/egypt-dusk.png', rewind: './assets/egypt-night.png' },
    decor: 'giza',
    spawn: { forward: { x: 48, y: 208 }, rewind: { x: 592, y: 304 } },
    forwardGate: { x: 618, y: 176, label: '东侧塔门 · 往阿玛尔纳废都' },
    rewindGoal: { x: 48, y: 208, label: '玛阿特原点' },
    npc: { id: 'nefertiti', name: '廊中无名之影', portrait: 'Nefertiti', x: 112, y: 176, radius: 52 },
    points: [
      {
        id: 'observatory', name: '红石礼拜堂影碑', x: 304, y: 48, radius: 46, tool: 'ruler', once: true,
        needText: '碑面刻纹风蚀过深，请用测绘尺（2）摹刻。',
        text: '建筑师森恩穆特私记：「女法老戴起金须执政廿二年，尼罗丰收如金。」',
        note: { category: 'artifacts', title: '红石礼拜堂 · 私记', text: '女法老哈特谢普苏特与图特摩斯三世共治期间，曾遣帆队远赴蓬特。' }
      },
      {
        id: 'false-gate', name: '阿玛尔纳断门', x: 566, y: 64, radius: 46,
        text: '门楣日轮铭文被人刻意凿平——旧都已成沙丘，东侧塔门才是去路。'
      }
    ],
    artifacts: [
      {
        id: 'punt-stele', name: '蓬特香树贡碑', symbol: 'Ⅰ', kind: 'panel', x: 240, y: 144, radius: 44,
        evidenceId: 'punt-stele',
        source: '第十八王朝 · 蓬特远航',
        mini: 'myth', answer: '没药香树', choices: ['青铜战车', '没药香树', '赤铁巨剑', '青金金字塔'],
        clue: '碑文正面写着图特摩斯三世，王名框却窄了二指。原主哈特谢普苏特自蓬特带回最珍重的活物贡品是什么？',
        hint: '细读灯下小字：「根须犹温，岁岁渗出神之馨香。」',
        solution: '哈特谢普苏特自蓬特运回活体没药香树，栽种于代尔艾尔巴赫里神庙露台前。',
        info: '蓬特香树贡碑：女法老的功绩被人刻意换上了别人的名字。',
        steps: [
          obs('brush', '拂去浮沙，红海帆船与满篓香脂浮雕显现。'),
          obs('ruler', '摹量发现：王名框比现刻男名窄了整整二指！'),
          obs('lamp', '圣油灯斜照石槽，露出小字：「吾亲植没药活株于阿蒙阶前。」')
        ]
      },
      {
        id: 'red-pillars', name: '红石双柱铭', symbol: 'Ⅱ', kind: 'orb', x: 304, y: 184, radius: 44,
        source: '代尔艾尔巴赫里 · 建筑师私记',
        mini: 'history', answer: '戴起金须的女王', choices: ['赫梯王子', '戴起金须的女王', '努比亚武将', '孟菲斯石匠'],
        clue: '双柱供奉比例绝非寻常法老。私记所叹「世人总怕王座上的女子太耀眼」，究竟暗指哪一位执政者？',
        hint: '她为维护神王威严，在祭仪雕像中亦佩戴象征法老权柄的礼仪胡须。',
        solution: '女法老哈特谢普苏特常以礼仪金须形象现身于神庙雕塑，维持法老正统。',
        info: '红石双柱铭：证实此处确为哈特谢普苏特所建圣殿。',
        steps: [
          obs('brush', '拭净碱霜，球座刻着一对高耸方尖碑比例图。'),
          obs('ruler', '量度供奉尺度，与哈特谢普苏特红石礼拜堂分毫不差。'),
          obs('lamp', '灯影显出低语：「尼罗丰收如金，奈何世人忌讳女君。」')
        ]
      },
      {
        id: 'maat-law', name: '玛阿特法理碑', symbol: 'Ⅲ', kind: 'panel', x: 400, y: 144, radius: 44,
        source: '新王国 · 玛阿特律法',
        mini: 'ritual', answer: '真理之羽', choices: ['黄金圣玺', '真理之羽', '黑曜权杖', '白银日晷'],
        clue: '灯下浮现墓诅：「凡削去前王之名者，终须面对阿努比斯之秤。」亡者心脏将与何物同置天平？',
        hint: '唯有轻盈如鸟羽的诚实之心，方能胜过幽冥审判。',
        solution: '阿努比斯以天平称量亡者心脏与玛阿特的鸵鸟真理之羽。',
        info: '玛阿特法理碑：抹去他人之名者，必将在秤前失衡。',
        steps: [
          obs('brush', '苔灰散尽，碑心凿刻一架平衡的黄金天平。'),
          obs('ruler', '左盘绘有心脏陶罐，右盘刻着纤细如风的翎毛。'),
          obs('lamp', '逆光显出诅咒：「抹去他人之名者，己名终坠天平。」')
        ]
      }
    ],
    secret: {
      id: 'karnak-chisel', name: '十九王朝青铜凿断尖', x: 320, y: 304, radius: 46, revealAtSolved: 2,
      evidenceId: 'karnak-chisel',
      text: '卡纳克凿痕里压着半截断尖——竟是两百年后第十九王朝书吏制式！旁注：「愿神恕吾不得已。」',
      note: { category: 'chronology', title: '卡纳克青铜凿（核心疑点）', text: '二次凿平前朝王名的并非单纯私怨，而是第十九王朝书吏奉命所为。' }
    }
  },

  // =========================================================================
  // 第二幕 · 阿玛尔纳孤日废都（第十八王朝晚期 · 奈芙蒂蒂真名揭露与质证）
  // =========================================================================
  {
    id: 'amarna',
    era: '第十八王朝晚期 · 约前1353–1336年',
    chapter: '第二幕',
    title: '第二幕 · 阿玛尔纳孤日废都',
    subtitle: '孤日崩落 · 用证词逼问蓝冠王后的真心',
    rewindSubtitle: '风沙逆卷 · 告别显露真名的奈芙蒂蒂',
    cols: 20, rows: 12, tileSize: 32,
    music: {
      forward: { mood: 'mystery', seed: 'nk-amarna-fwd', tempo: 78, bars: 8 },
      rewind: { mood: 'tense', seed: 'nk-amarna-rwd', tempo: 114, bars: 8 }
    },
    braziers: [
      { x: 64, y: 56 }, { x: 576, y: 56 },
      { x: 64, y: 320 }, { x: 576, y: 320 }
    ],
    tilePalette: {
      forward: {
        wallTop: 0xc9a063, wallFace: 0x855f38, wallTrim: 0xf7dca0, wallShadow: 0x1a1219,
        floorA: 0xe3c386, floorB: 0xd6b476, floorAccent: 0xa68049,
        door: 0x6b6073, doorGlow: 0xffd36a, sand: 0xe8c987, sandLine: 0xc29c5a, pillar: 0xb08a58
      },
      rewind: {
        wallTop: 0x424a6e, wallFace: 0x252b47, wallTrim: 0x76b0cc, wallShadow: 0x0a0d19,
        floorA: 0x2d3857, floorB: 0x252e4a, floorAccent: 0x1b2238,
        door: 0x3b4863, doorGlow: 0x5eece0, sand: 0x486280, sandLine: 0x30455e, pillar: 0x506180
      }
    },
    map: [
      '####################',
      '#..................#',
      '#..B....B..B....B..#',
      '#..................#',
      '#...###......###...#',
      '#..................#',
      '#...###......###...#',
      '#..................#',
      '#..B....B..B....B..#',
      '#..................#',
      '#..................#',
      '####################'
    ],
    solid: '#DB',
    colors: { '#': 0xb88f56, 'B': 0x99794c, 'D': 0x6b6073 },
    ground: { forward: 0xd4b274, rewind: 0x26314d },
    background: { forward: './assets/amarna-courtyard.png', rewind: './assets/egypt-night.png' },
    decor: 'amarna',
    spawn: { forward: { x: 48, y: 192 }, rewind: { x: 584, y: 192 } },
    forwardGate: { x: 608, y: 192, label: '东侧沙径 · 往帝王谷陵墓' },
    rewindExit: { x: 48, y: 192, label: '西侧归途 · 返卡纳克' },
    npc: { id: 'nefertiti', name: '奈芙蒂蒂', portrait: 'Nefertiti', x: 320, y: 176, radius: 56, debateId: 'nefertiti_debate' },
    points: [
      {
        id: 'amarna-relief', name: '彩釉太阳圆盘壁', x: 320, y: 52, radius: 46, once: true,
        text: '壁画残片：「唯一之日阿顿垂手赐命；王后立于烈阳下，终究不敢回头看旧神庙。」',
        note: { category: 'artifacts', title: '阿玛尔纳壁画 · 孤日', text: '阿肯那顿与奈芙蒂蒂建立新都埃赫塔顿，废黜阿蒙旧神，却也埋下信仰撕裂的种子。' }
      }
    ],
    artifacts: [
      {
        id: 'aten-hymn', name: '阿顿大颂诗残碑', symbol: '颂', kind: 'panel', x: 176, y: 160, radius: 44,
        evidenceId: 'aten-hymn',
        source: '阿玛尔纳时期 · 《阿顿颂诗》',
        mini: 'history', answer: '垂手赐命之日', choices: ['隼首战神像', '垂手赐命之日', '胡狼秤心盘', '莲舟冥王印'],
        clue: '表层骂尽“异端”，灯下却透出一首慈悲颂诗。阿肯那顿令工匠以何种圣象象征阿顿？',
        hint: '每道光芒末端都化作轻托生命符的小手，平等洒向万邦。',
        solution: '阿顿被绘为一轮光芒四射的太阳盘，射线末端化作小手赐予生命。',
        info: '已收入证物《阿顿大颂诗残碑》：可用于质问奈芙蒂蒂。',
        steps: [
          obs('brush', '浮尘散尽，表层满是“亵渎诸神”的后世怒刻。'),
          obs('ruler', '摹出底层十四道笔直光芒，绝非旧神兽首制式。'),
          obs('lamp', '灯焰映出温柔颂诗：「你亦在天际洒雨，养育异乡之人。」')
        ]
      },
      {
        id: 'amarna-border', name: '阿玛尔纳边境急报', symbol: '急', kind: 'orb', x: 464, y: 160, radius: 44,
        evidenceId: 'amarna-border',
        source: '外交档案 · 阿玛尔纳泥板',
        mini: 'history', answer: '赫梯压境', choices: ['海啸灭国', '赫梯压境', '蝗灾绝收', '水手叛乱'],
        clue: '王宫颂词自称四海升平，泥板背面却压着藩邦十万火急的求援信。是谁正趁阿玛尔纳内乱蚕食边疆？',
        hint: '他们盘踞北方安纳托利亚，后来还在卡迭石与拉美西斯二世交战。',
        solution: '阿肯那顿沉醉于阿顿改革之际，北方赫梯势力正持续进逼埃及的叙利亚藩邦。',
        info: '已收入证物《阿玛尔纳边境急报》：理想背后的真实裂痕。',
        steps: [
          obs('brush', '拭净泥垢，正面尽是颂扬“唯一太阳太平”的辞令。'),
          obs('ruler', '翻转泥板，背面赫然刻着密密麻麻的楔形求援印。'),
          obs('lamp', '斜光照出绝望尾句：「北方赫梯铁骑已逼近卡迭石！」')
        ]
      },
      {
        id: 'blue-crown', name: '蓝冠半像碎石', symbol: '冠', kind: 'panel', x: 320, y: 288, radius: 44,
        evidenceId: 'blue-crown',
        source: '阿玛尔纳 · 王后私祷',
        mini: 'myth', answer: '百姓失去黑夜依靠', choices: ['王冠金重太轻', '百姓失去黑夜依靠', '船队迷失红海', '石匠拒绝筑陵'],
        clue: '碎石背面刻着奈芙蒂蒂自己的悔祷：砸碎旧神雕像之后，她最恐惧的后果是什么？',
        hint: '当唯一的烈日西沉，留在黑夜里的普通人无处祈祷。',
        solution: '奈芙蒂蒂害怕的是信仰剧变撕裂人心，让百姓在黑夜中失去慰藉与依靠。',
        info: '已收入证物《蓝冠半像碎石》：可用于击破奈芙蒂蒂的防线！',
        steps: [
          obs('brush', '拂去彩灰，碎片边缘仍残存青金石蓝冠的微光。'),
          obs('ruler', '量度断裂处，原是工坊里被匆忙掩埋的王后胸像。'),
          obs('lamp', '灯影显出她自己的祷文：「黑夜降临时，他们该向谁祈祷？」')
        ]
      }
    ]
  },

  // =========================================================================
  // 第三幕 · 帝王谷无名少年陵（第十八王朝末期 · 图坦卡蒙与恩师时空伏笔）
  // =========================================================================
  {
    id: 'valley',
    era: '第十八王朝末期 · 约前1332–1295年',
    chapter: '第三幕',
    title: '第三幕 · 帝王谷无名少年陵',
    subtitle: '缝合伤口 · 发现篡改历史的接力与现代笔迹',
    rewindSubtitle: '墓道震颤 · 循西侧出口返回阿玛尔纳',
    cols: 20, rows: 12, tileSize: 32,
    music: {
      forward: { mood: 'mystery', seed: 'nk-valley-fwd', tempo: 72, bars: 8 },
      rewind: { mood: 'tense', seed: 'nk-valley-rwd', tempo: 115, bars: 8 }
    },
    braziers: [
      { x: 52, y: 52 }, { x: 588, y: 52 },
      { x: 320, y: 52 }, { x: 52, y: 332 }, { x: 588, y: 332 }
    ],
    tilePalette: {
      forward: {
        wallTop: 0x454463, wallFace: 0x26253b, wallTrim: 0xd4a84e, wallShadow: 0x0a0912,
        floorA: 0x2c2e45, floorB: 0x25273b, floorAccent: 0x1a1b2b,
        door: 0x4f486b, doorGlow: 0xffd36a, sand: 0x8f7958, sandLine: 0x6b583e, pillar: 0x5c5273
      },
      rewind: {
        wallTop: 0x2c3f59, wallFace: 0x182538, wallTrim: 0x66c4cc, wallShadow: 0x070b14,
        floorA: 0x1d293d, floorB: 0x162133, floorAccent: 0x0f1726,
        door: 0x354d69, doorGlow: 0x5eece0, sand: 0x3b526e, sandLine: 0x28384d, pillar: 0x465d78
      }
    },
    map: [
      '####################',
      '#....#........#....#',
      '#....#........#....#',
      '#....#..####..#....#',
      '#..D.#........#....#',
      '#..................#',
      '#....###....###....#',
      '#..................#',
      '#....#........#....#',
      '#..................#',
      '#..................#',
      '####################'
    ],
    solid: '#D',
    colors: { '#': 0x454463, 'D': 0x60788c },
    ground: { forward: 0x232538, rewind: 0x151f30 },
    background: { forward: './assets/kv-tomb.png', rewind: './assets/egypt-night.png' },
    decor: 'valley',
    spawn: { forward: { x: 320, y: 316 }, rewind: { x: 584, y: 176 } },
    forwardGate: { x: 592, y: 176, label: '东侧墓道 · 往拉美西斯密档' },
    rewindExit: { x: 48, y: 176, label: '西侧归途 · 返阿玛尔纳' },
    npc: { id: 'tutankhamun', name: '少年王图坦卡蒙', portrait: 'Tutankhamun', x: 320, y: 168, radius: 52 },
    points: [
      {
        id: 'priest-ledger', name: '阿蒙祭司田产账簿', x: 512, y: 80, radius: 44, once: true,
        text: '账簿记：「恢复阿蒙神庙之后，阿玛尔纳旧田尽数归还祭司，再不问异端旧事。」',
        note: { category: 'artifacts', title: '阿蒙祭司账簿', text: '除名不仅是信仰清算，也伴随神庙经济与政治权力的全面回归。' }
      }
    ],
    artifacts: [
      {
        id: 'restore-stele', name: '恢复石碑双层铭', symbol: '复', kind: 'panel', x: 208, y: 240, radius: 44,
        evidenceId: 'restore-stele',
        source: '第十八王朝末期 · 《恢复石碑》',
        mini: 'history', answer: '哈伦海布', choices: ['阿肯那顿', '哈伦海布', '塞提一世', '图特摩斯'],
        clue: '《恢复石碑》原属少年王图坦卡蒙，却在王名框上发现二次覆刻！最终将自己之名刻上去的将军法老是谁？',
        hint: '他本是大军统帅，在图坦卡蒙与阿伊之后继位，正式重启对阿玛尔纳的清除。',
        solution: '将军出身的哈伦海布在登基后，将《恢复石碑》上原本的图坦卡蒙之名覆刻为自己。',
        info: '已收入证物《恢复石碑双层铭》：篡改历史是一场接力。',
        steps: [
          obs('brush', '浮尘落尽，石碑盛赞少年王“扶正崩坏的埃及”。'),
          obs('ruler', '摹出王名框底层轮廓，竟有两代姓名重叠交错！'),
          obs('lamp', '斜光映出最后覆刻者的军团徽记——将军法老哈伦海布。')
        ]
      },
      {
        id: 'mentor-note', name: '现代铅笔残注', symbol: '笔', kind: 'orb', x: 432, y: 240, radius: 44,
        evidenceId: 'mentor-note',
        source: '时空错位 · 现代底比斯',
        mini: 'ritual', answer: '恩师本人', choices: ['十九王朝书吏', '恩师本人', '阿努比斯', '赫梯密使'],
        clue: '石棺背角赫然出现一行简体中文铅笔字：「若你读到这行字，说明我没能带走末页。」留下它的人是谁？',
        hint: '那歪斜却刚毅的笔迹，与你手中半本《纸草手札》如出一辙。',
        solution: '你的恩师也曾误入玛阿特回声殿，却止步于黄金封印之前。',
        info: '已收入证物《恩师铅笔残注》：古今双线在此交汇！',
        steps: [
          obs('brush', '金箔边角积满尘埃，却隐约蹭着一抹石墨灰痕。'),
          obs('ruler', '量度字迹——这根本不是古埃及圣书体，而是现代汉字！'),
          obs('lamp', '圣油灯微颤，照出恩师留言：「我先来过一次，没能带走末页。」')
        ]
      }
    ],
    // 二周目显影之眼专属：西侧双生秘室时空裂隙 → 取得击碎黄金封印的唯一钥匙
    rift: {
      id: 'mentor-rift',
      name: '双生秘室 · 时空裂隙',
      x: 96, y: 176, radius: 48,
      evidenceId: 'mentor-page',
      openDoorTiles: [[3, 4]],
      text: '【显影之眼】穿透石壁！你拾起恩师断裂的钢笔与被撕走的【现代见证者之页】——黄金封印再也锁不住天平了！',
      note: { category: 'chronology', title: '现代见证者之页（破封真证）', text: '恩师与你相隔时空并肩署名：终于足以正面击碎正统黄金封印！' }
    }
  },

  // =========================================================================
  // 第四幕 · 拉美西斯书吏密档（第十九王朝 · 有罪共犯梅里三轮质证）
  // =========================================================================
  {
    id: 'ramses',
    era: '第十九王朝 · 约前1279–1213年',
    chapter: '第四幕',
    title: '第四幕 · 帝王谷书吏密档',
    subtitle: '有罪共犯 · 三廊质证击溃书记官的辩护',
    rewindSubtitle: '石廊重开 · 循西侧暗门奔向黎明',
    cols: 20, rows: 15, tileSize: 32,
    music: {
      forward: { mood: 'mystery', seed: 'nk-ramses-fwd', tempo: 82, bars: 8 },
      rewind: { mood: 'tense', seed: 'nk-ramses-rwd', tempo: 116, bars: 8 }
    },
    braziers: [
      { x: 148, y: 52 }, { x: 460, y: 52 },
      { x: 148, y: 400 }, { x: 460, y: 400 }
    ],
    tilePalette: {
      forward: {
        wallTop: 0x82624c, wallFace: 0x4f3a2e, wallTrim: 0xc99c68, wallShadow: 0x150e1a,
        floorA: 0x4d435e, floorB: 0x423952, floorAccent: 0x342c42,
        door: 0x4e647a, doorGlow: 0xffd36a, sand: 0xb8925c, sandLine: 0x8f6b3e, pillar: 0x735844
      },
      rewind: {
        wallTop: 0x3b4561, wallFace: 0x22293e, wallTrim: 0x6781a8, wallShadow: 0x0a0d18,
        floorA: 0x282e4a, floorB: 0x20263f, floorAccent: 0x181c33,
        door: 0x384663, doorGlow: 0x5eece0, sand: 0x425775, sandLine: 0x2c3d54, pillar: 0x485878
      }
    },
    map: [
      '####################',
      '####..........######',
      '####..........######',
      '####..##..##..######',
      '#..#..##..##..#....#',
      '#.....DD..##..#....#',
      '#..#..##..##..#....#',
      '#..#..##..##..#....#',
      '#..D..##..DD..D....#',
      '#..#..##..##..#....#',
      '#..D..##..##..#....#',
      '############DD######',
      '####..........######',
      '####..........######',
      '####################'
    ],
    solid: '#D',
    colors: { '#': 0x7a6350, 'D': 0x60788c },
    ground: { forward: 0x443c54, rewind: 0x242840 },
    background: { forward: './assets/archive-room.png', rewind: './assets/egypt-night.png' },
    decor: 'ramses',
    spawn: { forward: { x: 48, y: 240 }, rewind: { x: 304, y: 416 } },
    forwardGate: { x: 304, y: 420, label: '南侧塔门 · 往光阶圣殿' },
    rewindExit: { x: 44, y: 240, label: '西侧归途 · 返帝王谷' },
    npc: { id: 'meri', name: '书记官梅里', portrait: 'Scribe Meri', x: 304, y: 52, radius: 52, debateId: 'meri_debate' },
    points: [
      {
        id: 'archive-desk', name: '书吏案头 · 银板信札', x: 208, y: 80, radius: 44, once: true,
        text: '案头残稿：「哈图沙使臣与埃及王互称兄弟，立下永不侵犯之誓，刻于纯银板之上。」',
        note: { category: 'artifacts', title: '书吏案头 · 银板注记', text: '卡迭石和约是势均力敌后换来的克制和平，而非官方石刻吹嘘的独力全胜。' }
      }
    ],
    orderPuzzle: {
      id: 'order-door', name: '王室密室石门', x: 416, y: 352, radius: 52,
      lockedText: '石门封缄未松：请先复原西、中、东三条石廊中的泥板。',
      title: '密室石门 · 三廊归序',
      prompt: '依三卷档案原本所在的石廊，自西向东依次嵌入石门封槽。',
      choices: ['东廊 · 阿布辛贝', '西廊 · 卡迭石', '中廊 · 亡灵书'],
      order: ['西廊 · 卡迭石', '中廊 · 亡灵书', '东廊 · 阿布辛贝'],
      hint: '回忆走过的次序：卡迭石和约在西廊，阿布辛贝光铭在东廊。',
      solution: '西廊（卡迭石）→ 中廊（亡灵书）→ 东廊（阿布辛贝）。',
      info: '石机轰然回响：旧廊封合，王室密室向南敞开！'
    },
    artifacts: [
      {
        id: 'kadesh-draft', name: '西廊 · 卡迭石银板草稿', symbol: '约', kind: 'panel', x: 160, y: 208, radius: 44,
        evidenceId: 'kadesh-draft',
        source: '前1259年 · 卡迭石银板条约',
        mini: 'history', answer: '赫梯帝国', choices: ['巴比伦王国', '赫梯帝国', '米坦尼国', '腓尼基城邦'],
        clue: '官方石碑吹嘘独破敌阵，银板背面却是和平条约草稿。与拉美西斯二世互称“兄弟”缔约的是哪国？',
        hint: '其都城名哈图沙，盘踞于北方安纳托利亚高原。',
        solution: '公元前1259年，拉美西斯二世与赫梯国王哈图西里三世缔结《卡迭石和约》。',
        info: '已收入证物《卡迭石银板草稿》：可用于质问梅里！',
        steps: [
          obs('brush', '拂去泥垢，楔形文字与象形文字并列镌刻其上。'),
          obs('ruler', '摹得国名印记：来自北方都城“哈图沙”之王。'),
          obs('lamp', '油灯映照草稿：「两国永结兄弟之好，绝不兴兵相犯。」')
        ]
      },
      {
        id: 'black-book', name: '中廊 · 熏黑的亡灵书', symbol: '书', kind: 'orb', x: 288, y: 240, radius: 44,
        evidenceId: 'black-book',
        source: '《亡灵书》第125章 · 否定告白',
        mini: 'myth', answer: '否定告白', choices: ['战神凯歌', '否定告白', '建塔税册', '洪汛占卜'],
        clue: '梅里陪葬的《亡灵书》第125章里，他亲手熏黑了一句誓词。亡者需向四十二位冥神宣读什么以证无罪？',
        hint: '句句以“我从未……”起首，否认窃盗、欺瞒与篡改文字之罪。',
        solution: '称心前亡者须宣读四十二条“否定告白”，自证未违玛阿特。',
        info: '已收入证物《熏黑的亡灵书》：揭露梅里内心的愧疚！',
        steps: [
          obs('brush', '铜锈剥落，球壳刻着四十二道齐整的冥神小像。'),
          obs('ruler', '量度铭文，唯独「未改度量与文字」一句遭炭灰涂黑。'),
          obs('lamp', '光下透出梅里暗痕：「连死后念给冥神的誓词，我也不敢念。」')
        ]
      },
      {
        id: 'abu-simbel', name: '东廊 · 阿布辛贝光柱铭', symbol: '光', kind: 'panel', x: 416, y: 208, radius: 44,
        evidenceId: 'abu-simbel',
        source: '阿布辛贝神庙 · 光柱奇观',
        mini: 'myth', answer: '冥暗之神普塔', choices: ['太阳神拉', '阿蒙神', '冥暗之神普塔', '法老本人'],
        clue: '每年两次晨光穿越六十米直射圣殿三尊神像，唯有哪位创世工匠神永远隐没于阴影中？',
        hint: '他掌管冥暗、工匠与大地之深，本就不沐白昼阳光。',
        solution: '晨光照亮阿蒙、拉·哈拉赫提与拉美西斯二世，唯独普塔永留阴影。',
        info: '已收入证物《阿布辛贝光柱铭》：梅里防线的最后一击！',
        steps: [
          obs('brush', '清开砂砾，图谱绘出贯入岩窟圣殿的金色光束。'),
          obs('ruler', '四尊并坐神像中，左一尊被标注为“永居暗处”。'),
          obs('lamp', '灯照铭牌读出梅里之问：「谁来守护阴影里的事实？」')
        ]
      }
    ],
    secret: {
      id: 'amarna-letters', name: '蜡封的阿玛尔纳原档信札', x: 544, y: 240, radius: 46,
      evidenceId: 'amarna-letters',
      text: '梅里冒死藏下的未改原档！清晰录下真实王统：哈特谢普苏特 → 阿肯那顿 → 图坦卡蒙 → 拉美西斯二世。',
      note: { category: 'chronology', title: '阿玛尔纳原档（密室真史）', text: '真实继位次序：哈特谢普苏特 → 阿肯那顿 → 图坦卡蒙 → 拉美西斯二世。' }
    }
  },

  // =========================================================================
  // 第五幕 · 光阶圣殿与称心坛（冥界 · 玛阿特之秤与黄金封印）
  // =========================================================================
  {
    id: 'sanctum',
    era: '永恒冥界 · 十二时辰之殿',
    chapter: '第五幕',
    title: '第五幕 · 光阶圣殿与称心坛',
    subtitle: '玛阿特之秤 · 燃起三重圣石，直面黄金封印',
    rewindSubtitle: '逆航归阳 · 沿着崩落的阶梯冲向第一幕原点',
    cols: 20, rows: 15, tileSize: 32,
    music: {
      forward: { mood: 'mystery', seed: 'nk-sanctum-fwd', tempo: 86, bars: 8 },
      rewind: { mood: 'tense', seed: 'nk-sanctum-rwd', tempo: 122, bars: 8 }
    },
    braziers: [
      { x: 52, y: 52 }, { x: 588, y: 52 },
      { x: 52, y: 180 }, { x: 588, y: 180 },
      { x: 52, y: 336 }, { x: 588, y: 336 }
    ],
    tilePalette: {
      forward: {
        wallTop: 0x7d654b, wallFace: 0x4c3c2f, wallTrim: 0xd9b36c, wallShadow: 0x120d19,
        floorA: 0x2e3547, floorB: 0x262c3b, floorAccent: 0x1d2230,
        terraceA: 0xdba65c, terraceAAlt: 0xce984e,
        terraceB: 0x4da396, terraceBAlt: 0x409185,
        terraceC: 0x62add1, terraceCAlt: 0x529bc2,
        door: 0x586b80, doorGlow: 0xffd36a, sand: 0xd4ac68, sandLine: 0xad8646, pillar: 0x947b5c
      },
      rewind: {
        wallTop: 0x3b4761, wallFace: 0x21293d, wallTrim: 0x739fc4, wallShadow: 0x090c17,
        floorA: 0x1c2336, floorB: 0x161c2e, floorAccent: 0x101524,
        terraceA: 0x574a45, terraceAAlt: 0x4a3e3a,
        terraceB: 0x265864, terraceBAlt: 0x1f4954,
        terraceC: 0x2e587d, terraceCAlt: 0x254969,
        door: 0x3f526e, doorGlow: 0x5eece0, sand: 0x475c78, sandLine: 0x31425c, pillar: 0x51607a
      }
    },
    map: [
      '####################',
      '#cccccccccccccccccc#',
      '#cccccccccccccccccc#',
      '#cccccccccccccccccc#',
      '#####..#####..######',
      '#bbbbbbbbbbbbbbbbbb#',
      '#...B...B...B...B..#',
      '#...B...B...B...B..#',
      '#bbbbbbbbbbbbbbbbbb#',
      '########..##########',
      '#aaaaaaaaaaaaaaaaaa#',
      '#aaaaaaaaaaaaaaaaaa#',
      '#aaaaaaaaaaaaaaaaaa#',
      '#aaaaaaaaaaaaaaaaaa#',
      '####################'
    ],
    solid: '#DB',
    colors: { '#': 0x6b5a45, 'B': 0x8f7a5c, 'D': 0x5f7487, 'a': 0xd9a35c, 'b': 0x5aa79b, 'c': 0x7fc7e8 },
    ground: { forward: 0x262b3a, rewind: 0x171d2e },
    background: { forward: './assets/sun-terrace.png', rewind: './assets/egypt-night.png' },
    decor: 'hatshepsut',
    spawn: { forward: { x: 304, y: 400 }, rewind: { x: 416, y: 104 } },
    rewindExit: { x: 64, y: 400, label: '西侧回声阶梯 · 返书吏密档' },
    noiseGate: { x: 544, y: 384 },
    npc: { id: 'anubis', name: '阿努比斯', portrait: 'Anubis', x: 304, y: 52, radius: 52 },
    points: [
      {
        id: 'solar-mural', name: '太阳三重显圣壁画', x: 432, y: 368, radius: 44, once: true,
        text: '壁画低语：「晨乃凯布利推日，午乃拉神煌耀，昏乃阿图姆垂暮——依此序燃石，天平降临。」',
        note: { category: 'artifacts', title: '圣殿壁画 · 太阳三重名', text: '晨凯布利（圣甲虫）→ 午拉神（鹰首日轮）→ 昏阿图姆（暮日老者）。' }
      }
    ],
    artifacts: [
      {
        id: 'core-r', name: '凯布利重生芯', symbol: '晨', kind: 'panel', x: 176, y: 368, radius: 44,
        source: '太阳神学 · 黎明显圣',
        mini: 'myth', answer: '圣甲虫', choices: ['青铜圣猫', '圣甲虫', '尼罗巨鳄', '圣鹮鸟'],
        clue: '破晓的“凯布利”以何种生灵推动新生日轮跃出地平线？只有直面灰烬，黎明才会诞育。',
        hint: '埃及人见它滚推泥球如推日轮，遂奉之为朝阳与重生的圣虫。',
        solution: '凯布利常化为推日圣甲虫，象征每日破晓的重生。',
        info: '凯布利重生芯：晨曦太阳神化身为推日圣甲虫。',
        steps: [
          obs('brush', '浮尘落尽，门楣浮现展翼青金甲虫。'),
          obs('ruler', '摹出旁铭：「彼自尘土中诞育光轮，唤作凯布利。」'),
          obs('lamp', '油灯映照甲虫双足——正高托初升赤日。')
        ]
      },
      {
        id: 'core-t', name: '奥西里斯复生芯', symbol: '午', kind: 'panel', x: 176, y: 240, radius: 44,
        source: '奥西里斯神话 · 复生之翼',
        mini: 'myth', answer: '伊西斯', choices: ['塞特', '伊西斯', '阿米特', '阿佩普'],
        clue: '冥王遭碎身后，是谁寻回每一块残骸并展开神翼唤其复生？删去伤痕的历史，永远只是死物。',
        hint: '她是执掌魔法与守护的女神，奥西里斯的王后。',
        solution: '女神伊西斯拼合奥西里斯遗骸并施法唤其苏醒。',
        info: '奥西里斯复生芯：伊西斯以神翼拼合残骸，令冥王复生。',
        steps: [
          obs('brush', '拂净碱霜，浮雕现出展开宽大羽翼的女神。'),
          obs('ruler', '她俯身护于香棺之上，身后刻着王座冠冕印记。'),
          obs('lamp', '灯影描出誓词：「吾以双翼唤回汝息。」')
        ]
      },
      {
        id: 'core-e', name: '阿姆杜亚特夜航芯', symbol: '昏', kind: 'orb', x: 464, y: 240, radius: 44,
        source: '帝王谷壁画 · 《阿姆杜亚特》',
        mini: 'ritual', answer: '十二时辰', choices: ['七个黎明', '九重沙海', '十二时辰', '三十六星'],
        clue: '太阳舟每夜穿越冥界、击退混沌巨蛇阿佩普，共历几重时辰方迎破晓？“遗忘”便是那条巨蛇。',
        hint: '恰如古埃及人将一夜划分的轮回之数。',
        solution: '太阳舟每夜航行十二时辰，穿过第十二门迎来黎明。',
        info: '阿姆杜亚特夜航芯：太阳舟每夜穿越十二时辰。',
        steps: [
          obs('brush', '拭去烟熏，球面环刻一艘行于黑河的太阳舟。'),
          obs('ruler', '清点船行门关——正好十二道。'),
          obs('lamp', '暖光照见末尾门扉：「穿过第十二门，方得见黎明。」')
        ]
      }
    ],
    sunStones: [
      { id: 'dawn', label: '晨·凯布利', x: 168, y: 104 },
      { id: 'noon', label: '午·拉神', x: 304, y: 112 },
      { id: 'dusk', label: '昏·阿图姆', x: 440, y: 104 }
    ],
    sunOrder: ['dawn', 'noon', 'dusk'],
    ritualPuzzle: {
      title: '秤心审判 · 王名归位',
      prompt: '阿努比斯高举玛阿特天平：依未被篡改的真实史册，将三位新王国法老按时代先后归位。',
      choices: ['阿肯那顿', '拉美西斯二世', '哈特谢普苏特'],
      order: ['哈特谢普苏特', '阿肯那顿', '拉美西斯二世'],
      hint: '哈特谢普苏特在18王朝早期，阿肯那顿在18王朝晚期，拉美西斯二世在19王朝。',
      solution: '哈特谢普苏特 → 阿肯那顿 → 拉美西斯二世。',
      info: '天平即将落定——黄金封印自苍穹降临！'
    }
  },

  // =========================================================================
  // 隐藏终章 · 第十二门外·无名者壁廊（三周目/真结局后解锁）
  // =========================================================================
  {
    id: 'nameless',
    era: '第十二门外 · 永恒晨曦',
    chapter: '终章',
    title: '隐藏终章 · 无名者壁廊',
    subtitle: '致敬每一个未曾留下王名框的普通人',
    rewindSubtitle: '晨光已至',
    cols: 20, rows: 9, tileSize: 32,
    music: {
      forward: { mood: 'triumph', seed: 'nk-nameless', tempo: 84, bars: 8 },
      rewind: { mood: 'triumph', seed: 'nk-nameless', tempo: 84, bars: 8 }
    },
    braziers: [
      { x: 64, y: 64 }, { x: 240, y: 64 }, { x: 400, y: 64 }, { x: 576, y: 64 }
    ],
    tilePalette: {
      forward: {
        wallTop: 0x626b87, wallFace: 0x3b425c, wallTrim: 0xf5d68a, wallShadow: 0x161926,
        floorA: 0x525770, floorB: 0x494d66, floorAccent: 0x7a85a8,
        door: 0x6e7899, doorGlow: 0xfff0a8, sand: 0xd4be90, sandLine: 0xb0996d, pillar: 0x8a92b0
      },
      rewind: {
        wallTop: 0x626b87, wallFace: 0x3b425c, wallTrim: 0xf5d68a, wallShadow: 0x161926,
        floorA: 0x525770, floorB: 0x494d66, floorAccent: 0x7a85a8,
        door: 0x6e7899, doorGlow: 0xfff0a8, sand: 0xd4be90, sandLine: 0xb0996d, pillar: 0x8a92b0
      }
    },
    map: [
      '####################',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '#..................#',
      '####################'
    ],
    solid: '#',
    colors: { '#': 0x626b87 },
    ground: { forward: 0x464a5e, rewind: 0x464a5e },
    background: { forward: './assets/nameless-gallery.png', rewind: './assets/nameless-gallery.png' },
    decor: 'nameless',
    spawn: { forward: { x: 56, y: 144 }, rewind: { x: 56, y: 144 } },
    forwardGate: { x: 592, y: 144, label: '黎明之门 · 全作终章' },
    npc: { id: 'anubis', name: '阿努比斯', portrait: 'Anubis', x: 540, y: 144, radius: 52 },
    artifacts: [],
    points: [
      { id: 'nl-mason', name: '无名石匠之铭', x: 160, y: 108, radius: 44, once: true,
        text: '「代尔艾尔巴赫里的三千级石阶，由八百双磨出血泡的手凿成——他们没有王名框。」' },
      { id: 'nl-sailor', name: '蓬特水手之铭', x: 280, y: 180, radius: 44, once: true,
        text: '「红海逆风四十七日，他死在抱住没药树陶盆的那一夜，只托同伴带回一把故土。」' },
      { id: 'nl-scribe', name: '小书吏之铭', x: 400, y: 108, radius: 44, once: true,
        text: '「他在废纸草背面偷偷抄下被禁止传唱的阿顿颂诗：『阳光也曾平等照过我。』」' },
      { id: 'nl-mentor', name: '恩师的微笑', x: 468, y: 180, radius: 44, once: true,
        text: '石壁尽头刻着恩师的名字，旁注一行熟悉笔迹：「做得很好。现在，去晒晒真正的太阳吧。」' }
    ]
  }
];

export const TOTAL_MAIN_ARTIFACTS = ROOMS.reduce((sum, room) => sum + room.artifacts.length, 0);
export const TOTAL_OBSERVATION_STEPS = ROOMS.reduce((sum, room) => sum + room.artifacts.reduce((n, item) => n + item.steps.length, 0), 0);
export const TOTAL_SECRETS = ROOMS.filter(room => room.secret).length;
