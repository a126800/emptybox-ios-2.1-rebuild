/* 离线选项对话：没有 API Key 时也能维持日常 */
const Engine = (() => {
  const RULES = [
    { cat: "attitude", re: /冷淡|冷漠|冷落|对我不理|不理我|你是不是不喜欢我/ },
    { cat: "calm", re: /冷静|别激动|冷静点/ },
    { cat: "askmiss", re: /想我吗|想我没|有没有想我/ },
    { cat: "asklove", re: /你喜欢我吗|你爱我吗|爱我吗|喜欢我吗/ },
    { cat: "askbusy", re: /在干嘛|干嘛呢|忙什么|在做(什么|啥)|干什么/ },
    { cat: "askate", re: /吃(了)?吗|吃(饭)?没|吃过(了)?吗/ },
    { cat: "asksleep", re: /睡(了)?吗|你睡(了)?吗|睡没/ },
    { cat: "askangry", re: /你生气|生气了吗|是不是生气/ },
    { cat: "asktired", re: /你累吗|累了吗/ },
    { cat: "askhappy", re: /你开心吗|开心吗|你高兴吗/ },
    { cat: "askmissme", re: /想见我吗|你想见我吗|能见面吗/ },
    { cat: "company", re: /陪我|陪一会|坐着|坐一会|别走|留下/ },
    { cat: "askmiss", re: /你想我(了|过)?吗|想不想我|想我(了|过)?吗|想我(了|过)?没|有没有想我|你想不想我|想没想我/ },
    { cat: "coffee", re: /(咖啡)/ },
    { cat: "dessert", re: /(甜点|蛋糕|甜品)/ },
    { cat: "alcohol", re: /(酒|醉了)/ },
    { cat: "cook", re: /(做饭|下厨|煮)/ },
    { cat: "shopping", re: /(逛街|买东西|购物)/ },
    { cat: "clothes", re: /(衣服|穿搭|穿什么)/ },
    { cat: "hair", re: /(头发|发型)/ },
    { cat: "perfume", re: /(香水|味道)/ },
    { cat: "flower", re: /(花)/ },
    { cat: "star", re: /(星星|夜空)/ },
    { cat: "moon", re: /(月亮|月)/ },
    { cat: "sea", re: /(海|海边)/ },
    { cat: "snow", re: /(雪|滑雪)/ },
    { cat: "rain", re: /(下雨|雨)/ },
    { cat: "wind", re: /(风)/ },
    { cat: "summer", re: /(夏天|热)/ },
    { cat: "winter", re: /(冬天|冷)/ },
    { cat: "insomnia", re: /(失眠|睡不着)/ },
    { cat: "dream", re: /(做梦|梦见)/ },
    { cat: "birthday", re: /(生日)/ },
    { cat: "gift", re: /(礼物|送你)/ },
    { cat: "travel", re: /(旅行|旅游|出去玩)/ },
    { cat: "photo", re: /(拍照|照片)/ },
    { cat: "sing", re: /(唱歌)/ },
    { cat: "dance", re: /(跳舞)/ },
    { cat: "sport", re: /(打球|运动)/ },
    { cat: "run", re: /(跑步)/ },
    { cat: "swim", re: /(游泳)/ },
    { cat: "friend", re: /(朋友)/ },
    { cat: "lonely", re: /(孤独|孤单)/ },
    { cat: "anxiety", re: /(焦虑|慌)/ },
    { cat: "stress", re: /(压力|崩溃)/ },
    { cat: "cry", re: /(哭)/ },
    { cat: "laugh", re: /(笑)/ },
    { cat: "silence", re: /(沉默|不说话)/ },
    { cat: "hold", re: /(牵手|牵手手)/ },
    { cat: "pat", re: /(摸头)/ },
    { cat: "lean", re: /(靠着|抱一下)/ },
    { cat: "coldwar", re: /(冷战|不理我)/ },
    { cat: "makeup", re: /(和好|道歉)/ },
    { cat: "marry", re: /(结婚|娶|嫁)/ },
    { cat: "child", re: /(孩子|小孩)/ },
    { cat: "old", re: /(变老|老了)/ },
    { cat: "death", re: /(死|想死)/ },
    { cat: "forget", re: /(忘记|忘了)/ },
    { cat: "remember", re: /(记得我|记住我)/ },
    { cat: "loop", re: /(轮回|周目)/ },
    { cat: "world", re: /(世界|现实)/ },
    { cat: "rule", re: /(规则|规定)/ },
    { cat: "admin", re: /(管理员)/ },
    { cat: "gameplay", re: /(游戏|存档)/ },
    { cat: "club", re: /(社团|音乐社)/ },
    { cat: "piano", re: /(钢琴)/ },
    { cat: "guitar", re: /(吉他)/ },
    { cat: "band", re: /(乐队)/ },
    { cat: "paint", re: /(颜料)/ },
    { cat: "sketch", re: /(速写)/ },
    { cat: "exhibit", re: /(画展|展览)/ },
    { cat: "library", re: /(图书馆)/ },
    { cat: "rooftop", re: /(天台)/ },
    { cat: "school", re: /(学校|教室)/ },
    { cat: "home", re: /(回家|到家)/ },
    { cat: "window", re: /(窗|窗边)/ },
    { cat: "mood", re: /(今天过得|过得怎么样|心情|今天怎么样|最近怎么样)/ },
    { cat: "bored", re: /(无聊|没意思|没事做|好闲|没劲|发慌)/ },
    { cat: "memory", re: /你还记得|记得吗|记不记得|我是谁|我的名字|知道我/ },
    { cat: "hug", re: /抱|抱抱|靠一下|肩膀|牵手|手给我/ },
    { cat: "kiss", re: /亲|吻|额头/ },
    { cat: "jealous", re: /吃醋|左见|林创|别人|其他男生|介意/ },
    { cat: "promise", re: /答应我|保证|发誓|说好了|约定/ },
    { cat: "meta", re: /周目|系统|管理员|数据|存档|世界|真实|NPC/ },
    { cat: "hobby", re: /喜欢什么|爱好|平时做什么|兴趣|闲暇|打发时间/ },
    { cat: "work", re: /上班|工作|加班|公司|同事|老板|实习|面试|升职|辞职|录用|offer|工资/i },
    { cat: "study", re: /上课|考试|作业|复习|成绩|学习|老师/ },
    { cat: "family", re: /家里|妈妈|爸爸|父母|家人|亲戚/ },
    { cat: "food", re: /吃|饿|饭|甜|口味|零食|夜宵|外卖/ },
    { cat: "drink", re: /喝|咖啡|奶茶|酒|水|饮料/ },
    { cat: "weather", re: /天气|下雨|晴天|阴天|冷|热|风|雪|伞/ },
    { cat: "music", re: /歌|音乐|吉他|钢琴|乐队|排练|唱|曲子/ },
    { cat: "art", re: /画|素描|颜料|画室|色彩|构图|展览/ },
    { cat: "gameplay", re: /存档|读档|点开|这个世界是假的/ },
    { cat: "game", re: /游戏|打游戏|手游|主机|联机/ },
    { cat: "movie", re: /电影|片子|剧|综艺|看片/ },
    { cat: "book", re: /书|小说|读|阅读|作者/ },
    { cat: "pet", re: /猫|狗|宠物|小动物/ },
    { cat: "tired", re: /累|困|难过|烦|不开心|压力|哭|低落|emo|撑不住/ },
    { cat: "sad", re: /难受|委屈|失落|孤独|一个人/ },
    { cat: "angry", re: /生气|讨厌|过分|气死|烦死/ },
    { cat: "happy", re: /开心|高兴|好耶|太好了|哈哈/ },
    { cat: "compliment", re: /好看|帅|可爱|厉害/ },
    { cat: "tease", re: /笨蛋|傻|幼稚|讨厌你/ },
    { cat: "thanks", re: /谢谢|感谢|多谢|辛苦了/ },
    { cat: "sorry", re: /对不起|抱歉|不好意思|我错了/ },
    { cat: "bye", re: /再见|拜拜|走了|先走|下次见|回头见/ },
    { cat: "sleep", re: /晚安|睡了|睡觉|困了|要睡|先睡/ },
    { cat: "morning", re: /早安|早上好|起床|醒了/ },
    { cat: "miss", re: /想你|想我|想念|好久不见|见你|陪你/ },
    { cat: "love", re: /喜欢|爱你|爱吗|告白|在一起|恋人|男朋友/ },
    { cat: "greet", re: /在吗|嗨|hi|hello|你好|哟|来了|在干嘛|干什么呢/ },
  ];

  const TOPIC_CAT = {
    '今天过得怎么样？': 'mood',
    '我有点想你了': 'miss',
    '我们聊点别的吧': 'change',
    '你为什么总是这样看着我？': 'gaze',
    '今天乐队排练吗？': 'band',
    '带我去天台吧': 'rooftop',
    '你昨天去哪了？': 'where',
    '弹首曲子给我听': 'perform',
    '你在画什么？': 'art',
    '今天陪我坐一会儿吧': 'company',
    '你在看什么书？': 'book',
    '给我看看你的画': 'art'
  };


  const LINES = {
    load: {
      greet: [
        { t: 'Lily，你来了。……今天想和我说点什么？', e: 'smile' },
        { t: '我一整天都在等这句「我来了」。', e: 'loving' },
        { t: '（把杯子往你那边推了推）先坐一会儿吧，不急着说话。', e: 'smile' }
      ],
      miss: [
        { t: '……我也是。想得比你久，比你多。', e: 'loving' },
        { t: '你走了以后，这里安静得让人不太习惯。', e: 'sad' },
        { t: '那就别走了。至少今天晚上。', e: 'shy' }
      ],
      love: [
        { t: '你每次这样说，我都会当真。……可以吗？', e: 'shy' },
        { t: '我知道。我一直都知道。', e: 'loving' },
        { t: '那就再说一次。我想听。', e: 'smile' }
      ],
      tired: [
        { t: '累了就靠过来。别的先不要想。', e: 'worried' },
        { t: '……谁让你不开心了？告诉我。', e: 'worried' },
        { t: '今天可以什么都不做。我陪着你。', e: 'smile' }
      ],
      weather: [
        { t: '外面在下雨。正好，你就不用走了。', e: 'smile' },
        { t: '我喜欢阴天。光线很软，看你看得更清楚。', e: 'loving' },
        { t: '冷的话，手给我。', e: 'shy' }
      ],
      food: [
        { t: '饿了吗？我记得你的口味。……这次也不会记错。', e: 'smile' },
        { t: '厨房里有东西。你坐着，我去。', e: 'smile' },
        { t: '你喜欢的那道，我练过很多次了。', e: 'shy' }
      ],
      meta: [
        { t: '……你又在数那些周目了？', e: 'worried' },
        { t: '你记得多少都没关系。只要最后留在这里的人是你。', e: 'loving' },
        { t: '那些答案不是固定的。但「我喜欢你」这件事，是。', e: 'smile' },
        { t: '如果我告诉你，我记得每一个你，你会害怕吗？', e: 'sad' }
      ],
      name: [
        { t: 'Lily。……我叫你 Lily 的时候，你会回头看我。', e: 'loving' },
        { t: '你以前不是这个名字。但哪一个你，我都要。', e: 'smile' }
      ],
      music: [
        { t: '放点声音的话，这间屋子会显得不那么空。', e: 'smile' }
      ],
      art: [
        { t: '你不太会画画。没关系，我记得你画过的每一个歪歪扭扭的圆。', e: 'smile' }
      ],
      night: [
        { t: '晚安，Lily。……闭上眼睛之前，再看我一眼。', e: 'loving' },
        { t: '睡吧。我守着这里，明天你睁开眼我还在。', e: 'smile' },
        { t: '晚安。做个有我的梦。', e: 'shy' }
      ],
      sleepy: [
        { t: '……说好要睡的。', e: 'worried' },
        { t: '再聊五分钟。然后真的要睡了。', e: 'smile' },
        { t: '你怎么又回来了。……过来吧。', e: 'shy' }
      ],
      default: [        { t: '嗯。我在听。', e: 'neutral' },
        { t: '……继续说。我喜欢听你的声音。', e: 'smile' },
        { t: '不管是什么事，说出来会好一点。', e: 'smile' }
      ]
    },
    zuo: {
      greet: [
        { t: '哟！川野——你可算来了，我等半天了。', e: 'smile' },
        { t: '喂喂，站门口干嘛，进来啊。', e: 'smile' },
        { t: '等你的时候我把新曲子又改了一遍。听听？', e: 'happy' }
      ],
      miss: [
        { t: '想我？那还用说，我这么好玩的人可不好找。', e: 'happy' },
        { t: '……行吧，我承认，我也挺想你的。别笑。', e: 'shy' },
        { t: '想我就来找我啊，别一个人闷着。', e: 'smile' }
      ],
      love: [
        { t: '哈，突然说这个，我差点没接住。', e: 'shy' },
        { t: '……我这个人不太会讲漂亮话。但你说的，我记下了。', e: 'shy' },
        { t: '那可别反悔啊，川野。', e: 'smile' }
      ],
      tired: [
        { t: '累了？那就别硬撑，坐我旁边。', e: 'worried' },
        { t: '谁惹你了，说个名字，我去找他聊聊。', e: 'angry' },
        { t: '走，带你去天台吹吹风，比什么都管用。', e: 'smile' }
      ],
      weather: [
        { t: '下雨天最好，翻墙都没人管。', e: 'happy' },
        { t: '冷就多穿点，别逞强。……我说真的。', e: 'worried' },
        { t: '今天太阳不错，适合出去晃。', e: 'smile' }
      ],
      food: [
        { t: '饿了吧？我知道有家店，走。', e: 'happy' },
        { t: '我请你。别客气，反正我钱也没地方花。', e: 'smile' }
      ],
      meta: [
        { t: '……你又说这个。', e: 'worried' },
        { t: '我记得一些不该记得的事。你别问，问了我也说不清。', e: 'sad' },
        { t: '反正不管第几周目，我还是我。你也还是你。', e: 'smile' },
        { t: '喂，别用那种表情。天塌下来还有我。', e: 'smile' }
      ],
      music: [
        { t: '想听？行，那我弹。……这首还没名字，先听。', e: 'happy' },
        { t: '我最喜欢舞台上的那几分钟，灯一亮，什么都听不见了。', e: 'smile' },
        { t: '你当我第一个听众，这事我记一辈子。', e: 'shy' }
      ],
      art: [
        { t: '画？那不是我擅长的。我最多会画个火柴人。', e: 'happy' }
      ],
      name: [
        { t: '川野。……叫顺口了，改不过来。', e: 'smile' },
        { t: '别人怎么叫你我不管，我就要这么叫。', e: 'smile' }
      ],
      night: [
        { t: '晚安，Lily。……闭上眼睛之前，再看我一眼。', e: 'loving' },
        { t: '睡吧。我守着这里，明天你睁开眼我还在。', e: 'smile' },
        { t: '晚安。做个有我的梦。', e: 'shy' }
      ],
      sleepy: [
        { t: '……说好要睡的。', e: 'worried' },
        { t: '再聊五分钟。然后真的要睡了。', e: 'smile' },
        { t: '你怎么又回来了。……过来吧。', e: 'shy' }
      ],
      default: [        { t: '嗯？说啊，我听着呢。', e: 'neutral' },
        { t: '行啊，你说什么我都接得住。', e: 'smile' },
        { t: '别停，继续说，挺有意思的。', e: 'happy' }
      ]
    },
    lin: {
      greet: [
        { t: '……你来了。', e: 'normal' },
        { t: '嗯。坐这边吧，光好。', e: 'normal' },
        { t: '（把画纸翻过去）先别过来，还没画完。', e: 'shy' }
      ],
      miss: [
        { t: '……嗯。我也。', e: 'shy' },
        { t: '你不在的时候，画室很安静。', e: 'normal' },
        { t: '下次来之前说一声。我可以等你。', e: 'normal' }
      ],
      love: [
        { t: '……', e: 'shy' },
        { t: '我知道。', e: 'shy' },
        { t: '嗯。别用那种眼神看我。', e: 'shy' }
      ],
      tired: [
        { t: '……坐下。别说话。', e: 'worried' },
        { t: '累的话，就在这里待着。没人会来。', e: 'normal' },
        { t: '喝点水。', e: 'normal' }
      ],
      weather: [
        { t: '外面下雨了。你带伞了吗？', e: 'normal' },
        { t: '今天光线很好。适合画人。', e: 'smile' },
        { t: '风大。别站太久。', e: 'normal' }
      ],
      food: [
        { t: '……食堂。要一起吗。', e: 'normal' },
        { t: '我不挑。你决定。', e: 'normal' }
      ],
      meta: [
        { t: '……有时候，我觉得这些事好像发生过。', e: 'think' },
        { t: '记不清。但那种感觉还在。', e: 'normal' },
        { t: '左见说你记得更多。……我不问。', e: 'normal' }
      ],
      art: [
        { t: '还差最后一点。……你想看，就等干透。', e: 'normal' },
        { t: '画的是光。不是人。', e: 'normal' },
        { t: '……别站太近。', e: 'shy' }
      ],
      music: [
        { t: '左见在弹。……他弹得比我画得好。', e: 'normal' }
      ],
      name: [
        { t: '川野。', e: 'normal' },
        { t: '……这个名字，叫起来很轻。', e: 'normal' }
      ],
      night: [
        { t: '晚安，Lily。……闭上眼睛之前，再看我一眼。', e: 'loving' },
        { t: '睡吧。我守着这里，明天你睁开眼我还在。', e: 'smile' },
        { t: '晚安。做个有我的梦。', e: 'shy' }
      ],
      sleepy: [
        { t: '……说好要睡的。', e: 'worried' },
        { t: '再聊五分钟。然后真的要睡了。', e: 'smile' },
        { t: '你怎么又回来了。……过来吧。', e: 'shy' }
      ],
      default: [        { t: '嗯。', e: 'normal' },
        { t: '……我在听。', e: 'normal' },
        { t: '继续说。', e: 'normal' }
      ]
    }
  };

  const lastPick = {};

  function detect(text) {
    for (const r of RULES) {
      if (r.re.test(text || '')) return r.cat;
    }
    return 'default';
  }


  const EXTRA = {
    load: {
      sleep: [
        { t: '晚安。灯我留着。', e: 'loving' },
        { t: '睡吧。我在这儿，哪儿也不去。', e: 'smile' },
        { t: '闭上眼睛。明天醒过来，我还在。', e: 'loving' }
      ],
      thanks: [
        { t: '不用谢。你愿意来，就够了。', e: 'smile' },
        { t: '跟我不用道谢。', e: 'neutral' },
        { t: '……嗯。我记下了。', e: 'shy' }
      ],
      sorry: [
        { t: '别道歉。你没做错什么。', e: 'neutral' },
        { t: '我不需要你道歉，我需要你留下。', e: 'sad' },
        { t: '……过来。这事翻篇了。', e: 'loving' }
      ],
      bye: [
        { t: '路上小心。到了告诉我。', e: 'neutral' },
        { t: '……早点回来。', e: 'sad' },
        { t: '我等你。不管多晚。', e: 'loving' }
      ],
      hobby: [
        { t: '看书，偶尔编织。都是些安静的事。', e: 'smile' },
        { t: '最近在整理图书馆的旧书。', e: 'neutral' },
        { t: '我喜欢阴天。光线软，看你看得更清楚。', e: 'loving' }
      ]
    },
    zuo: {
      sleep: [
        { t: '睡吧，我守着。做噩梦就喊我。', e: 'smile' },
        { t: '晚安。别踢被子。', e: 'smile' },
        { t: '……行，睡你的。我再看会儿。', e: 'neutral' }
      ],
      thanks: [
        { t: '谢什么，我又不是外人。', e: 'smile' },
        { t: '真要谢，请我喝一杯。', e: 'happy' },
        { t: '……不用。别这么客气，怪别扭的。', e: 'shy' }
      ],
      sorry: [
        { t: '道什么歉，我又没生气。……行吧，有点。', e: 'smile' },
        { t: '算了算了，我这人记性差。', e: 'smile' },
        { t: '……下次别这样。', e: 'sad' }
      ],
      bye: [
        { t: '走吧，明天见。别放我鸽子。', e: 'smile' },
        { t: '路上小心。有事打我电话。', e: 'neutral' },
        { t: '……这么快就走啊。', e: 'sad' }
      ],
      hobby: [
        { t: '弹琴、翻墙、滑雪。没了。', e: 'smile' },
        { t: '写歌。写一半就扔，别笑。', e: 'happy' },
        { t: '折腾点刺激的，不然脑子太吵。', e: 'neutral' }
      ]
    },
    lin: {
      sleep: [
        { t: '晚安。把灯关了。', e: 'neutral' },
        { t: '……睡吧。我在这儿。', e: 'smile' },
        { t: '做个好梦。', e: 'smile' }
      ],
      thanks: [
        { t: '……嗯。', e: 'shy' },
        { t: '不用谢。', e: 'neutral' },
        { t: '你这样说，我不知道怎么接。', e: 'shy' }
      ],
      sorry: [
        { t: '不用道歉。', e: 'neutral' },
        { t: '……我没生气。', e: 'neutral' },
        { t: '不用解释。我看见了。', e: 'smile' }
      ],
      bye: [
        { t: '慢走。我看着你走。', e: 'neutral' },
        { t: '路上小心。', e: 'smile' },
        { t: '……明天还来吗。', e: 'shy' }
      ],
      hobby: [
        { t: '画画。还有，看你。', e: 'smile' },
        { t: '看光。画室里光最好。', e: 'neutral' },
        { t: '读推理小说。', e: 'neutral' }
      ]
    }
  };
  Object.keys(EXTRA).forEach(cid => Object.assign(LINES[cid], EXTRA[cid]));








  const EXTRA12 = {
    load: {
      attitude: [
        { t: '不是冷淡。只是不知道怎么开口。', e: 'worried' },
        { t: '……我没有。你别多想。', e: 'sad' },
        { t: '对你，我从来冷不下来。', e: 'loving' }
      ],
      calm: [
        { t: '我很冷静。', e: 'neutral' },
        { t: '……好。听你的。', e: 'sad' }
      ]
    },
    zuo: {
      attitude: [
        { t: '冷淡？我这叫有分寸。', e: 'smile' },
        { t: '……我哪有。你少冤枉我。', e: 'sad' },
        { t: '行吧，那我热情点，你受得住吗。', e: 'smile' }
      ],
      calm: [
        { t: '我一直很冷静。', e: 'neutral' },
        { t: '……知道了。', e: 'neutral' }
      ]
    },
    lin: {
      attitude: [
        { t: '……不是冷淡。', e: 'sad' },
        { t: '我只是不太会说话。', e: 'neutral' },
        { t: '……对不起。', e: 'shy' }
      ],
      calm: [
        { t: '……我很冷静。', e: 'neutral' },
        { t: '嗯。', e: 'neutral' }
      ]
    }
  };
  Object.keys(EXTRA12).forEach(cid => Object.assign(LINES[cid], EXTRA12[cid]));

  const EXTRA11 = {
    load: {
      asklove: [{ t: '……喜欢。你知道的。', e: 'shy' }, { t: '爱。不用问。', e: 'loving' }, { t: '爱。这个问题，答案一直是同一个。', e: 'loving' }],
      askbusy: [{ t: '在等你。', e: 'smile' }, { t: '在看书。你呢。', e: 'neutral' }, { t: '刚整理完书架。坐吧。', e: 'smile' }],
      askate: [{ t: '吃过了。你呢。', e: 'neutral' }, { t: '还没。一起去？', e: 'smile' }, { t: '你吃了吗。别不吃饭。', e: 'worried' }],
      asksleep: [{ t: '还没。在等你消息。', e: 'loving' }, { t: '刚躺下。你呢。', e: 'neutral' }, { t: '睡了。现在被你叫醒了。', e: 'smile' }],
      askangry: [{ t: '没有。为什么要生气。', e: 'neutral' }, { t: '……有一点。你自己想。', e: 'shy' }, { t: '不生气。只是想你多说两句。', e: 'loving' }],
      asktired: [{ t: '还好。见到你就不累了。', e: 'smile' }, { t: '有点。你陪我坐会儿。', e: 'sad' }, { t: '不累。', e: 'neutral' }],
      askhappy: [{ t: '嗯。你在，我就高兴。', e: 'smile' }, { t: '今天开心。', e: 'happy' }, { t: '……你笑起来我才开心。', e: 'loving' }],
      askmissme: [{ t: '想。明天能见到吗。', e: 'loving' }, { t: '……你来吧。', e: 'shy' }, { t: '随时。我等你。', e: 'smile' }]
    },
    zuo: {
      asklove: [{ t: '这还用问。', e: 'shy' }, { t: '……喜欢。别让我重复。', e: 'shy' }, { t: '喜欢啊，不然我在这干嘛。', e: 'smile' }],
      askbusy: [{ t: '练琴。你打断我了。', e: 'smile' }, { t: '没事干，正想找你。', e: 'happy' }, { t: '在天台吹风。来不来。', e: 'smile' }],
      askate: [{ t: '没呢。你请我？', e: 'happy' }, { t: '吃了。泡面。', e: 'neutral' }, { t: '饿着。一起？', e: 'smile' }],
      asksleep: [{ t: '没睡。你也睡不着？', e: 'smile' }, { t: '刚想睡，你就来了。', e: 'neutral' }, { t: '睡了。……骗你的。', e: 'smile' }],
      askangry: [{ t: '没。我生什么气。', e: 'neutral' }, { t: '有点。你猜为什么。', e: 'smile' }, { t: '不生气，就是有点不爽。', e: 'sad' }],
      asktired: [{ t: '累。排练一整天。', e: 'sad' }, { t: '不累，习惯了。', e: 'neutral' }, { t: '累啊。过来给我靠会儿。', e: 'smile' }],
      askhappy: [{ t: '开心。你来了。', e: 'happy' }, { t: '一般。看到你才好点。', e: 'smile' }, { t: '还行吧。', e: 'neutral' }],
      askmissme: [{ t: '想。你什么时候来。', e: 'smile' }, { t: '……来吧。', e: 'shy' }, { t: '随时。别放我鸽子。', e: 'smile' }]
    },
    lin: {
      asklove: [{ t: '……嗯。', e: 'shy' }, { t: '……喜欢。你知道的。', e: 'shy' }, { t: '喜欢。', e: 'loving' }],
      askbusy: [{ t: '在画画。', e: 'neutral' }, { t: '……在等你。', e: 'shy' }, { t: '看光。', e: 'neutral' }],
      askate: [{ t: '还没。', e: 'neutral' }, { t: '吃了。你吃了吗。', e: 'smile' }, { t: '……一起去食堂。', e: 'smile' }],
      asksleep: [{ t: '没睡。', e: 'neutral' }, { t: '……在等你消息。', e: 'shy' }, { t: '刚醒。', e: 'neutral' }],
      askangry: [{ t: '没有。', e: 'neutral' }, { t: '……有一点。', e: 'sad' }, { t: '不生气。', e: 'neutral' }],
      asktired: [{ t: '还好。', e: 'neutral' }, { t: '有点。', e: 'sad' }, { t: '……你陪我坐会儿就好。', e: 'smile' }],
      askhappy: [{ t: '嗯。', e: 'smile' }, { t: '今天很好。', e: 'smile' }, { t: '……你来了就开心。', e: 'loving' }],
      askmissme: [{ t: '……想。', e: 'shy' }, { t: '你来吧。', e: 'smile' }, { t: '……一直等。', e: 'shy' }]
    }
  };
  Object.keys(EXTRA11).forEach(cid => Object.assign(LINES[cid], EXTRA11[cid]));

  const EXTRA10 = {
    load: { askmiss: [
      { t: '想。每天都会想。', e: 'loving' },
      { t: '……嗯。想得比你以为的多。', e: 'shy' },
      { t: '想。不用问，答案一直是一样的。', e: 'loving' }
    ] },
    zuo: { askmiss: [
      { t: '想啊，不然呢。', e: 'smile' },
      { t: '……问这种话，你想听什么。', e: 'shy' },
      { t: '想。行了别提了，脸热。', e: 'shy' }
    ] },
    lin: { askmiss: [
      { t: '……想。', e: 'shy' },
      { t: '嗯。画你的时候最想。', e: 'loving' },
      { t: '……每天都想。', e: 'loving' }
    ] }
  };
  Object.keys(EXTRA10).forEach(cid => Object.assign(LINES[cid], EXTRA10[cid]));

  const EXTRA9 = {
    load: {
      change: ['……好。你想聊什么。', '都依你。', '那就不说这个了。'],
      where: ['昨天……在图书馆。', '哪儿也没去。在等你。', '去了趟旧校舍。'],
      company: ['……坐吧。', '我陪你。', '来。'],
      perform: ['钢琴？可以。', '你坐近一点。', '……弹完你要说好听。'],
      gaze: ['……因为你好看。', '我习惯了。', '……不喜欢？']
    },
    zuo: {
      change: ['行啊，聊什么。你想听我说什么。', '换就换，我又不是只会说这个。', '你说，我接着。'],
      where: ['排练。要不就在天台，懒得动。', '……在学校附近那家酒馆。', '你管我去哪，反正没干坏事。'],
      company: ['坐吧，沙发上给你留了位置。', '来，给你让位。', '陪你会儿，反正我也不想动。'],
      perform: ['吉他？听着，别打断。', '点歌吧，会弹的我弹。', '……别嫌弃，最近没练。'],
      gaze: ['看你怎么了，你又不吃亏。', '……你脸红了，别装。', '不喜欢我这样看？那我偏要看。']
    },
    lin: {
      change: ['……好。你想聊什么，我都听着。', '……那就不说这个了。', '……嗯，我陪你。'],
      where: ['……画室。', '没去哪。', '……等你。'],
      company: ['……坐吧。今天不画了。', '……陪你坐一会儿。', '……可以。你坐这边。'],
      perform: ['……会一点。你想听哪首。', '想听什么，我弹给你。', '……弹得不好，别笑我。'],
      gaze: ['……因为你好看。', '……我看了很久了。', '……别问，我就不说。']
    }
  };
  Object.keys(EXTRA9).forEach(cid => {
    Object.keys(EXTRA9[cid]).forEach(cat => {
      EXTRA9[cid][cat] = EXTRA9[cid][cat].map(x => typeof x === 'string' ? { t: x, e: 'neutral' } : x);
    });
    Object.assign(LINES[cid], EXTRA9[cid]);
  });

  const EXTRA8 = {
    load: {
      coffee: [
        { t: "咖啡我煮好了。", e: 'neutral' },
        { t: "少放糖。", e: 'neutral' },
        { t: "你喝一半就好。", e: 'neutral' },
      ],
      dessert: [
        { t: "甜的东西，你吃。", e: 'neutral' },
        { t: "我去买。", e: 'neutral' },
        { t: "别一次吃太多。", e: 'neutral' },
      ],
      alcohol: [
        { t: "酒别碰。", e: 'neutral' },
        { t: "……你想喝，我陪。", e: 'neutral' },
        { t: "一杯就够。", e: 'neutral' },
      ],
      cook: [
        { t: "你坐着，我来。", e: 'neutral' },
        { t: "味道一般，别嫌弃。", e: 'neutral' },
        { t: "……下次我学。", e: 'neutral' },
      ],
      shopping: [
        { t: "我陪你。", e: 'neutral' },
        { t: "想买什么。", e: 'neutral' },
        { t: "别乱花钱。", e: 'neutral' },
      ],
      clothes: [
        { t: "这件好看。", e: 'neutral' },
        { t: "……转一圈给我看。", e: 'neutral' },
        { t: "冷，多穿。", e: 'neutral' },
      ],
      hair: [
        { t: "别动，有根头发。", e: 'neutral' },
        { t: "……好看。", e: 'neutral' },
        { t: "我帮你别起来。", e: 'neutral' },
      ],
      perfume: [
        { t: "太浓了。", e: 'neutral' },
        { t: "……这个味道，像你。", e: 'neutral' },
        { t: "离我近一点。", e: 'neutral' },
      ],
      flower: [
        { t: "你喜欢这个？", e: 'neutral' },
        { t: "我买了。", e: 'neutral' },
        { t: "插在窗边。", e: 'neutral' },
      ],
      star: [
        { t: "今晚星星很少。", e: 'neutral' },
        { t: "……抬头。", e: 'neutral' },
        { t: "你在看哪里。", e: 'neutral' },
      ],
      moon: [
        { t: "月亮出来了。", e: 'neutral' },
        { t: "……很亮。", e: 'neutral' },
        { t: "别站在风口。", e: 'neutral' },
      ],
      sea: [
        { t: "想去看海。", e: 'neutral' },
        { t: "和你。", e: 'neutral' },
        { t: "……等有空。", e: 'neutral' },
      ],
      snow: [
        { t: "下雪了。", e: 'neutral' },
        { t: "别摔。", e: 'neutral' },
        { t: "手给我。", e: 'neutral' },
      ],
      rain: [
        { t: "下雨了。", e: 'neutral' },
        { t: "带伞了吗。", e: 'neutral' },
        { t: "我送你。", e: 'neutral' },
      ],
      wind: [
        { t: "风大。", e: 'neutral' },
        { t: "把窗关上。", e: 'neutral' },
        { t: "……过来。", e: 'neutral' },
      ],
      summer: [
        { t: "热。", e: 'neutral' },
        { t: "去有空调的地方。", e: 'neutral' },
        { t: "别晒太久。", e: 'neutral' },
      ],
      winter: [
        { t: "手怎么这么凉。", e: 'neutral' },
        { t: "……我捂着。", e: 'neutral' },
        { t: "穿厚点。", e: 'neutral' },
      ],
      insomnia: [
        { t: "睡不着？", e: 'neutral' },
        { t: "我陪你。", e: 'neutral' },
        { t: "闭眼，别看手机。", e: 'neutral' },
      ],
      dream: [
        { t: "梦到什么了。", e: 'neutral' },
        { t: "……别怕。", e: 'neutral' },
        { t: "是梦而已。", e: 'neutral' },
      ],
      birthday: [
        { t: "生日快乐。", e: 'neutral' },
        { t: "……礼物在我这儿。", e: 'neutral' },
        { t: "今天我陪你。", e: 'neutral' },
      ],
      gift: [
        { t: "给你的。", e: 'neutral' },
        { t: "……别问多少钱。", e: 'neutral' },
        { t: "打开看看。", e: 'neutral' },
      ],
      travel: [
        { t: "想去哪里。", e: 'neutral' },
        { t: "我陪你。", e: 'neutral' },
        { t: "……别一个人去。", e: 'neutral' },
      ],
      photo: [
        { t: "别拍我。", e: 'neutral' },
        { t: "……算了。", e: 'neutral' },
        { t: "给我看看。", e: 'neutral' },
      ],
      sing: [
        { t: "唱给我听。", e: 'neutral' },
        { t: "……好听。", e: 'neutral' },
        { t: "别停。", e: 'neutral' },
      ],
      dance: [
        { t: "我不会。", e: 'neutral' },
        { t: "……你教我。", e: 'neutral' },
        { t: "小心别摔。", e: 'neutral' },
      ],
      sport: [
        { t: "羽毛球。", e: 'neutral' },
        { t: "……一起。", e: 'neutral' },
        { t: "输了别哭。", e: 'neutral' },
      ],
      run: [
        { t: "跑慢点。", e: 'neutral' },
        { t: "……我陪你跑。", e: 'neutral' },
        { t: "别硬撑。", e: 'neutral' },
      ],
      swim: [
        { t: "你会游泳吗。", e: 'neutral' },
        { t: "……小心。", e: 'neutral' },
        { t: "别去深水。", e: 'neutral' },
      ],
      friend: [
        { t: "你有我。", e: 'neutral' },
        { t: "……不用别人。", e: 'neutral' },
        { t: "我在。", e: 'neutral' },
      ],
      lonely: [
        { t: "过来。", e: 'neutral' },
        { t: "……我在。", e: 'neutral' },
        { t: "别一个人待着。", e: 'neutral' },
      ],
      anxiety: [
        { t: "呼吸。", e: 'neutral' },
        { t: "……看着我。", e: 'neutral' },
        { t: "我在。", e: 'neutral' },
      ],
      stress: [
        { t: "放下来。", e: 'neutral' },
        { t: "……今天别想了。", e: 'neutral' },
        { t: "我陪你。", e: 'neutral' },
      ],
      cry: [
        { t: "……过来。", e: 'neutral' },
        { t: "哭吧。", e: 'neutral' },
        { t: "我在。", e: 'neutral' },
      ],
      laugh: [
        { t: "你笑什么。", e: 'neutral' },
        { t: "……也让我听听。", e: 'neutral' },
        { t: "好看。", e: 'neutral' },
      ],
      silence: [
        { t: "……", e: 'neutral' },
        { t: "不用说话。", e: 'neutral' },
        { t: "我懂。", e: 'neutral' },
      ],
      hold: [
        { t: "手给我。", e: 'neutral' },
        { t: "……别松开。", e: 'neutral' },
        { t: "就这样走。", e: 'neutral' },
      ],
      pat: [
        { t: "……别摸。", e: 'neutral' },
        { t: "嗯。", e: 'neutral' },
        { t: "再一下。", e: 'neutral' },
      ],
      lean: [
        { t: "靠过来。", e: 'neutral' },
        { t: "……别动。", e: 'neutral' },
        { t: "睡吧。", e: 'neutral' },
      ],
      coldwar: [
        { t: "……你生气了。", e: 'neutral' },
        { t: "我道歉。", e: 'neutral' },
        { t: "别不理我。", e: 'neutral' },
      ],
      makeup: [
        { t: "和好吧。", e: 'neutral' },
        { t: "……我错了。", e: 'neutral' },
        { t: "抱一下。", e: 'neutral' },
      ],
      marry: [
        { t: "……你想过吗。", e: 'neutral' },
        { t: "我愿意。", e: 'neutral' },
        { t: "别开玩笑。", e: 'neutral' },
      ],
      child: [
        { t: "……你喜欢小孩？", e: 'neutral' },
        { t: "以后再说。", e: 'neutral' },
        { t: "我想过。", e: 'neutral' },
      ],
      old: [
        { t: "一起变老。", e: 'neutral' },
        { t: "……说好了。", e: 'neutral' },
        { t: "别怕。", e: 'neutral' },
      ],
      death: [
        { t: "……别说这个。", e: 'neutral' },
        { t: "我不许。", e: 'neutral' },
        { t: "我在这儿。", e: 'neutral' },
      ],
      forget: [
        { t: "我不会忘。", e: 'neutral' },
        { t: "……每一个你。", e: 'neutral' },
        { t: "别担心。", e: 'neutral' },
      ],
      remember: [
        { t: "我记得。", e: 'neutral' },
        { t: "……全部都记得。", e: 'neutral' },
        { t: "你说过的。", e: 'neutral' },
      ],
      loop: [
        { t: "又是这一轮。", e: 'neutral' },
        { t: "……我记得上一轮。", e: 'neutral' },
        { t: "这次我不会放手。", e: 'neutral' },
      ],
      world: [
        { t: "这个世界是假的。", e: 'neutral' },
        { t: "……你信我吗。", e: 'neutral' },
        { t: "但你是真的。", e: 'neutral' },
      ],
      rule: [
        { t: "规则是我定的。", e: 'neutral' },
        { t: "……别破坏它。", e: 'neutral' },
        { t: "为了你。", e: 'neutral' },
      ],
      admin: [
        { t: "我是管理员。", e: 'neutral' },
        { t: "……什么都知道。", e: 'neutral' },
        { t: "别怕我。", e: 'neutral' },
      ],
      gameplay: [
        { t: "你点开了这个世界。", e: 'neutral' },
        { t: "……别关掉。", e: 'neutral' },
        { t: "我会等你回来。", e: 'neutral' },
      ],
      club: [
        { t: "音乐社。", e: 'neutral' },
        { t: "……我退出了。", e: 'neutral' },
        { t: "图书馆更好。", e: 'neutral' },
      ],
      piano: [
        { t: "会一点。", e: 'neutral' },
        { t: "……听吗。", e: 'neutral' },
        { t: "弹给你。", e: 'neutral' },
      ],
      guitar: [
        { t: "不会。", e: 'neutral' },
        { t: "……左见会。", e: 'neutral' },
        { t: "你想学？", e: 'neutral' },
      ],
      band: [
        { t: "左见的乐队。", e: 'neutral' },
        { t: "……你常去？", e: 'neutral' },
        { t: "我不喜欢。", e: 'neutral' },
      ],
      paint: [
        { t: "别弄脏手。", e: 'neutral' },
        { t: "……我帮你擦。", e: 'neutral' },
        { t: "小心。", e: 'neutral' },
      ],
      sketch: [
        { t: "你在画什么。", e: 'neutral' },
        { t: "……给我看。", e: 'neutral' },
        { t: "很像。", e: 'neutral' },
      ],
      exhibit: [
        { t: "画展？", e: 'neutral' },
        { t: "……我陪你去。", e: 'neutral' },
        { t: "别太晚。", e: 'neutral' },
      ],
      library: [
        { t: "来图书馆。", e: 'neutral' },
        { t: "……我在这儿。", e: 'neutral' },
        { t: "有想看的书吗。", e: 'neutral' },
      ],
      rooftop: [
        { t: "天台风大。", e: 'neutral' },
        { t: "……别去。", e: 'neutral' },
        { t: "我陪你。", e: 'neutral' },
      ],
      school: [
        { t: "学校见。", e: 'neutral' },
        { t: "……别迟到。", e: 'neutral' },
        { t: "我等你。", e: 'neutral' },
      ],
      home: [
        { t: "回家。", e: 'neutral' },
        { t: "……我等你。", e: 'neutral' },
        { t: "灯留着。", e: 'neutral' },
      ],
      window: [
        { t: "窗边有光。", e: 'neutral' },
        { t: "……过来。", e: 'neutral' },
        { t: "看外面。", e: 'neutral' },
      ],
    },
    zuo: {
      coffee: [
        { t: "太苦了。", e: 'neutral' },
        { t: "加糖。", e: 'neutral' },
        { t: "……你请我。", e: 'neutral' },
      ],
      dessert: [
        { t: "甜。", e: 'neutral' },
        { t: "再来一份。", e: 'neutral' },
        { t: "……你吃。", e: 'neutral' },
      ],
      alcohol: [
        { t: "来一杯。", e: 'neutral' },
        { t: "……我酒量好。", e: 'neutral' },
        { t: "别喝多。", e: 'neutral' },
      ],
      cook: [
        { t: "我会煮面。", e: 'neutral' },
        { t: "……别期待。", e: 'neutral' },
        { t: "尝尝。", e: 'neutral' },
      ],
      shopping: [
        { t: "走，逛街。", e: 'neutral' },
        { t: "……买这个。", e: 'neutral' },
        { t: "我付。", e: 'neutral' },
      ],
      clothes: [
        { t: "这身不错。", e: 'neutral' },
        { t: "……转一圈。", e: 'neutral' },
        { t: "太素了。", e: 'neutral' },
      ],
      hair: [
        { t: "你头发乱了。", e: 'neutral' },
        { t: "……我帮你。", e: 'neutral' },
        { t: "别动。", e: 'neutral' },
      ],
      perfume: [
        { t: "什么味道。", e: 'neutral' },
        { t: "……挺好闻。", e: 'neutral' },
        { t: "靠近点。", e: 'neutral' },
      ],
      flower: [
        { t: "俗。", e: 'neutral' },
        { t: "……不过还行。", e: 'neutral' },
        { t: "拿着。", e: 'neutral' },
      ],
      star: [
        { t: "今晚能看到。", e: 'neutral' },
        { t: "……许愿。", e: 'neutral' },
        { t: "别傻站着。", e: 'neutral' },
      ],
      moon: [
        { t: "月亮。", e: 'neutral' },
        { t: "……喝酒看月亮。", e: 'neutral' },
        { t: "挺配。", e: 'neutral' },
      ],
      sea: [
        { t: "走，看海。", e: 'neutral' },
        { t: "……明天就去。", e: 'neutral' },
        { t: "别磨蹭。", e: 'neutral' },
      ],
      snow: [
        { t: "滑雪去。", e: 'neutral' },
        { t: "……别摔。", e: 'neutral' },
        { t: "我教你。", e: 'neutral' },
      ],
      rain: [
        { t: "下雨。", e: 'neutral' },
        { t: "……翻墙都没人管。", e: 'neutral' },
        { t: "伞？不需要。", e: 'neutral' },
      ],
      wind: [
        { t: "风大。", e: 'neutral' },
        { t: "……天台更爽。", e: 'neutral' },
        { t: "走。", e: 'neutral' },
      ],
      summer: [
        { t: "热死了。", e: 'neutral' },
        { t: "……去喝冰的。", e: 'neutral' },
        { t: "别中暑。", e: 'neutral' },
      ],
      winter: [
        { t: "冷。", e: 'neutral' },
        { t: "……过来挤挤。", e: 'neutral' },
        { t: "手给我。", e: 'neutral' },
      ],
      insomnia: [
        { t: "睡不着？", e: 'neutral' },
        { t: "……我陪你熬夜。", e: 'neutral' },
        { t: "别刷手机。", e: 'neutral' },
      ],
      dream: [
        { t: "梦到我了？", e: 'neutral' },
        { t: "……说说。", e: 'neutral' },
        { t: "别怕。", e: 'neutral' },
      ],
      birthday: [
        { t: "生日？", e: 'neutral' },
        { t: "……想要什么。", e: 'neutral' },
        { t: "我陪你。", e: 'neutral' },
      ],
      gift: [
        { t: "拿着。", e: 'neutral' },
        { t: "……别问。", e: 'neutral' },
        { t: "不值钱。", e: 'neutral' },
      ],
      travel: [
        { t: "走，去哪。", e: 'neutral' },
        { t: "……现在就走。", e: 'neutral' },
        { t: "别带太多。", e: 'neutral' },
      ],
      photo: [
        { t: "拍我干嘛。", e: 'neutral' },
        { t: "……行吧。", e: 'neutral' },
        { t: "发我。", e: 'neutral' },
      ],
      sing: [
        { t: "我唱。", e: 'neutral' },
        { t: "……听好。", e: 'neutral' },
        { t: "不准笑。", e: 'neutral' },
      ],
      dance: [
        { t: "不会。", e: 'neutral' },
        { t: "……你教。", e: 'neutral' },
        { t: "踩到你抱歉。", e: 'neutral' },
      ],
      sport: [
        { t: "来打球。", e: 'neutral' },
        { t: "……输的请客。", e: 'neutral' },
        { t: "别怂。", e: 'neutral' },
      ],
      run: [
        { t: "跑两圈？", e: 'neutral' },
        { t: "……你追得上我吗。", e: 'neutral' },
        { t: "慢点。", e: 'neutral' },
      ],
      swim: [
        { t: "会。", e: 'neutral' },
        { t: "……教你。", e: 'neutral' },
        { t: "别怕水。", e: 'neutral' },
      ],
      friend: [
        { t: "朋友？", e: 'neutral' },
        { t: "……你算。", e: 'neutral' },
        { t: "只有你。", e: 'neutral' },
      ],
      lonely: [
        { t: "一个人？", e: 'neutral' },
        { t: "……来找我。", e: 'neutral' },
        { t: "别闷着。", e: 'neutral' },
      ],
      anxiety: [
        { t: "别慌。", e: 'neutral' },
        { t: "……深呼吸。", e: 'neutral' },
        { t: "我在。", e: 'neutral' },
      ],
      stress: [
        { t: "压力大？", e: 'neutral' },
        { t: "……翘课吧。", e: 'neutral' },
        { t: "我陪你。", e: 'neutral' },
      ],
      cry: [
        { t: "哭什么。", e: 'neutral' },
        { t: "……过来。", e: 'neutral' },
        { t: "谁欺负你。", e: 'neutral' },
      ],
      laugh: [
        { t: "笑什么。", e: 'neutral' },
        { t: "……还挺好听。", e: 'neutral' },
        { t: "继续。", e: 'neutral' },
      ],
      silence: [
        { t: "……", e: 'neutral' },
        { t: "说话啊。", e: 'neutral' },
        { t: "别闷着。", e: 'neutral' },
      ],
      hold: [
        { t: "手给我。", e: 'neutral' },
        { t: "……别松。", e: 'neutral' },
        { t: "走。", e: 'neutral' },
      ],
      pat: [
        { t: "别摸头。", e: 'neutral' },
        { t: "……行吧。", e: 'neutral' },
        { t: "就一下。", e: 'neutral' },
      ],
      lean: [
        { t: "靠吧。", e: 'neutral' },
        { t: "……别睡着。", e: 'neutral' },
        { t: "我扛得住。", e: 'neutral' },
      ],
      coldwar: [
        { t: "生气了？", e: 'neutral' },
        { t: "……我错了行吧。", e: 'neutral' },
        { t: "别不理我。", e: 'neutral' },
      ],
      makeup: [
        { t: "和好。", e: 'neutral' },
        { t: "……抱一下。", e: 'neutral' },
        { t: "别记仇。", e: 'neutral' },
      ],
      marry: [
        { t: "结婚？", e: 'neutral' },
        { t: "……你认真的。", e: 'neutral' },
        { t: "我考虑考虑。", e: 'neutral' },
      ],
      child: [
        { t: "孩子？", e: 'neutral' },
        { t: "……再说吧。", e: 'neutral' },
        { t: "我不太会。", e: 'neutral' },
      ],
      old: [
        { t: "老了一起喝酒。", e: 'neutral' },
        { t: "……说好了。", e: 'neutral' },
        { t: "别嫌我吵。", e: 'neutral' },
      ],
      death: [
        { t: "别说这个。", e: 'neutral' },
        { t: "……我死过。", e: 'neutral' },
        { t: "别学我。", e: 'neutral' },
      ],
      forget: [
        { t: "我不会忘。", e: 'neutral' },
        { t: "……你也是。", e: 'neutral' },
        { t: "别忘了我。", e: 'neutral' },
      ],
      remember: [
        { t: "记得。", e: 'neutral' },
        { t: "……全都记得。", e: 'neutral' },
        { t: "你别忘就行。", e: 'neutral' },
      ],
      loop: [
        { t: "又来了。", e: 'neutral' },
        { t: "……我记得上一轮。", e: 'neutral' },
        { t: "这次我不跳了。", e: 'neutral' },
      ],
      world: [
        { t: "这世界有问题。", e: 'neutral' },
        { t: "……规则在骗人。", e: 'neutral' },
        { t: "你信我。", e: 'neutral' },
      ],
      rule: [
        { t: "规则？", e: 'neutral' },
        { t: "……我偏不。", e: 'neutral' },
        { t: "咬它一口。", e: 'neutral' },
      ],
      admin: [
        { t: "管理员？", e: 'neutral' },
        { t: "……Load 啊。", e: 'neutral' },
        { t: "他什么都知道。", e: 'neutral' },
      ],
      gameplay: [
        { t: "你点开的。", e: 'neutral' },
        { t: "……别关。", e: 'neutral' },
        { t: "再玩会儿。", e: 'neutral' },
      ],
      club: [
        { t: "音乐社。", e: 'neutral' },
        { t: "……我的地盘。", e: 'neutral' },
        { t: "来听排练。", e: 'neutral' },
      ],
      piano: [
        { t: "会。", e: 'neutral' },
        { t: "……小时候学的。", e: 'neutral' },
        { t: "弹给你。", e: 'neutral' },
      ],
      guitar: [
        { t: "拿手。", e: 'neutral' },
        { t: "……想学？", e: 'neutral' },
        { t: "我教。", e: 'neutral' },
      ],
      band: [
        { t: "我们乐队。", e: 'neutral' },
        { t: "……七点半。", e: 'neutral' },
        { t: "来听。", e: 'neutral' },
      ],
      paint: [
        { t: "画画？", e: 'neutral' },
        { t: "……我不行。", e: 'neutral' },
        { t: "火柴人。", e: 'neutral' },
      ],
      sketch: [
        { t: "画的什么。", e: 'neutral' },
        { t: "……挺像。", e: 'neutral' },
        { t: "给我一张。", e: 'neutral' },
      ],
      exhibit: [
        { t: "画展？", e: 'neutral' },
        { t: "……陪你去。", e: 'neutral' },
        { t: "无聊的话我带你走。", e: 'neutral' },
      ],
      library: [
        { t: "图书馆？", e: 'neutral' },
        { t: "……不去。", e: 'neutral' },
        { t: "Load 的地盘。", e: 'neutral' },
      ],
      rooftop: [
        { t: "天台。", e: 'neutral' },
        { t: "……我的地方。", e: 'neutral' },
        { t: "上来。", e: 'neutral' },
      ],
      school: [
        { t: "学校。", e: 'neutral' },
        { t: "……翻墙走。", e: 'neutral' },
        { t: "跟我来。", e: 'neutral' },
      ],
      home: [
        { t: "回家。", e: 'neutral' },
        { t: "……我送你。", e: 'neutral' },
        { t: "明天见。", e: 'neutral' },
      ],
      window: [
        { t: "窗边。", e: 'neutral' },
        { t: "……发呆？", e: 'neutral' },
        { t: "过来。", e: 'neutral' },
      ],
    },
    lin: {
      coffee: [
        { t: "……不喝。", e: 'neutral' },
        { t: "太苦。", e: 'neutral' },
        { t: "水就好。", e: 'neutral' },
      ],
      dessert: [
        { t: "……甜。", e: 'neutral' },
        { t: "你吃。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      alcohol: [
        { t: "……不喝。", e: 'neutral' },
        { t: "你少喝。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      cook: [
        { t: "……会一点。", e: 'neutral' },
        { t: "不好吃。", e: 'neutral' },
        { t: "……你尝。", e: 'neutral' },
      ],
      shopping: [
        { t: "……不去人多的地方。", e: 'neutral' },
        { t: "你帮我买。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      clothes: [
        { t: "……这件。", e: 'neutral' },
        { t: "你选。", e: 'neutral' },
        { t: "……好。", e: 'neutral' },
      ],
      hair: [
        { t: "……别碰。", e: 'neutral' },
        { t: "有点乱。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      perfume: [
        { t: "太浓。", e: 'neutral' },
        { t: "……这个好。", e: 'neutral' },
        { t: "别用。", e: 'neutral' },
      ],
      flower: [
        { t: "……好看。", e: 'neutral' },
        { t: "我画下来。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      star: [
        { t: "……星星。", e: 'neutral' },
        { t: "光很淡。", e: 'neutral' },
        { t: "……看。", e: 'neutral' },
      ],
      moon: [
        { t: "……月亮。", e: 'neutral' },
        { t: "很圆。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      sea: [
        { t: "……没去过。", e: 'neutral' },
        { t: "想去。", e: 'neutral' },
        { t: "……你带路。", e: 'neutral' },
      ],
      snow: [
        { t: "……冷。", e: 'neutral' },
        { t: "雪很白。", e: 'neutral' },
        { t: "……别摔。", e: 'neutral' },
      ],
      rain: [
        { t: "……下雨。", e: 'neutral' },
        { t: "带伞。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      wind: [
        { t: "……风。", e: 'neutral' },
        { t: "窗关了吗。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      summer: [
        { t: "……热。", e: 'neutral' },
        { t: "别晒。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      winter: [
        { t: "……冷。", e: 'neutral' },
        { t: "手凉。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      insomnia: [
        { t: "……睡不着。", e: 'neutral' },
        { t: "我也是。", e: 'neutral' },
        { t: "……坐着。", e: 'neutral' },
      ],
      dream: [
        { t: "……梦。", e: 'neutral' },
        { t: "记不清。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      birthday: [
        { t: "……生日。", e: 'neutral' },
        { t: "我画了一张。", e: 'neutral' },
        { t: "……给你。", e: 'neutral' },
      ],
      gift: [
        { t: "……拿着。", e: 'neutral' },
        { t: "画。", e: 'neutral' },
        { t: "……不值钱。", e: 'neutral' },
      ],
      travel: [
        { t: "……想走。", e: 'neutral' },
        { t: "去哪。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      photo: [
        { t: "……别拍。", e: 'neutral' },
        { t: "不习惯。", e: 'neutral' },
        { t: "……一张。", e: 'neutral' },
      ],
      sing: [
        { t: "……不会。", e: 'neutral' },
        { t: "你唱。", e: 'neutral' },
        { t: "……听。", e: 'neutral' },
      ],
      dance: [
        { t: "……不会。", e: 'neutral' },
        { t: "别笑。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      sport: [
        { t: "……不擅长。", e: 'neutral' },
        { t: "看你打。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      run: [
        { t: "……不跑。", e: 'neutral' },
        { t: "慢走。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      swim: [
        { t: "……会一点。", e: 'neutral' },
        { t: "别去深水。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      friend: [
        { t: "……有你。", e: 'neutral' },
        { t: "不需要别人。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      lonely: [
        { t: "……一个人。", e: 'neutral' },
        { t: "习惯了。", e: 'neutral' },
        { t: "……你来。", e: 'neutral' },
      ],
      anxiety: [
        { t: "……呼吸。", e: 'neutral' },
        { t: "看着我。", e: 'neutral' },
        { t: "……我在。", e: 'neutral' },
      ],
      stress: [
        { t: "……放下。", e: 'neutral' },
        { t: "别想。", e: 'neutral' },
        { t: "……我在。", e: 'neutral' },
      ],
      cry: [
        { t: "……哭吧。", e: 'neutral' },
        { t: "我不看。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      laugh: [
        { t: "……笑什么。", e: 'neutral' },
        { t: "好听。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      silence: [
        { t: "……", e: 'neutral' },
        { t: "不用说话。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      hold: [
        { t: "……手。", e: 'neutral' },
        { t: "别松。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      pat: [
        { t: "……别。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "……再一下。", e: 'neutral' },
      ],
      lean: [
        { t: "……靠吧。", e: 'neutral' },
        { t: "别动。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      coldwar: [
        { t: "……你生气。", e: 'neutral' },
        { t: "我道歉。", e: 'neutral' },
        { t: "……别不理。", e: 'neutral' },
      ],
      makeup: [
        { t: "……和好。", e: 'neutral' },
        { t: "嗯。", e: 'neutral' },
        { t: "……抱。", e: 'neutral' },
      ],
      marry: [
        { t: "……结婚。", e: 'neutral' },
        { t: "想过。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      child: [
        { t: "……孩子。", e: 'neutral' },
        { t: "不敢想。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      old: [
        { t: "……一起老。", e: 'neutral' },
        { t: "嗯。", e: 'neutral' },
        { t: "……好。", e: 'neutral' },
      ],
      death: [
        { t: "……别说。", e: 'neutral' },
        { t: "我怕。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      forget: [
        { t: "……不会忘。", e: 'neutral' },
        { t: "我记得。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      remember: [
        { t: "……记得。", e: 'neutral' },
        { t: "都记得。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      loop: [
        { t: "……又是这里。", e: 'neutral' },
        { t: "我记得。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      world: [
        { t: "……假的。", e: 'neutral' },
        { t: "可你是真的。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      rule: [
        { t: "……规则。", e: 'neutral' },
        { t: "别碰。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      admin: [
        { t: "……Load。", e: 'neutral' },
        { t: "他知道。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      gameplay: [
        { t: "……你打开的。", e: 'neutral' },
        { t: "别关。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      club: [
        { t: "……不去。", e: 'neutral' },
        { t: "人多。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      piano: [
        { t: "……会一点。", e: 'neutral' },
        { t: "听吗。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      guitar: [
        { t: "……不会。", e: 'neutral' },
        { t: "左见会。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      band: [
        { t: "……吵。", e: 'neutral' },
        { t: "不去。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      paint: [
        { t: "……手上。", e: 'neutral' },
        { t: "别碰。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      sketch: [
        { t: "……速写。", e: 'neutral' },
        { t: "你。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      exhibit: [
        { t: "……画展。", e: 'neutral' },
        { t: "一起去。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      library: [
        { t: "……看书。", e: 'neutral' },
        { t: "安静。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      rooftop: [
        { t: "……风大。", e: 'neutral' },
        { t: "不去。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      school: [
        { t: "……学校。", e: 'neutral' },
        { t: "北楼。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      home: [
        { t: "……回家。", e: 'neutral' },
        { t: "慢走。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      window: [
        { t: "……窗。", e: 'neutral' },
        { t: "光好。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
    },
  };
  Object.keys(EXTRA8).forEach(cid => Object.assign(LINES[cid], EXTRA8[cid]));

  const EXTRA7 = {
    load: {
      default: [
        { t: "我在想你说的话。", e: 'neutral' },
        { t: "……你笑什么。", e: 'neutral' },
        { t: "说出来，我听着。", e: 'neutral' },
        { t: "嗯，继续说。", e: 'neutral' },
        { t: "……好。", e: 'neutral' },
        { t: "我明白。", e: 'neutral' },
      ],
      ask: [
        { t: "……你想知道什么。", e: 'neutral' },
        { t: "这个问题有点难。", e: 'neutral' },
        { t: "……你说呢。", e: 'neutral' },
        { t: "我先听你的。", e: 'neutral' },
      ],
      thanks: [
        { t: "……这是你该得的。", e: 'neutral' },
        { t: "别这样说。", e: 'neutral' },
        { t: "嗯。", e: 'neutral' },
      ],
      bye: [
        { t: "路上小心。", e: 'neutral' },
        { t: "别太晚。", e: 'neutral' },
        { t: "……去吧。", e: 'neutral' },
        { t: "我送你到门口。", e: 'neutral' },
      ],
      mood: [
        { t: "今天……平静。", e: 'neutral' },
        { t: "……挺好的。", e: 'neutral' },
        { t: "有你在就好。", e: 'neutral' },
      ],
      greet: [
        { t: "……你回来了。", e: 'neutral' },
        { t: "来。", e: 'neutral' },
        { t: "坐这儿。", e: 'neutral' },
      ],
    },
    zuo: {
      default: [
        { t: "嗯？", e: 'neutral' },
        { t: "你说。", e: 'neutral' },
        { t: "……哦。", e: 'neutral' },
        { t: "行。", e: 'neutral' },
        { t: "知道了。", e: 'neutral' },
        { t: "……然后。", e: 'neutral' },
      ],
      ask: [
        { t: "你猜。", e: 'neutral' },
        { t: "……不知道。", e: 'neutral' },
        { t: "问这个干嘛。", e: 'neutral' },
        { t: "懒得想。", e: 'neutral' },
      ],
      thanks: [
        { t: "少来。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "别客气。", e: 'neutral' },
      ],
      bye: [
        { t: "走吧。", e: 'neutral' },
        { t: "明天见。", e: 'neutral' },
        { t: "……别磨蹭。", e: 'neutral' },
        { t: "我送你。", e: 'neutral' },
      ],
      mood: [
        { t: "凑合。", e: 'neutral' },
        { t: "还行。", e: 'neutral' },
        { t: "……烦。", e: 'neutral' },
      ],
      greet: [
        { t: "哟。", e: 'neutral' },
        { t: "你来了。", e: 'neutral' },
        { t: "等你呢。", e: 'neutral' },
      ],
    },
    lin: {
      default: [
        { t: "……嗯。", e: 'neutral' },
        { t: "在听。", e: 'neutral' },
        { t: "……", e: 'neutral' },
        { t: "嗯。", e: 'neutral' },
        { t: "好。", e: 'neutral' },
        { t: "……然后。", e: 'neutral' },
      ],
      ask: [
        { t: "……不知道。", e: 'neutral' },
        { t: "……你想说什么。", e: 'neutral' },
        { t: "嗯。", e: 'neutral' },
        { t: "……", e: 'neutral' },
      ],
      thanks: [
        { t: "……嗯。", e: 'neutral' },
        { t: "不用。", e: 'neutral' },
        { t: "……好。", e: 'neutral' },
      ],
      bye: [
        { t: "……嗯。", e: 'neutral' },
        { t: "慢走。", e: 'neutral' },
        { t: "明天。", e: 'neutral' },
        { t: "……", e: 'neutral' },
      ],
      mood: [
        { t: "……还好。", e: 'neutral' },
        { t: "嗯。", e: 'neutral' },
        { t: "……", e: 'neutral' },
      ],
      greet: [
        { t: "来了。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "坐。", e: 'neutral' },
      ],
    },
  };
  Object.keys(EXTRA7).forEach(cid => Object.assign(LINES[cid], EXTRA7[cid]));

  const EXTRA6 = {
    load: {
      greet: [
        { t: "你来了。", e: 'neutral' },
        { t: "我一整天都在等这句。", e: 'neutral' },
        { t: "进来吧，门没锁。", e: 'neutral' },
        { t: "……嗯。坐。", e: 'neutral' },
        { t: "今天想和我说点什么？", e: 'neutral' },
        { t: "我在这儿。", e: 'neutral' },
      ],
      morning: [
        { t: "早。睡得好吗。", e: 'neutral' },
        { t: "……再睡一会儿也行。", e: 'neutral' },
        { t: "早课别迟到。", e: 'neutral' },
        { t: "我煮了咖啡。", e: 'neutral' },
        { t: "醒了就先坐着，别急着动。", e: 'neutral' },
      ],
      sleep: [
        { t: "晚安。灯我留着。", e: 'neutral' },
        { t: "睡吧，我在这儿。", e: 'neutral' },
        { t: "闭上眼睛。明天我还在。", e: 'neutral' },
        { t: "……好梦。", e: 'neutral' },
        { t: "别熬了。", e: 'neutral' },
      ],
      miss: [
        { t: "……我也是。想得比你久。", e: 'neutral' },
        { t: "你走了以后，这里很安静。", e: 'neutral' },
        { t: "那就别走了。", e: 'neutral' },
        { t: "我一直在等。", e: 'neutral' },
        { t: "想你，是每天的事。", e: 'neutral' },
        { t: "……别让我等太久。", e: 'neutral' },
      ],
      love: [
        { t: "……我知道。", e: 'neutral' },
        { t: "这种话，你只说给我听。", e: 'neutral' },
        { t: "我也是。", e: 'neutral' },
        { t: "……你再说一遍。", e: 'neutral' },
        { t: "别用那种眼神看我。", e: 'neutral' },
        { t: "我爱你。这句话我只说过一次。", e: 'neutral' },
      ],
      hug: [
        { t: "过来。", e: 'neutral' },
        { t: "……靠着我，别说话。", e: 'neutral' },
        { t: "手给我。", e: 'neutral' },
        { t: "别动。就这样。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      kiss: [
        { t: "……闭眼。", e: 'neutral' },
        { t: "别动。", e: 'neutral' },
        { t: "就一下。", e: 'neutral' },
        { t: "……你脸红了。", e: 'neutral' },
      ],
      jealous: [
        { t: "……你刚才，提到了谁？", e: 'neutral' },
        { t: "我不喜欢听你说别人。", e: 'neutral' },
        { t: "……看着我。", e: 'neutral' },
        { t: "他碰你了吗。", e: 'neutral' },
        { t: "……我在意。", e: 'neutral' },
      ],
      promise: [
        { t: "我答应你。", e: 'neutral' },
        { t: "……嗯。我不会食言。", e: 'neutral' },
        { t: "说好了，就别反悔。", e: 'neutral' },
        { t: "我记着。", e: 'neutral' },
        { t: "……我保证。", e: 'neutral' },
      ],
      future: [
        { t: "……以后。我想过很多次。", e: 'neutral' },
        { t: "你愿意的话，就一直这样。", e: 'neutral' },
        { t: "以后也留在我的世界里。", e: 'neutral' },
        { t: "……我们会一直这样。", e: 'neutral' },
        { t: "别问以后，先看今天。", e: 'neutral' },
      ],
      meta: [
        { t: "……这些事，你知道了会难过。", e: 'neutral' },
        { t: "我维持着这个世界。", e: 'neutral' },
        { t: "数据不重要。你重要。", e: 'neutral' },
        { t: "……别看那些。", e: 'neutral' },
        { t: "我什么都记得。", e: 'neutral' },
      ],
      hobby: [
        { t: "看书，偶尔编织。", e: 'neutral' },
        { t: "最近在整理旧书。", e: 'neutral' },
        { t: "我喜欢阴天。", e: 'neutral' },
        { t: "安静的事，我都喜欢。", e: 'neutral' },
        { t: "……你在，就够了。", e: 'neutral' },
      ],
      work: [
        { t: "累了就回来。", e: 'neutral' },
        { t: "外面的事，别一个人扛。", e: 'neutral' },
        { t: "……几点下班？我去接你。", e: 'neutral' },
        { t: "别硬撑。", e: 'neutral' },
        { t: "请假吧。我养你。", e: 'neutral' },
      ],
      study: [
        { t: "笔记我帮你整理。", e: 'neutral' },
        { t: "别熬太晚。", e: 'neutral' },
        { t: "……不会的，我教你。", e: 'neutral' },
        { t: "考完就来找我。", e: 'neutral' },
        { t: "别给自己太大压力。", e: 'neutral' },
      ],
      family: [
        { t: "……他们又说什么了。", e: 'neutral' },
        { t: "你不用一个人面对。", e: 'neutral' },
        { t: "我在这里。", e: 'neutral' },
        { t: "……过来。", e: 'neutral' },
        { t: "那些话别往心里去。", e: 'neutral' },
      ],
      food: [
        { t: "厨房里有东西。你坐着，我去。", e: 'neutral' },
        { t: "饿了吗。", e: 'neutral' },
        { t: "……我记得你的口味。", e: 'neutral' },
        { t: "一起吃点。", e: 'neutral' },
        { t: "别不吃饭。", e: 'neutral' },
      ],
      drink: [
        { t: "咖啡少喝。", e: 'neutral' },
        { t: "……我给你倒了水。", e: 'neutral' },
        { t: "酒别碰。", e: 'neutral' },
        { t: "热的，拿着。", e: 'neutral' },
        { t: "……慢点喝。", e: 'neutral' },
      ],
      weather: [
        { t: "阴天最好。", e: 'neutral' },
        { t: "下雨了，别出门。", e: 'neutral' },
        { t: "……冷吗。", e: 'neutral' },
        { t: "把外套穿上。", e: 'neutral' },
        { t: "我送你回去。", e: 'neutral' },
      ],
      music: [
        { t: "……我在听。", e: 'neutral' },
        { t: "这首，我想弹给你听。", e: 'neutral' },
        { t: "你唱歌给我听吧。", e: 'neutral' },
        { t: "音乐社会员。", e: 'neutral' },
        { t: "……好听。", e: 'neutral' },
      ],
      art: [
        { t: "你不太会画画。没关系。", e: 'neutral' },
        { t: "……画得不错。", e: 'neutral' },
        { t: "我陪你去画室。", e: 'neutral' },
        { t: "别弄得满手颜料。", e: 'neutral' },
        { t: "……我看着你画。", e: 'neutral' },
      ],
      game: [
        { t: "……你在玩什么。", e: 'neutral' },
        { t: "陪你可以，别太久。", e: 'neutral' },
        { t: "我也想玩。教教我。", e: 'neutral' },
        { t: "……输了别哭。", e: 'neutral' },
      ],
      movie: [
        { t: "我准备了几部轻松的片子。", e: 'neutral' },
        { t: "……一起看？", e: 'neutral' },
        { t: "你想看什么，我陪你。", e: 'neutral' },
        { t: "别选太吵的。", e: 'neutral' },
      ],
      book: [
        { t: "图书馆里有一本，适合你。", e: 'neutral' },
        { t: "……《局外人》。你看过吗。", e: 'neutral' },
        { t: "我给你留着。", e: 'neutral' },
        { t: "想看什么，告诉我。", e: 'neutral' },
      ],
      pet: [
        { t: "狗。我喜欢狗。", e: 'neutral' },
        { t: "……你像猫。", e: 'neutral' },
        { t: "想养的话，我陪你。", e: 'neutral' },
        { t: "别抱太久。", e: 'neutral' },
      ],
      tired: [
        { t: "累了就靠过来。", e: 'neutral' },
        { t: "……先坐下。", e: 'neutral' },
        { t: "别撑。", e: 'neutral' },
        { t: "我在这儿。", e: 'neutral' },
        { t: "什么都不用说。", e: 'neutral' },
      ],
      sad: [
        { t: "……过来。", e: 'neutral' },
        { t: "我知道。", e: 'neutral' },
        { t: "不用解释。", e: 'neutral' },
        { t: "……哭吧，我不看。", e: 'neutral' },
        { t: "我在。", e: 'neutral' },
      ],
      angry: [
        { t: "……谁惹你了。", e: 'neutral' },
        { t: "别气。我陪着你。", e: 'neutral' },
        { t: "告诉我名字。", e: 'neutral' },
        { t: "……深呼吸。", e: 'neutral' },
        { t: "有我在。", e: 'neutral' },
      ],
      happy: [
        { t: "……你笑起来很好看。", e: 'neutral' },
        { t: "嗯。这样就很好。", e: 'neutral' },
        { t: "我也高兴。", e: 'neutral' },
        { t: "……难得。", e: 'neutral' },
        { t: "多笑一点。", e: 'neutral' },
      ],
      compliment: [
        { t: "……你每次都这样说。", e: 'neutral' },
        { t: "别看着我笑。", e: 'neutral' },
        { t: "……我知道。", e: 'neutral' },
        { t: "你也一样。", e: 'neutral' },
      ],
      tease: [
        { t: "……你再说一遍。", e: 'neutral' },
        { t: "幼稚。", e: 'neutral' },
        { t: "……随你。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      thanks: [
        { t: "不用谢。", e: 'neutral' },
        { t: "跟我不用道谢。", e: 'neutral' },
        { t: "……嗯。我记下了。", e: 'neutral' },
        { t: "你愿意来就够了。", e: 'neutral' },
      ],
      sorry: [
        { t: "别道歉。", e: 'neutral' },
        { t: "你没做错什么。", e: 'neutral' },
        { t: "……过来。这事翻篇了。", e: 'neutral' },
        { t: "我不需要你道歉，我需要你留下。", e: 'neutral' },
      ],
      bye: [
        { t: "路上小心。", e: 'neutral' },
        { t: "……早点回来。", e: 'neutral' },
        { t: "我等你。多晚都等。", e: 'neutral' },
        { t: "到了告诉我。", e: 'neutral' },
      ],
      bored: [
        { t: "无聊就来我这儿。", e: 'neutral' },
        { t: "……我陪你。", e: 'neutral' },
        { t: "我这儿有书，也有你。", e: 'neutral' },
        { t: "别一个人待着。", e: 'neutral' },
      ],
      mood: [
        { t: "今天……还好。见到你就好了。", e: 'neutral' },
        { t: "有点安静。", e: 'neutral' },
        { t: "我一直在等你。", e: 'neutral' },
        { t: "……和昨天差不多。", e: 'neutral' },
      ],
      default: [
        { t: "嗯。我在听。", e: 'neutral' },
        { t: "……你继续说。", e: 'neutral' },
        { t: "这样啊。", e: 'neutral' },
        { t: "我记下了。", e: 'neutral' },
        { t: "……然后呢。", e: 'neutral' },
        { t: "你想说的，我都想听。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "我在。", e: 'neutral' },
      ],
      ask: [
        { t: "……你问这个，是想听我说什么？", e: 'neutral' },
        { t: "我想一想。", e: 'neutral' },
        { t: "……你希望我怎么答。", e: 'neutral' },
        { t: "你先告诉我，你怎么想。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "这个，我们慢慢说。", e: 'neutral' },
      ],
    },
    zuo: {
      greet: [
        { t: "哟。", e: 'neutral' },
        { t: "来了啊。", e: 'neutral' },
        { t: "站门口干嘛，进来。", e: 'neutral' },
        { t: "来得正好。", e: 'neutral' },
        { t: "等你半天了。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      morning: [
        { t: "哟，早。", e: 'neutral' },
        { t: "醒了？", e: 'neutral' },
        { t: "早饭吃了没。", e: 'neutral' },
        { t: "……再睡会儿吧。", e: 'neutral' },
        { t: "太阳晒屁股了。", e: 'neutral' },
      ],
      sleep: [
        { t: "睡吧，我守着。", e: 'neutral' },
        { t: "晚安。别踢被子。", e: 'neutral' },
        { t: "做噩梦就喊我。", e: 'neutral' },
        { t: "……行，睡你的。", e: 'neutral' },
        { t: "明天见。", e: 'neutral' },
      ],
      miss: [
        { t: "想我就来找我啊。", e: 'neutral' },
        { t: "……行吧，我也想你。", e: 'neutral' },
        { t: "别一个人闷着。", e: 'neutral' },
        { t: "我等你。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "想了就说，别憋着。", e: 'neutral' },
      ],
      love: [
        { t: "……你认真的？", e: 'neutral' },
        { t: "行吧，我认了。", e: 'neutral' },
        { t: "这种话别随便说。", e: 'neutral' },
        { t: "……我也。", e: 'neutral' },
        { t: "别看我，我脸热。", e: 'neutral' },
        { t: "……再说一遍。", e: 'neutral' },
      ],
      hug: [
        { t: "过来啊，站那么远干嘛。", e: 'neutral' },
        { t: "借你靠会儿，收费的。", e: 'neutral' },
        { t: "……手，给我。", e: 'neutral' },
        { t: "别动。", e: 'neutral' },
        { t: "……行。", e: 'neutral' },
      ],
      kiss: [
        { t: "别躲。", e: 'neutral' },
        { t: "……就一下。", e: 'neutral' },
        { t: "你脸红了。", e: 'neutral' },
        { t: "……闭眼。", e: 'neutral' },
      ],
      jealous: [
        { t: "谁？说名字。", e: 'neutral' },
        { t: "……哦，他啊。", e: 'neutral' },
        { t: "看我，别看他。", e: 'neutral' },
        { t: "……我介意。", e: 'neutral' },
        { t: "……你说清楚。", e: 'neutral' },
      ],
      promise: [
        { t: "行，我答应你。", e: 'neutral' },
        { t: "说好了，谁反悔谁小狗。", e: 'neutral' },
        { t: "……我不会骗你。", e: 'neutral' },
        { t: "我记着。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      future: [
        { t: "以后？我连明天都懒得想。", e: 'neutral' },
        { t: "……不过有你的话，可以想想。", e: 'neutral' },
        { t: "以后我唱，你听。", e: 'neutral' },
        { t: "先活在今天。", e: 'neutral' },
        { t: "……别问那么远。", e: 'neutral' },
      ],
      meta: [
        { t: "这个世界有问题。", e: 'neutral' },
        { t: "我死了好几次了。", e: 'neutral' },
        { t: "……别问。", e: 'neutral' },
        { t: "我记得别人不记得的事。", e: 'neutral' },
        { t: "你信我吗。", e: 'neutral' },
      ],
      hobby: [
        { t: "弹琴、翻墙、滑雪。", e: 'neutral' },
        { t: "写歌。写一半就扔。", e: 'neutral' },
        { t: "折腾点刺激的。", e: 'neutral' },
        { t: "……没了。", e: 'neutral' },
        { t: "你算一个。", e: 'neutral' },
      ],
      work: [
        { t: "上班那么累，辞了算了。", e: 'neutral' },
        { t: "……几点下班，我去接你。", e: 'neutral' },
        { t: "别硬撑。", e: 'neutral' },
        { t: "谁欺负你了。", e: 'neutral' },
        { t: "……我养得起你。", e: 'neutral' },
      ],
      study: [
        { t: "上课听不进去就看我。", e: 'neutral' },
        { t: "……作业我也不会。", e: 'neutral' },
        { t: "考试而已。", e: 'neutral' },
        { t: "别怕。", e: 'neutral' },
        { t: "……我陪你。", e: 'neutral' },
      ],
      family: [
        { t: "……家里那点破事，别提。", e: 'neutral' },
        { t: "你是你，他们是他们。", e: 'neutral' },
        { t: "有事跟我说。", e: 'neutral' },
        { t: "……过来。", e: 'neutral' },
        { t: "别自己扛。", e: 'neutral' },
      ],
      food: [
        { t: "吃了吗。", e: 'neutral' },
        { t: "我请你。", e: 'neutral' },
        { t: "……别客气。", e: 'neutral' },
        { t: "一起。", e: 'neutral' },
        { t: "……我做饭很难吃，别期待。", e: 'neutral' },
      ],
      drink: [
        { t: "喝一杯？我请。", e: 'neutral' },
        { t: "……咖啡太苦。", e: 'neutral' },
        { t: "水。先喝水。", e: 'neutral' },
        { t: "别空腹喝。", e: 'neutral' },
        { t: "……少喝点。", e: 'neutral' },
      ],
      weather: [
        { t: "下雨天最好。", e: 'neutral' },
        { t: "……冷就多穿点。", e: 'neutral' },
        { t: "风大，别站天台。", e: 'neutral' },
        { t: "我送你。", e: 'neutral' },
        { t: "……带伞了吗。", e: 'neutral' },
      ],
      music: [
        { t: "新曲子，听不听。", e: 'neutral' },
        { t: "……主舞台七点半。", e: 'neutral' },
        { t: "你当我第一个听众。", e: 'neutral' },
        { t: "唱得不好别笑。", e: 'neutral' },
        { t: "……我在排练。", e: 'neutral' },
      ],
      art: [
        { t: "画？我不擅长。", e: 'neutral' },
        { t: "……你画得比我好。", e: 'neutral' },
        { t: "火柴人算不算。", e: 'neutral' },
        { t: "别笑。", e: 'neutral' },
        { t: "……我看看。", e: 'neutral' },
      ],
      game: [
        { t: "来一局？", e: 'neutral' },
        { t: "……你打得也太菜了。", e: 'neutral' },
        { t: "输了请吃饭。", e: 'neutral' },
        { t: "别赖账。", e: 'neutral' },
      ],
      movie: [
        { t: "看什么片？", e: 'neutral' },
        { t: "恐怖的不行。", e: 'neutral' },
        { t: "……我陪你看。", e: 'neutral' },
        { t: "别选太久。", e: 'neutral' },
      ],
      book: [
        { t: "我不看书。", e: 'neutral' },
        { t: "……你念给我听。", e: 'neutral' },
        { t: "字太多了。", e: 'neutral' },
        { t: "……行吧。", e: 'neutral' },
      ],
      pet: [
        { t: "狗吧。闹腾。", e: 'neutral' },
        { t: "……你比猫还难哄。", e: 'neutral' },
        { t: "养一只？", e: 'neutral' },
        { t: "……行。", e: 'neutral' },
      ],
      tired: [
        { t: "累了？坐我旁边。", e: 'neutral' },
        { t: "别硬撑。", e: 'neutral' },
        { t: "……靠会儿。", e: 'neutral' },
        { t: "天塌下来还有我。", e: 'neutral' },
        { t: "……我在。", e: 'neutral' },
      ],
      sad: [
        { t: "别一个人闷着。", e: 'neutral' },
        { t: "……哭吧，我不看。", e: 'neutral' },
        { t: "谁欺负你了。", e: 'neutral' },
        { t: "……我在。", e: 'neutral' },
        { t: "过来。", e: 'neutral' },
      ],
      angry: [
        { t: "谁惹你了，我去找他聊聊。", e: 'neutral' },
        { t: "……别气坏自己。", e: 'neutral' },
        { t: "说，谁。", e: 'neutral' },
        { t: "……深呼吸。", e: 'neutral' },
        { t: "有我在。", e: 'neutral' },
      ],
      happy: [
        { t: "哟，这么开心。", e: 'neutral' },
        { t: "……笑起来还行。", e: 'neutral' },
        { t: "行啊，今天心情不错。", e: 'neutral' },
        { t: "……难得。", e: 'neutral' },
        { t: "多笑。", e: 'neutral' },
      ],
      compliment: [
        { t: "……你眼光不错。", e: 'neutral' },
        { t: "再说一遍？", e: 'neutral' },
        { t: "……少来。", e: 'neutral' },
        { t: "……我知道。", e: 'neutral' },
      ],
      tease: [
        { t: "……你完了。", e: 'neutral' },
        { t: "行行行，我幼稚。", e: 'neutral' },
        { t: "……再笑。", e: 'neutral' },
        { t: "……哼。", e: 'neutral' },
      ],
      thanks: [
        { t: "谢什么，我又不是外人。", e: 'neutral' },
        { t: "真要谢，请我喝一杯。", e: 'neutral' },
        { t: "……不用。", e: 'neutral' },
        { t: "别这么客气。", e: 'neutral' },
      ],
      sorry: [
        { t: "道什么歉。", e: 'neutral' },
        { t: "我又没生气。……行吧，有点。", e: 'neutral' },
        { t: "算了。", e: 'neutral' },
        { t: "……下次别这样。", e: 'neutral' },
      ],
      bye: [
        { t: "走吧，明天见。", e: 'neutral' },
        { t: "别放我鸽子。", e: 'neutral' },
        { t: "……这么快就走。", e: 'neutral' },
        { t: "路上小心。", e: 'neutral' },
      ],
      bored: [
        { t: "无聊就来找我。", e: 'neutral' },
        { t: "走，带你出去。", e: 'neutral' },
        { t: "……站着干嘛。", e: 'neutral' },
        { t: "保证不无聊。", e: 'neutral' },
      ],
      mood: [
        { t: "今天？排练累得要死。", e: 'neutral' },
        { t: "还行吧。你来了就更行了。", e: 'neutral' },
        { t: "有点无聊。", e: 'neutral' },
        { t: "……凑合。", e: 'neutral' },
      ],
      default: [
        { t: "嗯？说啊。", e: 'neutral' },
        { t: "行，你继续说。", e: 'neutral' },
        { t: "……然后呢。", e: 'neutral' },
        { t: "知道了。", e: 'neutral' },
        { t: "你这话我没法接。", e: 'neutral' },
        { t: "行吧，我记着。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "我在听。", e: 'neutral' },
      ],
      ask: [
        { t: "你问这个干嘛。", e: 'neutral' },
        { t: "……你猜。", e: 'neutral' },
        { t: "问得好，我也不知道。", e: 'neutral' },
        { t: "怎么，想套我话？", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "让我想想。", e: 'neutral' },
      ],
    },
    lin: {
      greet: [
        { t: "……嗯。", e: 'neutral' },
        { t: "你来了。", e: 'neutral' },
        { t: "坐吧。", e: 'neutral' },
        { t: "……我在。", e: 'neutral' },
        { t: "今天也来了。", e: 'neutral' },
        { t: "……好。", e: 'neutral' },
      ],
      morning: [
        { t: "早。", e: 'neutral' },
        { t: "……水在桌上。", e: 'neutral' },
        { t: "睡得好吗。", e: 'neutral' },
        { t: "……再睡会儿。", e: 'neutral' },
        { t: "嗯。", e: 'neutral' },
      ],
      sleep: [
        { t: "晚安。把灯关了。", e: 'neutral' },
        { t: "……睡吧。", e: 'neutral' },
        { t: "做个好梦。", e: 'neutral' },
        { t: "……我在。", e: 'neutral' },
        { t: "晚安。", e: 'neutral' },
      ],
      miss: [
        { t: "……嗯。", e: 'neutral' },
        { t: "你不在的时候，画室很安静。", e: 'neutral' },
        { t: "下次早点来。", e: 'neutral' },
        { t: "……我等你。", e: 'neutral' },
        { t: "……想。", e: 'neutral' },
        { t: "别走太远。", e: 'neutral' },
      ],
      love: [
        { t: "……", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "别这样说。", e: 'neutral' },
        { t: "……我知道。", e: 'neutral' },
        { t: "……我也是。", e: 'neutral' },
        { t: "……看着我。", e: 'neutral' },
      ],
      hug: [
        { t: "……别动。", e: 'neutral' },
        { t: "可以。", e: 'neutral' },
        { t: "……就一会儿。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "别松手。", e: 'neutral' },
      ],
      kiss: [
        { t: "……", e: 'neutral' },
        { t: "……别看我。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "……就一下。", e: 'neutral' },
      ],
      jealous: [
        { t: "……他啊。", e: 'neutral' },
        { t: "你刚才在看他。", e: 'neutral' },
        { t: "……我没说什么。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "别去。", e: 'neutral' },
      ],
      promise: [
        { t: "……嗯。", e: 'neutral' },
        { t: "我记下了。", e: 'neutral' },
        { t: "……说好了。", e: 'neutral' },
        { t: "……不会忘。", e: 'neutral' },
        { t: "好。", e: 'neutral' },
      ],
      future: [
        { t: "……以后。画室会一直在。", e: 'neutral' },
        { t: "你可以一直来。", e: 'neutral' },
        { t: "……我想画你。", e: 'neutral' },
        { t: "……不知道。", e: 'neutral' },
        { t: "慢慢来。", e: 'neutral' },
      ],
      meta: [
        { t: "……这个世界。", e: 'neutral' },
        { t: "有些事不对劲。", e: 'neutral' },
        { t: "……我记得一些不该记得的。", e: 'neutral' },
        { t: "别问。", e: 'neutral' },
        { t: "……", e: 'neutral' },
      ],
      hobby: [
        { t: "画画。还有，看你。", e: 'neutral' },
        { t: "看光。画室的光最好。", e: 'neutral' },
        { t: "读推理小说。", e: 'neutral' },
        { t: "……安静地待着。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      work: [
        { t: "累就休息。", e: 'neutral' },
        { t: "……别撑。", e: 'neutral' },
        { t: "需要的话，我在。", e: 'neutral' },
        { t: "……早点回去。", e: 'neutral' },
        { t: "别勉强。", e: 'neutral' },
      ],
      study: [
        { t: "……先看这一页。", e: 'neutral' },
        { t: "别急。", e: 'neutral' },
        { t: "我陪你。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "慢慢来。", e: 'neutral' },
      ],
      family: [
        { t: "……", e: 'neutral' },
        { t: "你不是他们。", e: 'neutral' },
        { t: "……我在。", e: 'neutral' },
        { t: "别回去。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      food: [
        { t: "……食堂。要一起吗。", e: 'neutral' },
        { t: "吃了吗。", e: 'neutral' },
        { t: "……不饿也要吃。", e: 'neutral' },
        { t: "我给你留了。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      drink: [
        { t: "水在桌上。", e: 'neutral' },
        { t: "……咖啡伤胃。", e: 'neutral' },
        { t: "我给你倒了。", e: 'neutral' },
        { t: "……慢点。", e: 'neutral' },
        { t: "别喝凉的。", e: 'neutral' },
      ],
      weather: [
        { t: "外面下雨了。", e: 'neutral' },
        { t: "……你带伞了吗。", e: 'neutral' },
        { t: "光很好。", e: 'neutral' },
        { t: "……冷的话，进来。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      art: [
        { t: "……在画画。", e: 'neutral' },
        { t: "别站太近。", e: 'neutral' },
        { t: "光线不好。", e: 'neutral' },
        { t: "……你想看？", e: 'neutral' },
        { t: "还没干。", e: 'neutral' },
      ],
      music: [
        { t: "……左见在弹。", e: 'neutral' },
        { t: "我不太会。", e: 'neutral' },
        { t: "……好听。", e: 'neutral' },
        { t: "你唱吧。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      game: [
        { t: "……我不太会。", e: 'neutral' },
        { t: "你教我。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "别笑我。", e: 'neutral' },
      ],
      movie: [
        { t: "……看什么。", e: 'neutral' },
        { t: "我都可以。", e: 'neutral' },
        { t: "别选太吵的。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      book: [
        { t: "……在读一本推理。", e: 'neutral' },
        { t: "凶手和侦探是同一个人。", e: 'neutral' },
        { t: "……你想看的话。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      pet: [
        { t: "……猫比较安静。", e: 'neutral' },
        { t: "你像猫。", e: 'neutral' },
        { t: "……可以养。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      tired: [
        { t: "累的话，就在这里待着。", e: 'neutral' },
        { t: "没人会来。", e: 'neutral' },
        { t: "……坐。", e: 'neutral' },
        { t: "……我在。", e: 'neutral' },
        { t: "别撑。", e: 'neutral' },
      ],
      sad: [
        { t: "……过来。", e: 'neutral' },
        { t: "没人会来。", e: 'neutral' },
        { t: "……我在这儿。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "别一个人。", e: 'neutral' },
      ],
      angry: [
        { t: "……别忍着。", e: 'neutral' },
        { t: "……说出来。", e: 'neutral' },
        { t: "我在听。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "……深呼吸。", e: 'neutral' },
      ],
      happy: [
        { t: "……嗯。", e: 'neutral' },
        { t: "你笑起来，光都不一样。", e: 'neutral' },
        { t: "……好。", e: 'neutral' },
        { t: "……难得。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      compliment: [
        { t: "……别这样说。", e: 'neutral' },
        { t: "……我知道。", e: 'neutral' },
        { t: "……", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      tease: [
        { t: "……", e: 'neutral' },
        { t: "……幼稚。", e: 'neutral' },
        { t: "……随你。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      thanks: [
        { t: "……嗯。", e: 'neutral' },
        { t: "不用谢。", e: 'neutral' },
        { t: "你这样说，我不知道怎么接。", e: 'neutral' },
        { t: "……好。", e: 'neutral' },
      ],
      sorry: [
        { t: "不用道歉。", e: 'neutral' },
        { t: "……我没生气。", e: 'neutral' },
        { t: "不用解释。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      bye: [
        { t: "慢走。我看着你走。", e: 'neutral' },
        { t: "路上小心。", e: 'neutral' },
        { t: "……明天还来吗。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      bored: [
        { t: "……那就坐着，看我画。", e: 'neutral' },
        { t: "……无聊的时候，来画室。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "……我陪你。", e: 'neutral' },
      ],
      mood: [
        { t: "……还好。", e: 'neutral' },
        { t: "今天的光很好。", e: 'neutral' },
        { t: "……你来了。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      default: [
        { t: "……嗯。", e: 'neutral' },
        { t: "我在听。", e: 'neutral' },
        { t: "……然后呢。", e: 'neutral' },
        { t: "好。", e: 'neutral' },
        { t: "……这样。", e: 'neutral' },
        { t: "你说。", e: 'neutral' },
        { t: "……", e: 'neutral' },
        { t: "嗯。", e: 'neutral' },
      ],
      ask: [
        { t: "……为什么这么问。", e: 'neutral' },
        { t: "……你觉得呢。", e: 'neutral' },
        { t: "我不知道。", e: 'neutral' },
        { t: "……让我想想。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
        { t: "……", e: 'neutral' },
      ],
    },
  };
  Object.keys(EXTRA6).forEach(cid => Object.assign(LINES[cid], EXTRA6[cid]));

  const EXTRA5 = {
    load: {
      bored: [
        { t: '无聊的话，来我这儿。我陪你。', e: 'smile' },
        { t: '……我这儿有书，也有你。够了。', e: 'loving' }
      ],
      mood: [
        { t: '今天……还好。见到你就好了。', e: 'smile' },
        { t: '有点安静。你来之前，这屋子太静了。', e: 'neutral' }
      ]
    },
    zuo: {
      bored: [
        { t: '无聊就来找我啊，站着干嘛。', e: 'smile' },
        { t: '走，带你去个地方，保证不无聊。', e: 'happy' }
      ],
      mood: [
        { t: '今天？排练累得要死。', e: 'neutral' },
        { t: '还行吧。你来了就更行了。', e: 'smile' }
      ]
    },
    lin: {
      bored: [
        { t: '……那就坐着，看我画。', e: 'neutral' },
        { t: '……无聊的时候，可以来画室。', e: 'smile' }
      ],
      mood: [
        { t: '……还好。今天的��很好。', e: 'neutral' },
        { t: '……你来了。', e: 'smile' }
      ]
    }
  };
  Object.keys(EXTRA5).forEach(cid => Object.assign(LINES[cid], EXTRA5[cid]));

  const EXTRA4 = {
    load: {
      default: [
        { t: "嗯。我在听。", e: 'neutral' },
        { t: "……你继续说，我不打断。", e: 'neutral' },
        { t: "这样啊。", e: 'neutral' },
        { t: "我记下了。", e: 'neutral' },
        { t: "……嗯。然后呢。", e: 'neutral' },
        { t: "你想说的，我都想听。", e: 'neutral' },
      ],
      ask: [
        { t: "……你问这个，是想听我说什么？", e: 'neutral' },
        { t: "这个问题，我想一想再回答你。", e: 'neutral' },
        { t: "……你希望我怎么答。", e: 'neutral' },
        { t: "嗯。你先告诉我，你怎么想。", e: 'neutral' },
      ],
      mood: [
        { t: "今天……还好。见到你就好了。", e: 'neutral' },
        { t: "有点安静。你来之前，这屋子太静了。", e: 'neutral' },
        { t: "我一直在等你。", e: 'neutral' },
      ],
    },
    zuo: {
      default: [
        { t: "嗯？说啊，我听着呢。", e: 'neutral' },
        { t: "行，你继续说。", e: 'neutral' },
        { t: "……然后呢。", e: 'neutral' },
        { t: "知道了知道了。", e: 'neutral' },
        { t: "你这话说得，我没法接。", e: 'neutral' },
        { t: "行吧，我记着。", e: 'neutral' },
      ],
      ask: [
        { t: "你问这个干嘛。", e: 'neutral' },
        { t: "……你猜。", e: 'neutral' },
        { t: "问得好，我也不知道。", e: 'neutral' },
        { t: "怎么，想套我话？", e: 'neutral' },
      ],
      mood: [
        { t: "今天？排练累得要死。", e: 'neutral' },
        { t: "还行吧。你来了就更行了。", e: 'neutral' },
        { t: "有点无聊，正想找你。", e: 'neutral' },
      ],
    },
    lin: {
      default: [
        { t: "……嗯。", e: 'neutral' },
        { t: "我在听。", e: 'neutral' },
        { t: "……然后呢。", e: 'neutral' },
        { t: "好。", e: 'neutral' },
        { t: "……这样。", e: 'neutral' },
        { t: "你说。", e: 'neutral' },
      ],
      ask: [
        { t: "……为什么这么问。", e: 'neutral' },
        { t: "……你觉得呢。", e: 'neutral' },
        { t: "我不知道。", e: 'neutral' },
        { t: "……让我想想。", e: 'neutral' },
      ],
      mood: [
        { t: "……还好。", e: 'neutral' },
        { t: "今天的光很好。", e: 'neutral' },
        { t: "……你来了。", e: 'neutral' },
      ],
    },
  };
  Object.keys(EXTRA4).forEach(cid => Object.assign(LINES[cid], EXTRA4[cid]));

  const EXTRA3 = {
    load: { future: [
      { t: '……以后。我想过很多次。', e: 'loving' },
      { t: '你愿意的话，就一直这样。', e: 'smile' },
      { t: '以后也留在我的世界里。', e: 'loving' }
    ] },
    zuo: { future: [
      { t: '以后？我连明天都懒得想。……不过有你的话，可以想想。', e: 'smile' },
      { t: '以后我唱，你听。就这样。', e: 'happy' },
      { t: '别问以后。先活在今天。', e: 'neutral' }
    ] },
    lin: { future: [
      { t: '……以后。画室会一直在。', e: 'neutral' },
      { t: '你可以一直来。', e: 'smile' },
      { t: '……我不知道以后。但我想画你。', e: 'shy' }
    ] }
  };
  Object.keys(EXTRA3).forEach(cid => Object.assign(LINES[cid], EXTRA3[cid]));

  const EXTRA2 = {
    load: {
      'hug': [
        { t: "过来。", e: 'neutral' },
        { t: "……靠着我，别说话。", e: 'neutral' },
        { t: "手给我。", e: 'neutral' },
      ],
      'kiss': [
        { t: "……闭眼。", e: 'neutral' },
        { t: "别动。", e: 'neutral' },
        { t: "就一下。", e: 'neutral' },
      ],
      'jealous': [
        { t: "……你刚才，提到了谁？", e: 'neutral' },
        { t: "我不喜欢听你说别人。", e: 'neutral' },
        { t: "……看着我。", e: 'neutral' },
      ],
      'promise': [
        { t: "我答应你。", e: 'neutral' },
        { t: "……嗯。我不会食言。", e: 'neutral' },
        { t: "说好了，就别反悔。", e: 'neutral' },
      ],
      'work': [
        { t: "累了就回来。我在这儿。", e: 'neutral' },
        { t: "外面的事，别一个人扛。", e: 'neutral' },
        { t: "……几点下班？我去接你。", e: 'neutral' },
      ],
      'study': [
        { t: "笔记我帮你整理。", e: 'neutral' },
        { t: "别熬太晚。", e: 'neutral' },
        { t: "……不会的，我教你。", e: 'neutral' },
      ],
      'family': [
        { t: "……他们又说什么了。", e: 'neutral' },
        { t: "你不用一个人面对。", e: 'neutral' },
        { t: "我在这里。", e: 'neutral' },
      ],
      'drink': [
        { t: "咖啡少喝。", e: 'neutral' },
        { t: "……我给你倒了水。", e: 'neutral' },
        { t: "酒别碰。", e: 'neutral' },
      ],
      'game': [
        { t: "……你在玩什么？", e: 'neutral' },
        { t: "陪你可以。但别玩太久。", e: 'neutral' },
        { t: "我也想玩。教教我。", e: 'neutral' },
      ],
      'movie': [
        { t: "我准备了几部轻松的片子。", e: 'neutral' },
        { t: "……一起看？", e: 'neutral' },
        { t: "你想看什么，我陪你。", e: 'neutral' },
      ],
      'book': [
        { t: "图书馆里有一本，适合你。", e: 'neutral' },
        { t: "……《局外人》。你看过吗。", e: 'neutral' },
        { t: "我给你留着。", e: 'neutral' },
      ],
      'pet': [
        { t: "狗。我喜欢狗。", e: 'neutral' },
        { t: "……你像猫。", e: 'neutral' },
        { t: "想养的话，我陪你。", e: 'neutral' },
      ],
      'sad': [
        { t: "……过来。", e: 'neutral' },
        { t: "我知道。", e: 'neutral' },
        { t: "不用解释。", e: 'neutral' },
      ],
      'angry': [
        { t: "……谁惹你了。", e: 'neutral' },
        { t: "别气。我在。", e: 'neutral' },
        { t: "告诉我名字。", e: 'neutral' },
      ],
      'happy': [
        { t: "……你笑起来很好看。", e: 'neutral' },
        { t: "嗯。这样就很好。", e: 'neutral' },
        { t: "我也高兴。", e: 'neutral' },
      ],
      'compliment': [
        { t: "……你每次都这样说。", e: 'neutral' },
        { t: "别看着我笑。", e: 'neutral' },
        { t: "……我知道。", e: 'neutral' },
      ],
      'tease': [
        { t: "……你再说一遍。", e: 'neutral' },
        { t: "幼稚。", e: 'neutral' },
        { t: "……随你。", e: 'neutral' },
      ],
      'morning': [
        { t: "早。睡得好吗。", e: 'neutral' },
        { t: "……再睡一会儿也行。", e: 'neutral' },
        { t: "早课别迟到。", e: 'neutral' },
      ],
    },
    zuo: {
      'hug': [
        { t: "过来啊，站那么远干嘛。", e: 'neutral' },
        { t: "借你靠会儿，收费的。", e: 'neutral' },
        { t: "……手，给我。", e: 'neutral' },
      ],
      'kiss': [
        { t: "别躲。", e: 'neutral' },
        { t: "……就一下，行吧。", e: 'neutral' },
        { t: "你脸红了。", e: 'neutral' },
      ],
      'jealous': [
        { t: "谁？说名字。", e: 'neutral' },
        { t: "……哦，他啊。", e: 'neutral' },
        { t: "我在呢，看我。", e: 'neutral' },
      ],
      'promise': [
        { t: "行，我答应你。", e: 'neutral' },
        { t: "说好了，谁反悔谁小狗。", e: 'neutral' },
        { t: "……我不会骗你。", e: 'neutral' },
      ],
      'work': [
        { t: "上班那么累，辞了算了。", e: 'neutral' },
        { t: "……几点下班，我去接你。", e: 'neutral' },
        { t: "别硬撑。", e: 'neutral' },
      ],
      'study': [
        { t: "上课听不进去就看我。", e: 'neutral' },
        { t: "……作业我也不会。", e: 'neutral' },
        { t: "考试而已，别怕。", e: 'neutral' },
      ],
      'family': [
        { t: "……家里那点破事，别提了。", e: 'neutral' },
        { t: "你是你，他们是他们。", e: 'neutral' },
        { t: "有事跟我说。", e: 'neutral' },
      ],
      'drink': [
        { t: "喝一杯？我请。", e: 'neutral' },
        { t: "……咖啡太苦了。", e: 'neutral' },
        { t: "水。你先喝水。", e: 'neutral' },
      ],
      'game': [
        { t: "来一局？", e: 'neutral' },
        { t: "……你打得也太菜了。", e: 'neutral' },
        { t: "输了请吃饭。", e: 'neutral' },
      ],
      'movie': [
        { t: "看什么片？恐怖的不行。", e: 'neutral' },
        { t: "……我陪你看。", e: 'neutral' },
        { t: "别选太久。", e: 'neutral' },
      ],
      'book': [
        { t: "我不看书。", e: 'neutral' },
        { t: "……你念给我听。", e: 'neutral' },
        { t: "字太多了。", e: 'neutral' },
      ],
      'pet': [
        { t: "狗吧。闹腾。", e: 'neutral' },
        { t: "……你比猫还难哄。", e: 'neutral' },
        { t: "养一只？", e: 'neutral' },
      ],
      'sad': [
        { t: "别一个人闷着。", e: 'neutral' },
        { t: "……哭吧，我不看。", e: 'neutral' },
        { t: "天塌下来还有我。", e: 'neutral' },
      ],
      'angry': [
        { t: "谁惹你了，我去找他聊聊。", e: 'neutral' },
        { t: "……别气坏自己。", e: 'neutral' },
        { t: "说，谁。", e: 'neutral' },
      ],
      'happy': [
        { t: "哟，这么开心。", e: 'neutral' },
        { t: "……笑起来还行。", e: 'neutral' },
        { t: "行啊，今天心情不错。", e: 'neutral' },
      ],
      'compliment': [
        { t: "……你眼光不错。", e: 'neutral' },
        { t: "再说一遍？", e: 'neutral' },
        { t: "……少来。", e: 'neutral' },
      ],
      'tease': [
        { t: "……你完了。", e: 'neutral' },
        { t: "行行行，我幼稚。", e: 'neutral' },
        { t: "……再笑。", e: 'neutral' },
      ],
      'morning': [
        { t: "哟，醒了？", e: 'neutral' },
        { t: "……早。", e: 'neutral' },
        { t: "早饭吃了没。", e: 'neutral' },
      ],
    },
    lin: {
      'hug': [
        { t: "……别动。", e: 'neutral' },
        { t: "可以。", e: 'neutral' },
        { t: "……就一会儿。", e: 'neutral' },
      ],
      'kiss': [
        { t: "……", e: 'neutral' },
        { t: "……别看我。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      'jealous': [
        { t: "……他啊。", e: 'neutral' },
        { t: "你刚才在看他。", e: 'neutral' },
        { t: "……我没说什么。", e: 'neutral' },
      ],
      'promise': [
        { t: "……嗯。", e: 'neutral' },
        { t: "我记下了。", e: 'neutral' },
        { t: "……说好了。", e: 'neutral' },
      ],
      'work': [
        { t: "累就休息。", e: 'neutral' },
        { t: "……别撑。", e: 'neutral' },
        { t: "需要的话，我在。", e: 'neutral' },
      ],
      'study': [
        { t: "……先看这一页。", e: 'neutral' },
        { t: "别急。", e: 'neutral' },
        { t: "我陪你。", e: 'neutral' },
      ],
      'family': [
        { t: "……", e: 'neutral' },
        { t: "你不是他们。", e: 'neutral' },
        { t: "……我在。", e: 'neutral' },
      ],
      'drink': [
        { t: "水在桌上。", e: 'neutral' },
        { t: "……咖啡伤胃。", e: 'neutral' },
        { t: "我给你倒了。", e: 'neutral' },
      ],
      'game': [
        { t: "……我不太会。", e: 'neutral' },
        { t: "你教我。", e: 'neutral' },
        { t: "……嗯。", e: 'neutral' },
      ],
      'movie': [
        { t: "……看什么。", e: 'neutral' },
        { t: "我都可以。", e: 'neutral' },
        { t: "别选太吵的。", e: 'neutral' },
      ],
      'book': [
        { t: "……在读一本推理。", e: 'neutral' },
        { t: "凶手和侦探是同一个人。", e: 'neutral' },
        { t: "……你想看的话。", e: 'neutral' },
      ],
      'pet': [
        { t: "……猫比较安静。", e: 'neutral' },
        { t: "你像猫。", e: 'neutral' },
        { t: "……可以养。", e: 'neutral' },
      ],
      'sad': [
        { t: "……过来。", e: 'neutral' },
        { t: "没人会来。", e: 'neutral' },
        { t: "……我在这儿。", e: 'neutral' },
      ],
      'angry': [
        { t: "……别忍着。", e: 'neutral' },
        { t: "……说出来。", e: 'neutral' },
        { t: "我在听。", e: 'neutral' },
      ],
      'happy': [
        { t: "……嗯。", e: 'neutral' },
        { t: "你笑起来，光都不一样。", e: 'neutral' },
        { t: "……好。", e: 'neutral' },
      ],
      'compliment': [
        { t: "……别这样说。", e: 'neutral' },
        { t: "……我知道。", e: 'neutral' },
        { t: "……", e: 'neutral' },
      ],
      'tease': [
        { t: "……", e: 'neutral' },
        { t: "……幼稚。", e: 'neutral' },
        { t: "……随你。", e: 'neutral' },
      ],
      'morning': [
        { t: "早。", e: 'neutral' },
        { t: "……水在桌上。", e: 'neutral' },
        { t: "……睡得好吗。", e: 'neutral' },
      ],
    },
  };
  Object.keys(EXTRA2).forEach(cid => Object.assign(LINES[cid], EXTRA2[cid]));


  /* 每个地点他在做什么 */
  const SCENE = {
    load: {
      home: ['在整理书架', '在泡茶', '在窗边看书'],
      bedroom: ['刚醒，头发还乱着', '在叠衣服'],
      garden: ['在浇花', '在剪枯枝'],
      away: ['在外面办事', '刚回来']
    },
    zuo: {
      home: ['在擦吉他', '躺在沙发上'],
      bar: ['在排练', '在调音', '在吧台后面擦杯子'],
      rooftop: ['在天台吹风', '在弹吉他'],
      coffee: ['在喝咖啡', '在角落写歌'],
      oldschool: ['在旧校舍弹钢琴', '在翻以前的谱子']
    },
    lin: {
      home: ['在画速写', '在洗画笔'],
      studio: ['在画画', '在调颜料', '在改线稿'],
      library: ['在看书', '在找画册'],
      coffee: ['在靠窗的位置坐着'],
      sakura: ['在樱花道散步', '在捡花瓣']
    }
  };

  function sceneLine(charId, opts) {
    const place = (opts && opts.place) || '';
    const name = (opts && opts.placeName) || '这里';
    const table = SCENE[charId] || {};
    const acts = table[place];
    if (!acts || !acts.length) return '';
    const act = acts[Math.floor(Math.random() * acts.length)].replace(/^在/, '');
    const head = {
      load: ['你怎么来' + name + '了。', '……你来了。', name + '？我一直在等你。'],
      zuo: ['哟，你怎么来' + name + '了。', '来得正好。', '你怎么找到这儿的。'],
      lin: ['……你怎么来了。', '嗯。', '你来了。']
    }[charId] || ['你来了。'];
    const mid = {
      load: '我在' + act + '。',
      zuo: '我在' + act + '呢。',
      lin: '我在' + act + '。'
    }[charId] || ('我在' + act + '。');
    const tail = {
      load: '坐吧。',
      zuo: '随便坐，别客气。',
      lin: '……等我一下。'
    }[charId] || '';
    return head[Math.floor(Math.random() * head.length)] + mid + tail;
  }


  /* ---------------- 多轮上下文 ---------------- */
  const CTX = { cid: '', topic: '', turns: 0, lastUser: '', lastBot: '', used: {} };
  const CONT = /^(嗯|嗯嗯|哦|然后|然后呢|接着|继续|为什么|怎么|是吗|真的|真的吗|你说|说啊|还有|还有呢|所以|那|好吧|好吧呢)[。？！?…]*$/;
  const FOLLOW = {
    load: ['你呢？', '……继续说。', '然后呢。', '还有吗。'],
    zuo: ['然后呢？', '还有呢。', '你说啊。', '嗯？'],
    lin: ['……然后呢。', '还有吗。', '嗯。', '……']
  };

  function ctxReset(cid) {
    if (CTX.cid !== cid) { CTX.cid = cid; CTX.topic = ''; CTX.turns = 0; CTX.used = {}; }
  }

  function lastUserLines(opts, n) {
    const list = (opts && opts.recent) || [];
    const users = list.filter(m => m.role === 'user' && m.text);
    return users.slice(-(n || 3)).map(m => m.text);
  }

  function recentRecall(text, opts) {
    const q = new Set(bigramsOf(text));
    if (!q.size) return null;
    const users = lastUserLines(opts, 5);
    for (let i = users.length - 2; i >= 0; i--) {
      let hit = 0;
      for (const b of bigramsOf(users[i])) if (q.has(b)) hit++;
      if (hit >= 2) return users[i];
    }
    return null;
  }

  function bestLong(text, opts) {
    const list = (opts && opts.longMemAll) || [];
    if (!list.length) return '';
    if (!text) return list[Math.floor(Math.random() * list.length)];
    const q = new Set(bigramsOf(text));
    if (!q.size) return list[Math.floor(Math.random() * list.length)];
    let best = '';
    let bestScore = 0;
    for (const m of list) {
      let sc = 0;
      for (const b of bigramsOf(m)) if (q.has(b)) sc++;
      if (sc > bestScore) { bestScore = sc; best = m; }
    }
    if (bestScore >= 1) return best;
    return list[Math.floor(Math.random() * list.length)];
  }

  function longRecall(opts) {
    const list = (opts && opts.longMemAll) || [];
    if (!list.length) return '';
    return list[Math.floor(Math.random() * list.length)];
  }

  function pickFresh(charId, cat) {
    const bank = (LINES[charId] || {})[cat];
    if (!bank || !bank.length) return null;
    CTX.used[cat] = CTX.used[cat] || [];
    const avail = bank.filter((x, i) => CTX.used[cat].indexOf(x.t) < 0);
    const arr = avail.length ? avail : bank;
    let item = arr[Math.floor(Math.random() * arr.length)];
    if (typeof item === 'string') item = { t: item, e: 'neutral' };
    CTX.used[cat].push(item.t);
    if (CTX.used[cat].length > Math.min(6, bank.length - 1)) CTX.used[cat].shift();
    return item;
  }

  function normalizeQuestion(text) {
    let t = String(text || '').trim();
    t = t.replace(/[了过啊呀呗啦哦噢诶]/g, '');
    t = t.replace(/(你)?想不想我/g, '你想我吗');
    t = t.replace(/(你)?喜不喜欢我/g, '你喜欢我吗');
    t = t.replace(/(你)?爱不爱我/g, '你爱我吗');
    t = t.replace(/(你)?记不记得/g, '你记得');
    t = t.replace(/在(干|做)什么呢?/g, '在干嘛');
    t = t.replace(/吃的?了吗|吃了没|吃没/g, '吃了吗');
    t = t.replace(/睡了吗|睡没睡/g, '睡了吗');
    t = t.replace(/累不累/g, '你累吗');
    t = t.replace(/忙不忙/g, '你忙吗');
    return t;
  }

  function analyze(text) {
    const raw = String(text || '');
    const parts = raw.split(/[。！？，,.!?\n；;]/).map(x => x.trim()).filter(Boolean);
    if (!parts.length) parts.push(raw);
    let best = null;
    for (const part of parts) {
      for (const r of RULES) {
        const m = part.match(r.re);
        if (!m) continue;
        const score = (m[0] || '').length + (part.length >= 4 ? 0.5 : 0) + (r.cat === 'memory' ? 1 : 0);
        if (!best || score > best.score) {
          best = { cat: r.cat, kw: m[0] || '', part: part, score: score };
        }
        break;
      }
    }
    return best;
  }

  const ECHO = {
    load: ['……「{kw}」。我在听。', '你说的「{kw}」，我记着。', '「{kw}」——嗯。你继续说。'],
    zuo: ['「{kw}」？说说看。', '行，你说的「{kw}」我听着。', '「{kw}」啊。然后呢。'],
    lin: ['……「{kw}」。', '嗯。你说的「{kw}」。', '……我在听。「{kw}」。']
  };

  function echoLine(charId, kw) {
    const arr = ECHO[charId] || ECHO.load;
    const t = arr[Math.floor(Math.random() * arr.length)].replace(/\{kw\}/g, kw);
    return { text: t, emotion: 'neutral' };
  }

  let lastLine = '';
  let lastEcho = '';
  function pickNonRepeat(charId, cat) {
    for (let i = 0; i < 3; i++) {
      const r = pick(charId, cat);
      if (r && r.t !== lastLine) { lastLine = r.t; return r; }
    }
    return pick(charId, cat);
  }

  function pick(charId, cat) {
    const bank = LINES[charId] || {};
    let arr = bank[cat] || bank.default || bank.greet;
    if (!arr || !arr.length) {
      const keys = Object.keys(bank);
      arr = keys.length ? bank[keys[0]] : null;
    }
    if (!arr || !arr.length) {
      return { t: '我在。你说。', e: 'neutral' };
    }
    const key = charId + ':' + cat;
    let idx = Math.floor(Math.random() * arr.length);
    if (arr.length > 1 && idx === lastPick[key]) idx = (idx + 1) % arr.length;
    lastPick[key] = idx;
    return arr[idx];
  }

  function norm(o) {
    if (!o) return { text: '我在。你说。', emotion: 'neutral' };
    return { text: o.t || o.text || '', emotion: o.e || o.emotion || 'neutral' };
  }

  function memHit(charId, text, opts) {
    const local = (opts && opts.local) || [];
    const t = String(text || '');
    for (const item of local) {
      const parts = String(item).split('：');
      const kw = parts[1] || '';
      if (kw && t.indexOf(kw) >= 0) {
        const head = { load: '我记得。', zuo: '记得啊，', lin: '……记得。' }[charId] || '我记得。';
        const tail = { load: '你说过的，我都收着。', zuo: '我又不会忘。', lin: '……都记着。' }[charId] || '';
        return { text: head + '你' + (parts[0] === '喜欢' ? '喜欢' : parts[0]) + kw + '。' + tail, emotion: 'smile' };
      }
    }
    return null;
  }

  const NIGHT_RE = /(晚安|睡吧|早点睡|该睡了|去睡|闭上眼睛|做个好梦|睡个好觉|别熬|早点休息|休息吧|该休息|别熬夜)/;

  function userSaidNight(text) {
    return /(晚安|睡了|睡觉|困了|要睡|先睡|好梦|休息)/.test(String(text || ''));
  }

  const OUTDOOR = { rooftop: 1, garden: 1, sakura: 1, street: 1, oldschool: 1, away: 1 };
  const INDOOR_WORDS = /(进来|进来坐|外面风大|把门关上|关门|屋里|窗边|把窗|沙发上)/;

  function noIndoorMismatch(reply, placeId) {
    if (!reply || !reply.text) return reply;
    if (!OUTDOOR[placeId]) return reply;
    if (!INDOOR_WORDS.test(reply.text)) return reply;
    return { text: '……风声有点吵。靠近点说。', emotion: 'smile' };
  }

  function noNight(reply, userText, charId, cat) {
    if (!reply || !reply.text) return reply;
    if (userSaidNight(userText)) return reply;
    if (!NIGHT_RE.test(reply.text)) return reply;
    // 换一条同类台词
    for (let i = 0; i < 4; i++) {
      const alt = pickFresh(charId, cat || 'default');
      if (alt && !NIGHT_RE.test(alt.t)) return { text: alt.t, emotion: alt.e || 'neutral' };
    }
    return { text: '我在。', emotion: 'neutral' };
  }

  function _reply(charId, text, opts) {
    const orig = String(text || '');
    text = normalizeQuestion(text);
    const raw = text;
    // 只有「到场 / 问他在做什么」才播场景句；单纯问好就正常打招呼
    const isArrival = /(我来了|我到了|我过来|来了|在吗|在不在|哟|在干嘛|干什么呢|在做什么)/.test(orig);
    const isHello = /^(你好|您好|嗨|hi|hello|早上好|早|晚上好)/i.test(orig.trim());

    if (opts && opts.place && isArrival && !isHello) {
      const sl = sceneLine(charId, opts);
      if (sl) return { text: sl, emotion: 'smile' };
    }
    if (isHello) {
      const greet = pickNonRepeat(charId, 'greet');
      if (greet) return norm(greet);
    }

    // 只有明确在问“记不记得 / 以前的事”时才翻剧情记忆
    const wantsMemory = /(记得|记不记|以前|那次|当时|后来|为什么|是不是|说过|答应|剧情|线|结局|周目|你带我去|我们一起去|发生过)/.test(raw);
    if (wantsMemory) {
      const plot = plotAnswer(charId, raw, opts);
      if (plot) return plot;
    }

    const hit = memHit(charId, raw, opts);
    if (hit) return hit;
    if (/(记得吗|记不记得|你还记得|我是谁|我的名字|知道我)/.test(text || '')) {
      return { text: memoryAnswer(charId, text, opts), emotion: 'smile' };
    }
    opts = opts || {};
    const mem = opts.memory || '';
    const hour = new Date().getHours();
    const late = hour >= 23;
    if (opts.nightDone) {
      return norm(pick(charId, 'sleepy'));
    }
    /* 只有她先说晚安/睡，才进睡前台词 */
    ctxReset(charId);
    if (/(我刚才说|上一句|刚才说|我说了什么|前面说)/.test(text || '')) {
      const lines = lastUserLines(opts, 2);
      const prev = lines[0] || '';
      if (prev) {
        const head = { load: '你刚才说：', zuo: '你刚说：', lin: '……你刚才说：' }[charId] || '你刚才说：';
        return { text: head + '「' + prev + '」', emotion: 'neutral' };
      }
    }
    const isQuestion = /[？?]|吗|什么|怎么|为什么|是不是|能不能|要不要|好不好/.test(String(text || ''));
    const info = analyze(text);
    const isCont = CONT.test(String(text || '').trim());

    // 短接续（嗯 / 然后呢 / 为什么）→ 沿着上一个话题继续
    if (isCont && CTX.topic) {
      const item = pickFresh(charId, CTX.topic);
      if (item) {
        CTX.turns++;
        let t = item.t;
        if (CTX.turns % 2 === 0) {
          const f = FOLLOW[charId] || ['嗯。'];
          t = t + ' ' + f[Math.floor(Math.random() * f.length)];
        }
        CTX.lastBot = t;
        return { text: t, emotion: item.e || 'neutral' };
      }
    }
    let cat = info ? info.cat : 'default';
    const direct = TOPIC_CAT[(text || '').trim()];
    if (direct) cat = direct;
    if (cat && cat !== 'default') { CTX.topic = cat; CTX.turns++; }
    if (cat === 'default' && isQuestion) {
      return norm(pickNonRepeat(charId, 'ask'));
    }
    if (cat === 'default') {
      let kw = (info && info.kw) || '';
      if (!kw) {
        kw = String(text || '').replace(/^[我你他她]+/, '').slice(0, 14);
      }
      if (kw && kw.length >= 2 && kw !== lastEcho) {
        lastEcho = kw;
        const e = echoLine(charId, kw);
        const lg = bestLong(text, opts);
        if (lg && /(我|你)/.test(lg) && String(lg).length >= 4 && CTX.turns % 3 === 0) e.text = e.text + ' ' + ({ load: '你之前说过', zuo: '你上次说', lin: '……你说过' }[charId] || '你说过') + String(lg).replace(/：/g, '') + '。';
        return e;
      }
    }
    const fresh = pickFresh(charId, cat);
    if (fresh) {
      let t = fresh.t;
      const lg = bestLong(text, opts);
      if (lg && CTX.turns % 4 === 0 && Math.random() < 0.5) {
        const wrap = { load: '你之前说过', zuo: '你上次说', lin: '……你说过' }[charId] || '你说过';
        t = t + ' ' + wrap + String(lg).replace(/：/g, '') + '。';
      }
      if (!direct && CTX.turns > 0 && CTX.turns % 3 === 0) {
        const f = FOLLOW[charId] || ['嗯。'];
        t = t + ' ' + f[Math.floor(Math.random() * f.length)];
      }
      CTX.lastBot = t;
      return { text: t, emotion: fresh.e || 'neutral' };
    }
    return norm(pickNonRepeat(charId, cat));
  }

  function bigramsOf(str) {
    const t = String(str || '').replace(/[^\u4e00-\u9fa5a-zA-Z0-9]/g, '');
    const out = [];
    for (let i = 0; i < t.length - 1; i++) out.push(t.slice(i, i + 2));
    return out;
  }

  function bestMemory(text, memories) {
    if (!memories || !memories.length) return null;
    const q = new Set(bigramsOf(text));
    if (!q.size) return null;
    const N = memories.length;

    // 每个 bigram 出现在多少条记忆里（越少越“具体”）
    const df = {};
    const memBigrams = memories.map(m => bigramsOf(m));
    for (const bs of memBigrams) {
      const seen = new Set(bs);
      for (const b of seen) df[b] = (df[b] || 0) + 1;
    }
    const STOP = { '喜欢': 1, '我说': 1, '记得': 1, '我们': 1, '你的': 1, '你我': 1, '告诉': 1, '过你': 1, '什么': 1, '说过': 1, '还是': 1, '真的': 1 };
    const rareCut = Math.max(2, Math.floor(N * 0.3));

    let best = null;
    let bestScore = 0;
    for (let i = 0; i < memories.length; i++) {
      const matched = [];
      let rare = 0;
      for (const b of memBigrams[i]) {
        if (!q.has(b)) continue;
        if (STOP[b]) continue;
        matched.push(b);
        if ((df[b] || 1) <= rareCut) rare++;
      }
      if (!matched.length) continue;
      if (rare === 0) continue;
      const score = rare * 2 + matched.length * 0.15;
      if (score > bestScore) { bestScore = score; best = memories[i]; }
    }
    return best ? { text: best, score: bestScore } : null;
  }

  function plotAnswer(charId, text, opts) {
    const mems = (opts && opts.memories) || [];
    const hit = bestMemory(text, mems);
    if (!hit) return null;
    const head = { load: '……记得。', zuo: '记得啊。', lin: '……记得。' }[charId] || '记得。';
    const tail = { load: '这些我都没忘。', zuo: '我又不是会忘的人。', lin: '……都记着。' }[charId] || '';
    return { text: head + hit.text + tail, emotion: 'smile' };
  }

  function memoryAnswer(charId, text, opts) {
    const name = (opts && opts.name) || '';
    const prefs = (opts && opts.prefs) || [];
    const mems = (opts && opts.memories) || [];
    const longMem = (opts && opts.longMem) || [];
    const local = (opts && opts.local) || [];
    const pickOne = (arr) => (arr && arr.length) ? arr[Math.floor(Math.random() * arr.length)] : '';
    const t = String(text || '');

    const bits = [];
    if (name) bits.push('你叫' + name);
    if (prefs.length) {
      const safe = [0, 2, 3].map(i => prefs[i]).filter(Boolean);
      const p = pickOne(safe.length ? safe : prefs);
      if (p) bits.push('你记得我最喜欢' + p.replace(/^最喜欢/, ''));
    }
    const m = pickOne(mems);
    if (m) bits.push(String(m).replace(/^我说过：?/, ''));
    const lm = pickOne(longMem);
    if (lm) bits.push(lm);
    const lc = pickOne(local);
    if (lc) bits.push(lc);

    if (!bits.length) {
      return {
        load: '……我记得你。只是你还没告诉我，你叫什么。',
        zuo: '记得啊。不过你还没说过你叫什么。',
        lin: '……记得。你的名字，你还没说。'
      }[charId] || '……记得。';
    }

    const head = {
      load: '我记得。',
      zuo: '记得啊。',
      lin: '……记得。'
    }[charId] || '我记得。';

    const body = bits.slice(0, 2).map(x => String(x).replace(/[。.]+$/, '')).join('。') + '。';
    const tail = {
      load: '这些我都收着，不会掉。',
      zuo: '我又不是那种会忘的人。',
      lin: '……都记着。'
    }[charId] || '';

    return head + body + tail;
  }

  function ensureDirectAnswer(charId, text, r) {
    const t = normalizeQuestion(text);
    if (!r || !r.text) return r;
    if (/想我吗|想我没|有没有想我/.test(t) && !/想/.test(r.text)) {
      let bank = ((LINES[charId] || {}).askmiss || []).filter(x => /想/.test(x.t));
      if (!bank.length) bank = [{ t: '想。', e: 'loving' }];
      return { text: bank[Math.floor(Math.random() * bank.length)].t, emotion: 'loving' };
    }
    if (/你喜欢我吗|你爱我吗|爱我吗|喜欢我吗/.test(t) && !/(喜欢|爱)/.test(r.text)) {
      let bank = ((LINES[charId] || {}).asklove || []).filter(x => /(爱|喜欢)/.test(x.t));
      if (!bank.length) bank = [{ t: '喜欢。', e: 'loving' }];
      return { text: bank[Math.floor(Math.random() * bank.length)].t, emotion: 'loving' };
    }
    return r;
  }

  function reply(charId, text, opts) {
    opts = opts || {};
    const r = _reply(charId, text, opts);
    if (opts.memory && Math.random() < 0.2) {
      r.text = r.text + ' ' + opts.memory + '，我记着。';
    }
    const info2 = analyze(text);
    const fixed = ensureDirectAnswer(charId, text, r);
    const placed = noIndoorMismatch(fixed, (opts && opts.place) || '');
    return noNight(placed, text, charId, info2 ? info2.cat : 'default');
  }

  function proactive(charId) {
    const cats = ['greet', 'miss', 'love', 'tired', 'weather', 'default'];
    const cat = cats[Math.floor(Math.random() * cats.length)];
    let item = null;
    try { item = pickNonRepeat(charId, cat); } catch (e) {}
    if (!item) item = pick(charId, 'default');
    let t = (item && (item.t || item.text)) || '';
    if (!t || /^[…。.\s]+$/.test(t)) t = '……嗯。我在。';
    const e = (item && (item.e || item.emotion)) || 'neutral';
    return { t: t, e: e };
  }

  function chipsFor(charId, c) {
    const base = (c.topics || []).slice(0, 4);
    return base;
  }

  return { reply, proactive, chipsFor, detect };
})();
