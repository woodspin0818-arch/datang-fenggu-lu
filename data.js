(function (global) {
  'use strict';

  // 五维顺序：[风骨, 权略, 才情, 胆魄, 洒脱]
  var STAT_LABELS = ['风骨', '权略', '才情', '胆魄', '洒脱'];

  var PATHS = {
    court: {
      id: 'court',
      name: '庙堂执棋',
      short: '庙堂',
      badge: '庙堂 · 执棋定鼎',
      color: '#E2B45A',
      tint: 'rgba(226, 180, 90, 0.16)',
      desc: '身居九重风雷眼，执笔立规矩、定天下轻重。'
    },
    frontier: {
      id: 'frontier',
      name: '万里封侯',
      short: '边塞',
      badge: '边塞 · 铁衣镇国',
      color: '#D14836',
      tint: 'rgba(209, 72, 54, 0.16)',
      desc: '只信手中横刀与身后将士，大风起时横绝万里。'
    },
    poet: {
      id: 'poet',
      name: '谪仙狂歌',
      short: '狂歌',
      badge: '盛唐 · 诗剑风流',
      color: '#3CA48E',
      tint: 'rgba(60, 164, 142, 0.16)',
      desc: '赤子滚烫不向权贵折腰，活出盛唐最亮的一笔。'
    },
    hermit: {
      id: 'hermit',
      name: '逆命破局',
      short: '破局',
      badge: '方外 · 清醒破执',
      color: '#7EA8BE',
      tint: 'rgba(126, 168, 190, 0.16)',
      desc: '看透繁花下的暗流，不被名利绑死，独行求真。'
    }
  };

  // 12 位大唐人物（4 道 × 每道 3 人）
  // baseStats: [风骨, 权略, 才情, 胆魄, 洒脱]
  var HEROES = [
    {
      id: 'wuzetian',
      name: '武则天',
      courtesy: '号明空 · 圣神皇帝',
      path: 'court',
      role: '日月当空 · 立规矩的人',
      eraScene: '载初元年 · 神都则天门改元称帝',
      image: './assets/heroes/wuzetian.webp',
      baseStats: [90, 99, 88, 96, 72],
      quote: '与其在别人的规矩里谨小慎微，不如坐上那张改写规矩的位子。',
      verdict: '你骨子里极难臣服于庸常权威。风平浪静时能隐忍蓄势；一旦局势裂开缝隙，你比谁都敢接住别人不敢接的权柄。不怕非议，只怕命运不在自己手里——这份无字碑任人评说的狠劲与格局，正是则天本色。',
      ally: {
        id: 'shangguanwaner',
        name: '上官婉儿',
        relation: '朱批知音 · 称量天下',
        callout: '神都宫灯已燃，评论区谁是替朕称量天下的上官婉儿？'
      },
      rival: {
        id: 'lishimin',
        name: '李世民',
        relation: '隔代博弈 · 驯骢旧主',
        note: '当年太宗帐下驯烈马的才人，终在数十年后改写了李唐乾坤。'
      }
    },
    {
      id: 'lishimin',
      name: '李世民',
      courtesy: '天策上将 · 唐太宗',
      path: 'court',
      role: '雷霆破阵 · 兼听纳谏之主',
      eraScene: '武德九年 · 玄武门决断与贞观之治',
      image: './assets/heroes/lishimin.webp',
      baseStats: [88, 95, 84, 98, 78],
      quote: '绝境敢率百骑冲敌阵，坐稳天下亦听得进逆耳忠言。',
      verdict: '你身上同时长着破局者的锋芒与掌局者的胸怀。生死关头绝不拖泥带水，总冲在最前头扛事；赢下局面后又不刚愎自用，懂得聚拢高人把危局盘活成盛世。',
      ally: {
        id: 'pingyang',
        name: '平阳昭公主',
        relation: '手足同袍 · 渭北会师',
        callout: '天策府开府纳贤，评论区可有与我并肩破阵的同袍？'
      },
      rival: {
        id: 'wuzetian',
        name: '武则天',
        relation: '山河易主 · 旷世对手',
        note: '两个同样不信命的顶级强者，一开贞观烈火，一立武周日月。'
      }
    },
    {
      id: 'shangguanwaner',
      name: '上官婉儿',
      courtesy: '昭容 · 巾帼宰相',
      path: 'court',
      role: '刀尖执笔 · 昆明池称量天下',
      eraScene: '景龙三年 · 昆明池赋诗裁定群臣高下',
      image: './assets/heroes/shangguanwaner.webp',
      baseStats: [82, 92, 97, 84, 76],
      quote: '出身尘泥又如何？凭一支笔，照样让满朝文武俯首听评。',
      verdict: '你有着极高的审美敏锐度与局势洞察力。哪怕开局拿到一手逆风牌，也能靠不可替代的才华在风暴中心站稳脚跟。懂人情分寸，心底却始终保留着对才华与美近乎挑剔的坚持。',
      ally: {
        id: 'wuzetian',
        name: '武则天',
        relation: '君臣相知 · 托付机要',
        callout: '昆明池诗席已设，评论区谁懂我笔下机锋？'
      },
      rival: {
        id: 'libi',
        name: '李泌',
        relation: '入世执权 · 出世超然',
        note: '一个在红尘最险处翻云覆雨，一个在棋局落子后拂袖归山。'
      }
    },
    {
      id: 'guoziyi',
      name: '郭子仪',
      courtesy: '字子仪 · 汾阳郡王',
      path: 'frontier',
      role: '再造大唐 · 功盖天下而主不疑',
      eraScene: '广德元年 · 单骑退回纥、两复长安',
      image: './assets/heroes/guoziyi.webp',
      baseStats: [92, 91, 76, 94, 89],
      quote: '大厦将倾扛得住千钧重担，盛名满天下放得下身段猜忌。',
      verdict: '你是极少数既能挽狂澜于既倒、又真正活通透了的成熟强者。危难来临时从不推诿，永远是团队最稳的主心骨；更难得的是毫无骄矜之气，在最复杂的环境里也能护住身边人全身而退。',
      ally: {
        id: 'libai',
        name: '李白',
        relation: '生死换命 · 昔日慧眼相救',
        callout: '昔年太白救我于微末，评论区谁是我的李太白？'
      },
      rival: {
        id: 'guoxin',
        name: '郭昕',
        relation: '一门双忠 · 归朝与孤悬',
        note: '叔父在中原重整山河满门善终，侄儿在西域孤城守到满头白雪。'
      }
    },
    {
      id: 'guoxin',
      name: '郭昕',
      courtesy: '安西大都护 · 武威郡王',
      path: 'frontier',
      role: '孤城白发 · 大唐最后一面战旗',
      eraScene: '建中二年 · 隔绝十五载间道报安西尚在',
      image: './assets/heroes/guoxin.webp',
      baseStats: [99, 78, 72, 98, 68],
      quote: '长安纵已忘了西域孤军，只要城头唐旗未倒，便一日不退。',
      verdict: '你重诺到了近乎悲壮的地步。别人看风向、算得失、留退路，唯独你一旦认准要守护的人和事，就算断绝音讯、无人喝彩，也能咬牙死扛到底。这份孤勇是乱世最稀缺的硬骨头。',
      ally: {
        id: 'dufu',
        name: '杜甫',
        relation: '万里同悲 · 铁血与苍生',
        callout: '万里安西犹守唐旗，评论区还有重诺到底的硬骨头吗？'
      },
      rival: {
        id: 'libi',
        name: '李泌',
        relation: '执守绝域 · 顺势善变',
        note: '一人在绝境里燃尽白发寸步不让，一人在变局中四两拨千斤。'
      }
    },
    {
      id: 'pingyang',
      name: '平阳昭公主',
      courtesy: '娘子军统帅 · 军礼下葬第一人',
      path: 'frontier',
      role: '提剑开国 · 不靠恩宠靠战功',
      eraScene: '义宁元年 · 散家财聚七万娘子军会师渭北',
      image: './assets/heroes/pingyang.webp',
      baseStats: [94, 88, 80, 97, 83],
      quote: '立足天下何须他人庇护？我的城池与荣光，自己提剑去打。',
      verdict: '你天生反感依附别人讨生活。遇到突发危机时，第一反应永远是盘点手头资源、立刻拉起队伍自救破局。既有雷厉风行的统帅魄力，又有收服人心的坦荡义气，靠硬实力赢得所有人平视。',
      ally: {
        id: 'lishimin',
        name: '李世民',
        relation: '渭北会师 · 双星开唐',
        callout: '娘子关战鼓已擂，评论区谁来与我渭北会师共开新局？'
      },
      rival: {
        id: 'shangguanwaner',
        name: '上官婉儿',
        relation: '军帐铁骑 · 紫宸朱笔',
        note: '同样活成大唐传奇女子，一个以战马拓疆土，一个以才学掌中枢。'
      }
    },
    {
      id: 'libai',
      name: '李白',
      courtesy: '字太白 · 青莲居士',
      path: 'poet',
      role: '谪仙狂客 · 一生不肯摧眉折腰',
      eraScene: '天宝三载 · 醉使权宦脱靴，赐金放还',
      image: './assets/heroes/libai.webp',
      baseStats: [95, 64, 100, 90, 100],
      quote: '安能摧眉折腰事权贵，使我不得开心颜！千金散尽，自有明月相照。',
      verdict: '你灵魂里住着一团浇不灭的少年火。受不了虚伪客套和压抑框框，宁可跌宕起伏痛快活一场，也不愿把自己磨成庸碌的鹅卵石。对朋友赤诚豪爽、对天地满怀浪漫，走到哪里都自带光芒。',
      ally: {
        id: 'dufu',
        name: '杜甫',
        relation: '双子星耀 · 一生相念',
        callout: '长安酒贵，评论区谁是念我一生的子美？\n又有哪位汾阳王来同饮？'
      },
      rival: {
        id: 'wuzetian',
        name: '武则天',
        relation: '无拘狂仙 · 至高秩序',
        note: '世间一切皇权礼法都困不住那个骑鲸捉月的人。'
      }
    },
    {
      id: 'dufu',
      name: '杜甫',
      courtesy: '字子美 · 少陵野老',
      path: 'poet',
      role: '草堂孤火 · 自己淋雨却想替天下撑伞',
      eraScene: '上元二年 · 草堂秋风歌广厦千万间',
      image: './assets/heroes/dufu.webp',
      baseStats: [98, 70, 99, 82, 74],
      quote: '纵使茅屋正漏着秋雨，心底装的仍是天下寒士俱欢颜。',
      verdict: '你看似温和内敛，实则拥有最深沉坚韧的共情力与风骨。很难变成冷酷的利己者——见过生活的难，反而更懂体恤普通人的不易。越是在浮躁功利的年代，你这份赤诚良知越显珍贵。',
      ally: {
        id: 'libai',
        name: '李白',
        relation: '洛阳初遇 · 醉眠秋共被',
        callout: '草堂夜雨刚歇，评论区可有与我同榻论诗的李太白？'
      },
      rival: {
        id: 'shangguanwaner',
        name: '上官婉儿',
        relation: '民间悲歌 · 宫廷锦词',
        note: '一支笔写尽朱门外的烽火黎民，一支笔裁定九重宫阙的锦绣文章。'
      }
    },
    {
      id: 'gongsundaniang',
      name: '公孙大娘',
      courtesy: '开元第一剑器名家',
      path: 'poet',
      role: '剑器惊雷 · 乱世里活成绝代招牌',
      eraScene: '开元盛世 · 一舞剑器动四方',
      image: './assets/heroes/gongsundaniang.webp',
      baseStats: [88, 72, 96, 91, 95],
      quote: '不附王侯、不仗门第；只要双剑一起，天地自为我让出舞台。',
      verdict: '你把本事与生命力看得比头衔重得多。厌恶阴暗的派系倾轧，把全部心血打磨成谁也拿不走的看家绝活。顺境能惊艳全场，世道变幻亦靠一身傲骨活得热烈洒脱，自成传奇风景。',
      ally: {
        id: 'wangwei',
        name: '王维',
        relation: '盛世知音 · 诗画剑舞共鸣',
        callout: '曲江剑器将起，评论区谁来与我共赴这场开元盛筵？'
      },
      rival: {
        id: 'xuanzang',
        name: '玄奘',
        relation: '极致绚烂 · 极致孤寂',
        note: '一个在万众瞩目中舞尽盛唐华彩，一个在万里黄沙里独行求真。'
      }
    },
    {
      id: 'libi',
      name: '李泌',
      courtesy: '字长源 · 邺侯白衣山人',
      path: 'hermit',
      role: '白衣谋国 · 算尽天机却不恋权位',
      eraScene: '至德二载 · 灵武白衣定收复长安大计',
      image: './assets/heroes/libi.webp',
      baseStats: [90, 96, 91, 83, 97],
      quote: '危局需我时布衣亦可定乾坤；大局落定日，白衣归山不沾尘。',
      verdict: '你是人群里最清醒的局外执棋人。能一眼看穿权力与利益底层的逻辑，真要出手解题比谁都精准老辣；却对虚名头衔毫无执念，拿得起千钧危局，更放得下眼前浮名。',
      ally: {
        id: 'guoziyi',
        name: '郭子仪',
        relation: '一内一外 · 共扶残唐危局',
        callout: '衡山松风正清，评论区可有看破棋局、夜话长源的清醒人？'
      },
      rival: {
        id: 'wuzetian',
        name: '武则天',
        relation: '超然放权 · 极致掌权',
        note: '最懂权术却偏不要权位的人，恰是所有帝王又敬又猜不透的异数。'
      }
    },
    {
      id: 'wangwei',
      name: '王维',
      courtesy: '字摩诘 · 诗佛右丞',
      path: 'hermit',
      role: '半官半隐 · 行到水穷处坐看云起',
      eraScene: '乾元元年 · 辋川别业空山新雨后',
      image: './assets/heroes/wangwei.webp',
      baseStats: [86, 76, 98, 72, 98],
      quote: '前半生见过长安最盛的灯火，后半生只留空山听雨看云起。',
      verdict: '你有着极高阶的精神自洽力。并非没有入世本领——世俗要求的体面你都能做得漂亮，但经历过冷暖高低后，你比谁都清楚内心的清净比外界喧嚣贵重百倍。不内耗、不强求，自带一片山水。',
      ally: {
        id: 'gongsundaniang',
        name: '公孙大娘',
        relation: '盛世知音 · 诗画剑舞共鸣',
        callout: '终南新雨初霁，评论区可有共赴辋川看云听雨的知己？'
      },
      rival: {
        id: 'lishimin',
        name: '李世民',
        relation: '空山禅意 · 铁骑争锋',
        note: '有人一生向外开疆拓土，有人向内修出一座不染尘埃的空山。'
      }
    },
    {
      id: 'xuanzang',
      name: '玄奘',
      courtesy: '三藏法师 · 大慈恩寺译主',
      path: 'hermit',
      role: '孤行万里 · 宁向西天一步死',
      eraScene: '贞观三年 · 孤身出玉门关越莫贺延碛',
      image: './assets/heroes/xuanzang.webp',
      baseStats: [100, 80, 94, 96, 86],
      quote: '宁向西天一步死，不归东土一步生；纵前路无人，我自独行。',
      verdict: '你看似温和沉静，内心却有着令人生畏的定力与信念感。一旦认准真正值得追寻的目标，禁令、诱惑、孤独乃至九死一生的险阻都动摇不了分毫。不争一时胜负，却能做成留名百代的大事。',
      ally: {
        id: 'lishimin',
        name: '李世民',
        relation: '御弟送迎 · 雁塔译经宏愿',
        callout: '玉门关外星河万里，评论区可有认准一事便九死不悔的同行者？'
      },
      rival: {
        id: 'gongsundaniang',
        name: '公孙大娘',
        relation: '孤寂苦旅 · 盛筵惊鸿',
        note: '一者独行大漠十七载求真经，一者立于长安灯火巅舞剑器。'
      }
    }
  ];

  // 7 幕真实大唐历史生死分岔口（rumor <= 24 字单行无孤字；bridge <= 18 字单行无孤字）
  var QUESTIONS = [
    {
      index: 1,
      actLabel: '第壹幕',
      shichen: '子时',
      shichenIdx: 0,
      year: '神龙元年 · 洛阳宫变夜',
      location: '神都玄武门',
      shortLoc: '玄武',
      sceneImage: './assets/ui/changan-stage.webp',
      guideMood: 'calm',
      rumor: '禁军今夜三易口令，玄武门外马蹄声急，天亮必见分晓。',
      mood: 'lantern',
      guideIntro: '我是钦天监执灯司辰。门外火把已映红门缝，武周与李唐两封密诏同时拍在案头——天亮前必须回话，你押哪一边？',
      options: [
        {
          id: 'q1_a',
          seal: '甲',
          cue: '胆魄 · 执棋',
          text: '披甲提剑直入宫城，押注最具魄力的新主，亲手夺下定鼎首功',
          bridge: '提剑入宫押中险棋，宫灯果真映亮你名姓。',
          stats: [2, 8, 1, 9, 1],
          path: { court: 3, frontier: 2 },
          affinity: { lishimin: 4, wuzetian: 3, pingyang: 3 }
        },
        {
          id: 'q1_b',
          seal: '乙',
          cue: '权略 · 审势',
          text: '闭门观变不赌站队，备好两份安民方略，谁掌大局便以才学入中枢',
          bridge: '静待五更钟响，两卷安民策助你稳入中枢。',
          stats: [1, 9, 7, 2, 4],
          path: { court: 3, hermit: 2 },
          affinity: { shangguanwaner: 4, libi: 3, wuzetian: 2 }
        },
        {
          id: 'q1_c',
          seal: '丙',
          cue: '洒脱 · 远行',
          text: '厌倦宫闱倾轧，趁夜出洛阳西行——要么赴边塞握实兵，要么仗剑游四方',
          bridge: '趁夜纵马西出函谷关，倒省却了满朝倾轧。',
          stats: [7, 1, 5, 7, 9],
          path: { frontier: 2, poet: 3, hermit: 1 },
          affinity: { libai: 4, xuanzang: 3, guoxin: 2, pingyang: 2 }
        }
      ]
    },
    {
      index: 2,
      actLabel: '第贰幕',
      shichen: '卯时',
      shichenIdx: 3,
      year: '开元二十四年 · 曲江落榜日',
      location: '长安曲江池',
      shortLoc: '曲江',
      sceneImage: './assets/ui/stage-feast.webp',
      guideMood: 'calm',
      rumor: '杏园新科进士纵马游街，榜下有人把权相门生看了又看。',
      mood: 'gold',
      guideIntro: '转眼开元盛世，曲江春宴唯独你的名字被权相划去；紫衣贵人拦马低语「献诗折腰即可入翰林」，这软梯你接不接？',
      options: [
        {
          id: 'q2_a',
          seal: '甲',
          cue: '风骨 · 狂歌',
          text: '当场挥毫仰天大笑拂袖而去——功名若要弯脊梁去换，不要也罢',
          bridge: '诗笺掷入曲江水，满城酒肆都在传你傲骨。',
          stats: [9, 0, 9, 6, 10],
          path: { poet: 4, hermit: 1 },
          affinity: { libai: 5, gongsundaniang: 4, dufu: 2 }
        },
        {
          id: 'q2_b',
          seal: '乙',
          cue: '权略 · 入局',
          text: '不动声色递上诗卷先入核心圈层，唯有拿到权柄，日后才能拔除庸臣',
          bridge: '敛尽锋芒踏进宫门，你终归站到棋盘跟前。',
          stats: [2, 10, 8, 5, 2],
          path: { court: 4 },
          affinity: { wuzetian: 4, shangguanwaner: 5, lishimin: 2 }
        },
        {
          id: 'q2_c',
          seal: '丙',
          cue: '胆魄 · 自立',
          text: '既不折腰也不空叹，弃笔从戎或择一事深耕十载，用硬实力开自己的路',
          bridge: '折笔入囊不靠贵人，十载风霜磨出真本事。',
          stats: [8, 5, 4, 9, 5],
          path: { frontier: 3, hermit: 2 },
          affinity: { pingyang: 4, guoziyi: 3, xuanzang: 4, guoxin: 3 }
        }
      ]
    },
    {
      index: 3,
      actLabel: '第叁幕',
      shichen: '午时',
      shichenIdx: 6,
      year: '天宝三载 · 沉香亭奉诏',
      location: '兴庆宫沉香亭',
      shortLoc: '沉香',
      sceneImage: './assets/ui/stage-feast.webp',
      guideMood: 'calm',
      rumor: '快马刚送来岭南鲜荔，满殿丝竹掩不住朝野骄奢暗流。',
      mood: 'gold',
      guideIntro: '兴庆宫牡丹正艳，天子微醺召你赋诗，炙手可热的权宦却冷笑着把冷砚推到你面前——满园王侯都在看你如何下台：',
      options: [
        {
          id: 'q3_a',
          seal: '甲',
          cue: '才情 · 傲世',
          text: '趁三分酒意反指权宦替我脱靴研墨，写罢绝唱便求赐金放还，绝不久留',
          bridge: '醉令权宦脱靴而去，好一身不低眉的仙气。',
          stats: [8, 1, 10, 7, 10],
          path: { poet: 4 },
          affinity: { libai: 5, gongsundaniang: 4 }
        },
        {
          id: 'q3_b',
          seal: '乙',
          cue: '权略 · 藏锋',
          text: '面上含笑化解僵局不结私怨，暗中摸清内外兵权虚实，稳坐钓鱼台',
          bridge: '御酒四两拨千斤，殿前诸将虚实已记于心。',
          stats: [4, 10, 6, 4, 7],
          path: { court: 2, hermit: 3, frontier: 1 },
          affinity: { guoziyi: 4, libi: 4, shangguanwaner: 3, wangwei: 3 }
        },
        {
          id: 'q3_c',
          seal: '丙',
          cue: '风骨 · 直谏',
          text: '无视权宦刁难，趁天子在侧直言盛世下的边镇隐忧，哪怕扫了满园雅兴',
          bridge: '满园丝竹因你骤歇，冷眼之中留清醒奏对。',
          stats: [10, 4, 6, 8, 2],
          path: { poet: 2, frontier: 2, court: 1 },
          affinity: { dufu: 5, guoxin: 3, lishimin: 2 }
        }
      ]
    },
    {
      index: 4,
      actLabel: '第肆幕',
      shichen: '申时',
      shichenIdx: 8,
      year: '天宝十四载 · 渔阳鼙鼓动',
      location: '范阳至骊山',
      shortLoc: '骊山',
      sceneImage: './assets/ui/stage-war.webp',
      guideMood: 'urgent',
      rumor: '骊山华清池歌舞未歇，北道驿站失联，胡骑烟尘已过河。',
      mood: 'amber',
      guideIntro: '不好了——北道八百里加急刚入望楼，范阳二十万胡骑已暗换反旗，满朝却还在贺祥瑞！手握先机的你先做哪一步？',
      options: [
        {
          id: 'q4_a',
          seal: '甲',
          cue: '胆魄 · 备战',
          text: '立刻秘调精锐加固潼关与河西军粮，不等朝堂扯皮先把防线扎死',
          bridge: '幸亏提前扎死关防，烽火烧来时手握精兵。',
          stats: [7, 8, 2, 10, 2],
          path: { frontier: 4, court: 2 },
          affinity: { lishimin: 4, pingyang: 4, guoziyi: 4, guoxin: 3 }
        },
        {
          id: 'q4_b',
          seal: '乙',
          cue: '风骨 · 警世',
          text: '执笔写下振聋发聩的警世长策直呈御前，纵被贬谪也要叫醒装睡之人',
          bridge: '长疏呈入丹凤门，闷雷声里叫醒守土忠臣。',
          stats: [10, 2, 9, 7, 3],
          path: { poet: 3, hermit: 1 },
          affinity: { dufu: 5, xuanzang: 3, shangguanwaner: 2 }
        },
        {
          id: 'q4_c',
          seal: '丙',
          cue: '洒脱 · 破执',
          text: '看透大厦将倾非一木可支，提前安顿亲友退入山林，留待乱中献破局策',
          bridge: '悄然护送亲友入终南，乱世保住清醒后手。',
          stats: [5, 7, 8, 3, 10],
          path: { hermit: 4, poet: 1 },
          affinity: { wangwei: 5, libi: 4, gongsundaniang: 2 }
        }
      ]
    },
    {
      index: 5,
      actLabel: '第伍幕',
      shichen: '酉时',
      shichenIdx: 9,
      year: '至德元载 · 潼关夺命诏',
      location: '潼关天险',
      shortLoc: '潼关',
      sceneImage: './assets/ui/stage-war.webp',
      guideMood: 'urgent',
      rumor: '潼关外叛军篝火连天，长安催战金牌却一道紧似一道。',
      mood: 'crimson',
      guideIntro: '潼关外叛军连营三十里，长安使者却捧尚方剑逼你明日出关野战——出关是死局，抗旨是抄斩，你如何决断？',
      options: [
        {
          id: 'q5_a',
          seal: '甲',
          cue: '胆魄 · 抗命',
          text: '将在外君命有所不受！扣下使者死守天险，宁担抗旨罪名也不拿将士填坑',
          bridge: '横剑扣下催战使，千斤闸护住数万将士命。',
          stats: [9, 8, 2, 10, 4],
          path: { court: 2, frontier: 3 },
          affinity: { wuzetian: 4, pingyang: 4, lishimin: 4 }
        },
        {
          id: 'q5_b',
          seal: '乙',
          cue: '权略 · 奇兵',
          text: '正面虚张旗鼓应诏，暗遣奇兵绕道直捣叛军老巢范阳，围魏救赵破死局',
          bridge: '三千轻骑衔枚北渡，死局里硬撕开突破口。',
          stats: [6, 10, 7, 8, 7],
          path: { hermit: 3, frontier: 2, court: 1 },
          affinity: { libi: 5, guoziyi: 4, lishimin: 2 }
        },
        {
          id: 'q5_c',
          seal: '丙',
          cue: '风骨 · 孤忠',
          text: '明知不可为仍横刀上马——职责所在寸土不让，纵使孤城战至白发亦无悔',
          bridge: '朔风赤旗迎面展开，横刀冲阵背影震三军。',
          stats: [10, 2, 4, 10, 2],
          path: { frontier: 4, poet: 1 },
          affinity: { guoxin: 6, dufu: 3, xuanzang: 3 }
        }
      ]
    },
    {
      index: 6,
      actLabel: '第陆幕',
      shichen: '戌时',
      shichenIdx: 10,
      year: '至德元载 · 马嵬驿兵变',
      location: '马嵬坡夜雨',
      shortLoc: '马嵬',
      sceneImage: './assets/ui/stage-rain.webp',
      guideMood: 'urgent',
      rumor: '马嵬泥泞没过马蹄，饥疲六军围住行辕，火把噼啪作响。',
      mood: 'rain',
      guideIntro: '夜雨马嵬坡，禁军横刀围住驿馆高呼清君侧，天子掩面望向手握兵符的你——社稷存亡与无辜挚爱，你护哪一头？',
      options: [
        {
          id: 'q6_a',
          seal: '甲',
          cue: '权略 · 断腕',
          text: '当断不断反受其乱！忍痛斩断私情稳住军心，立刻分兵北上灵武重竖大旗',
          bridge: '夜雨洗石阶，北上灵武大旗重聚唐室人心。',
          stats: [5, 10, 4, 9, 2],
          path: { court: 4, frontier: 2 },
          affinity: { wuzetian: 5, lishimin: 3, libi: 3, guoziyi: 2 }
        },
        {
          id: 'q6_b',
          seal: '乙',
          cue: '才情 · 情义',
          text: '绝不拿无辜之人顶罪！愿以自身官爵性命担保周旋，护不住便弃官同去天涯',
          bridge: '解印横剑挡回廊，漫天风雨未折弯你情义。',
          stats: [9, 1, 9, 7, 9],
          path: { poet: 4, hermit: 1 },
          affinity: { libai: 4, gongsundaniang: 5, dufu: 3, wangwei: 2 }
        },
        {
          id: 'q6_c',
          seal: '丙',
          cue: '破局 · 周全',
          text: '巧设金蝉脱壳之计平息众怒，既保全大局不断裂，也给苦命人留一线生机',
          bridge: '扁舟趁夜雾暗渡渭水，大局与生机皆护全。',
          stats: [7, 9, 8, 5, 8],
          path: { hermit: 3, court: 2 },
          affinity: { shangguanwaner: 4, wangwei: 4, libi: 3, xuanzang: 2 }
        }
      ]
    },
    {
      index: 7,
      actLabel: '第柒幕',
      shichen: '亥时',
      shichenIdx: 11,
      year: '乾元之后 · 残唐落日',
      location: '大明宫与终南山',
      shortLoc: '终南',
      sceneImage: './assets/ui/stage-dawn.webp',
      guideMood: 'calm',
      rumor: '长安重升唐旗，曲江旧亭半毁，终南山钟声穿过薄雾。',
      mood: 'dawn',
      guideIntro: '最后一更铜漏了。长安终得收复，庆功宴上新皇敬来的酒杯后却藏着猜忌——十二时辰将尽，你选哪条归途收尾？',
      options: [
        {
          id: 'q7_a',
          seal: '甲',
          cue: '胆魄 · 擎天',
          text: '留在风暴核心——要么亲自执掌乾坤重整朝纲，要么镇守绝域直到最后一刻',
          bridge: '饮尽烈酒按剑而起，终归挑起最重的担子。',
          stats: [8, 9, 4, 10, 2],
          path: { court: 3, frontier: 3 },
          affinity: { wuzetian: 3, lishimin: 3, shangguanwaner: 3, guoxin: 4, pingyang: 3 }
        },
        {
          id: 'q7_b',
          seal: '乙',
          cue: '破局 · 完人',
          text: '敞开府门卸下兵权与机心，或在山寺译经立言，做成百代留名的清醒完人',
          bridge: '卸下权柄一身清白，千秋青史自有你名姓。',
          stats: [8, 7, 7, 6, 8],
          path: { frontier: 1, hermit: 4 },
          affinity: { guoziyi: 5, xuanzang: 5, libi: 4 }
        },
        {
          id: 'q7_c',
          seal: '丙',
          cue: '洒脱 · 明月',
          text: '归隐空山或浪迹江湖，饮酒、舞剑、写尽人间悲欢，只向天地明月交卷',
          bridge: '扁舟载酒入星河，双鲤合契揭开盛唐真身。',
          stats: [8, 1, 10, 5, 10],
          path: { poet: 4, hermit: 2 },
          affinity: { wangwei: 5, libai: 4, dufu: 4, gongsundaniang: 4 }
        }
      ]
    }
  ];

  function findOption(qIndex, optId) {
    var q = QUESTIONS[qIndex];
    if (!q) return null;
    for (var i = 0; i < q.options.length; i += 1) {
      if (q.options[i].id === optId) return q.options[i];
    }
    return null;
  }

  function computeLiveState(selectedIds) {
    var rawStats = [28, 28, 28, 28, 28];
    var pathScores = { court: 1, frontier: 1, poet: 1, hermit: 1 };
    var affinityMap = {};
    var i;
    var h;
    for (i = 0; i < HEROES.length; i += 1) {
      h = HEROES[i];
      affinityMap[h.id] = 0;
    }

    for (i = 0; i < selectedIds.length; i += 1) {
      var opt = findOption(i, selectedIds[i]);
      if (!opt) continue;
      for (var s = 0; s < 5; s += 1) {
        rawStats[s] += opt.stats[s] || 0;
      }
      if (opt.path) {
        var pKeys = Object.keys(opt.path);
        for (var p = 0; p < pKeys.length; p += 1) {
          var pk = pKeys[p];
          pathScores[pk] = (pathScores[pk] || 0) + opt.path[pk];
        }
      }
      if (opt.affinity) {
        var aKeys = Object.keys(opt.affinity);
        for (var a = 0; a < aKeys.length; a += 1) {
          var ak = aKeys[a];
          affinityMap[ak] = (affinityMap[ak] || 0) + opt.affinity[ak];
        }
      }
    }

    var normStats = [];
    for (i = 0; i < 5; i += 1) {
      var v = Math.round(38 + (rawStats[i] - 28) * 1.02);
      if (v < 42) v = 42;
      if (v > 99) v = 99;
      normStats.push(v);
    }

    var totalPath = pathScores.court + pathScores.frontier + pathScores.poet + pathScores.hermit;
    var pathRatios = {
      court: Math.round((pathScores.court / totalPath) * 100),
      frontier: Math.round((pathScores.frontier / totalPath) * 100),
      poet: Math.round((pathScores.poet / totalPath) * 100),
      hermit: Math.round((pathScores.hermit / totalPath) * 100)
    };

    var leadPath = 'court';
    var pathOrder = ['court', 'frontier', 'poet', 'hermit'];
    for (i = 1; i < pathOrder.length; i += 1) {
      if (pathScores[pathOrder[i]] > pathScores[leadPath]) {
        leadPath = pathOrder[i];
      }
    }

    return {
      stats: normStats,
      rawStats: rawStats,
      pathScores: pathScores,
      pathRatios: pathRatios,
      leadPath: leadPath,
      affinityMap: affinityMap
    };
  }

  function evaluateFate(selectedIds) {
    var state = computeLiveState(selectedIds);
    var uStats = state.stats;

    var uMean = (uStats[0] + uStats[1] + uStats[2] + uStats[3] + uStats[4]) / 5;
    var uVar = 0;
    var i;
    for (i = 0; i < 5; i += 1) {
      var ud = uStats[i] - uMean;
      uVar += ud * ud;
    }
    var uStd = Math.sqrt(uVar) || 1;

    var bestHero = HEROES[0];
    var bestScore = -99999;

    for (i = 0; i < HEROES.length; i += 1) {
      var hero = HEROES[i];
      var hStats = hero.baseStats;
      var hMean = (hStats[0] + hStats[1] + hStats[2] + hStats[3] + hStats[4]) / 5;
      var hVar = 0;
      var dot = 0;
      var distSq = 0;
      for (var j = 0; j < 5; j += 1) {
        var hd = hStats[j] - hMean;
        hVar += hd * hd;
        dot += (uStats[j] - uMean) * hd;
        var diff = uStats[j] - hStats[j];
        distSq += diff * diff;
      }
      var hStd = Math.sqrt(hVar) || 1;
      var corr = dot / (uStd * hStd);
      var closeness = 1 - Math.sqrt(distSq) / 140;

      var pScore = state.pathScores[hero.path] || 0;
      var aff = state.affinityMap[hero.id] || 0;

      var total = corr * 16 + closeness * 12 + pScore * 1.35 + aff * 1.85;
      if (total > bestScore) {
        bestScore = total;
        bestHero = hero;
      }
    }

    var finalStats = [];
    for (i = 0; i < 5; i += 1) {
      var blended = Math.round(bestHero.baseStats[i] * 0.62 + uStats[i] * 0.38);
      if (blended > 99) blended = 99;
      if (blended < 52) blended = 52;
      finalStats.push(blended);
    }

    var matchPct = Math.min(98, Math.max(82, Math.round(78 + bestScore * 0.42)));

    return {
      hero: bestHero,
      pathInfo: PATHS[bestHero.path],
      stats: finalStats,
      matchPct: matchPct,
      pathRatios: state.pathRatios
    };
  }

  function getHeroById(id) {
    for (var i = 0; i < HEROES.length; i += 1) {
      if (HEROES[i].id === id) return HEROES[i];
    }
    return null;
  }

  global.DATANG_DATA = {
    STAT_LABELS: STAT_LABELS,
    PATHS: PATHS,
    HEROES: HEROES,
    QUESTIONS: QUESTIONS,
    computeLiveState: computeLiveState,
    evaluateFate: evaluateFate,
    getHeroById: getHeroById
  };
})(window);
