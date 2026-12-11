/**
 * بنك الجمل — 80 جملة على 11 لحظة (نسخة 3).
 * الحقول: id · moment · text · uses_name · emoji · text_no_name · source
 * الجمل اللي uses_name بتتستبدل {name} بالاسم الأول، وtext_no_name احتياطي لو الاسم فاضي.
 */
export const BANK = [
 {
  "id": "laziness_1",
  "moment": "session_start",
  "text": "خمس دقايق بس. لو مش عايز تكمل بعدهم، سيبها.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "laziness_4",
  "moment": "session_start",
  "text": "مش محتاج تحمس. محتاج تقعد على الكرسي وتفتح الكتاب.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "motivation_1",
  "moment": "session_start",
  "text": "{name}، أول عشر دقايق أصعب حاجة. ابدأ وهي هتعدي.",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "أول عشر دقايق أصعب حاجة. ابدأ وهي هتعدي."
 },
 {
  "id": "motivation_4",
  "moment": "session_start",
  "text": "{name}، الجاهزية بتيجي وانت شغال، مش قبل ما تبدأ.",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "الجاهزية بتيجي وانت شغال، مش قبل ما تبدأ."
 },
 {
  "id": "passion_1",
  "moment": "session_start",
  "text": "فكر في الحاجة اللي بتشدك في المادة دي، وابدأ منها.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "passion_3",
  "moment": "session_start",
  "text": "خلي عندك سؤال انت عايز تعرف إجابته، وذاكر عشان توصل له.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "passion_5",
  "moment": "session_start",
  "text": "المادة اللي مش بتحبها غالبًا اللي لسه محدش شرحهالك صح.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "scripture_1",
  "moment": "session_start",
  "text": "وَأَن لَّيْسَ لِلْإِنسَٰنِ إِلَّا مَا سَعَىٰ",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "النجم: 39"
  }
 },
 {
  "id": "scripture_5",
  "moment": "session_start",
  "text": "مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُفَقِّهْهُ فِي الدِّينِ",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "hadith",
   "display": "البخاري: 71"
  }
 },
 {
  "id": "start_phone",
  "moment": "session_start",
  "text": "حط التليفون في أوضة تانية. الجلسة دي ليك انت.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "start_resume",
  "moment": "session_start",
  "text": "افتح على الصفحة اللي وقفت عندها. متبدأش من الأول كل مرة.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "start_where",
  "moment": "session_start",
  "text": "مش لازم تبدأ من أول المنهج. ابدأ من الحتة اللي شايل همها.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "frustration_4",
  "moment": "mid_session",
  "text": "حاسس إنك مش فاهم؟ ده مش غباء، ده إنك لسه في النص.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "joke_2",
  "moment": "mid_session",
  "text": "{name}، لو التركيز بيتباع بالكيلو، كنا اشترينا منه.",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "لو التركيز بيتباع بالكيلو، كنا اشترينا منه."
 },
 {
  "id": "joke_5",
  "moment": "mid_session",
  "text": "لو النوم كان مادة، كنا جبنا الدرجة النهائية من غير مذاكرة.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "laziness_3",
  "moment": "mid_session",
  "text": "قوم اغسل وشك وارجع، وأنا مستنيك.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "motivation_3",
  "moment": "mid_session",
  "text": "اللي عملته لحد دلوقتي مش قليل. كمّل عليه شوية.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "motivation_5",
  "moment": "mid_session",
  "text": "انت مش لازم تخلص كل حاجة النهاردة. خلّص الجزء اللي قدامك.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "passion_2",
  "moment": "mid_session",
  "text": "{name}، لما تلاقي اللي بتحبه في الموضوع، المذاكرة بتبقى شكل تاني.",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "لما تلاقي اللي بتحبه في الموضوع، المذاكرة بتبقى شكل تاني."
 },
 {
  "id": "passion_4",
  "moment": "mid_session",
  "text": "افتكر آخر حاجة فهمتها لوحدك. اللحظة دي هي السبب اللي انت هنا عشانه.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "scripture_2",
  "moment": "mid_session",
  "text": "وَقُل رَّبِّ زِدْنِى عِلْمًۭا",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "طه: 114"
  }
 },
 {
  "id": "surprise_5",
  "moment": "mid_session",
  "text": "قوم اشرب مية وارجع. مش هزار، ده بيفرق فعلاً.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "mid_explain",
  "moment": "mid_session",
  "text": "الفهم بييجي وانت بتشرح لنفسك. قول اللي فهمته بصوت واطي.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "mid_recall",
  "moment": "mid_session",
  "text": "اقفل النوتة وافتكر اللي فهمته من غير ما تبص. اللي هتنساه هو اللي محتاج مراجعة.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "mid_skip",
  "moment": "mid_session",
  "text": "لو قعدت تفهم نفس الفقرة تالت مرة، سيبها وارجعلها بعدين.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "mid_tired",
  "moment": "mid_session",
  "text": "لو دماغك ساحت، ده مش دليل إنك مش فاهم. ده دليل إنك شغال بقالك شوية.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "frustration_3",
  "moment": "break",
  "text": "تعبت؟ طبيعي. ارتاح شوية والجلسة مستنياك.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "joke_3",
  "moment": "break",
  "text": "الكتاب ده بيبصلي من ساعة وأنا ببصله. مين فينا هيستسلم الأول؟",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "joke_4",
  "moment": "break",
  "text": "انا مش بعندك، بس الكتاب ده مش هيفتح لوحده.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "laziness_5",
  "moment": "break",
  "text": "البريك ده مش هيكمل لوحده. قوم قبل ما يبقى نوم.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "surprise_2",
  "moment": "break",
  "text": "سؤال عشوائي: آخر حاجة اتعلمتها وانت مش بذاكر؟",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "surprise_4",
  "moment": "break",
  "text": "سؤال: لو عندك ساعة فاضية النهاردة، هتعمل فيها إيه؟",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "brk_left",
  "moment": "break",
  "text": "فاضل جزء صغير. ارتاح ورجع كمّله.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "brk_move",
  "moment": "break",
  "text": "قوم من الكرسي. الراحة اللي بتتحرك فيها بترجّع التركيز أسرع.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "brk_phone",
  "moment": "break",
  "text": "بلاش تفتح حاجة على التليفون. الراحة اللي بتسحبك بتبوّظ اللي بعدها.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "brk_right",
  "moment": "break",
  "text": "الراحة جزء من الجلسة، مش مكافأة. خدها كاملة.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_brain",
  "moment": "session_end",
  "text": "ده وقت تقفل. المخ بيرتب اللي ذاكرته وانت مش شايف.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_done",
  "moment": "session_end",
  "text": "خلصت جلسة. مفيش حاجة تانية مطلوبة منك دلوقتي.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_enough",
  "moment": "session_end",
  "text": "خلصت اللي قدرت عليه. ده اللي بيفرق على المدى الطويل.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_logged",
  "moment": "session_end",
  "text": "الجلسة قفلت. اللي عملته النهاردة اتسجل، ومش لازم تزوده.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_more",
  "moment": "session_end",
  "text": "لو لسه فيك نفس، ابدأ جلسة تانية. لو لأ، ارتاح.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_move",
  "moment": "session_end",
  "text": "قفلت. شيل الكتاب من قدامك وابعد عن المكتب شوية.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_nocompare",
  "moment": "session_end",
  "text": "خلصت. متقارنش نفسك باللي عملته امبارح. كل يوم لوحده.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_note",
  "moment": "session_end",
  "text": "سجل ملاحظة صغيرة قبل ما تقوم: هتبدأ منين المرة الجاية.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_saved",
  "moment": "session_end",
  "text": "قفلت. اللي كتبته في الشات والملف لسه محفوظ.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_tomorrow",
  "moment": "session_end",
  "text": "اللي مش فهمته سيبه لبكرة. مش هيتحل وانت تعبان.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_unfocused",
  "moment": "session_end",
  "text": "لو حسيت إنك كنت مش مركز، عادي. الجلسة الجاية لحاجة واحدة بس.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_water",
  "moment": "session_end",
  "text": "قفلت. اشرب حاجة واقف شوية، وبعدها شوف يومك.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "frustration_1",
  "moment": "after_gap",
  "text": "اللي حصل مش مقياس ليك. يوم وحش، وخلاص.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "frustration_2",
  "moment": "after_gap",
  "text": "{name}، خد نفس. مش كل محاولة لازم تطلع صح من أول مرة.",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "خد نفس. مش كل محاولة لازم تطلع صح من أول مرة."
 },
 {
  "id": "frustration_5",
  "moment": "after_gap",
  "text": "اليوم الوحش مش هيفضل وحش. ذاكر اللي تقدر عليه واقفل.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "laziness_2",
  "moment": "after_gap",
  "text": "مش محتاج طاقة، محتاج تبدأ.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "motivation_2",
  "moment": "after_gap",
  "text": "مش لازم تكون فايق خالص. افتح الكتاب وشوف، والباقي هيمشي.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "scripture_3",
  "moment": "after_gap",
  "text": "احْرِصْ عَلَى مَا يَنْفَعُكَ وَاسْتَعِنْ بِاللَّهِ وَلاَ تَعْجِزْ",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "hadith",
   "display": "رواه مسلم"
  }
 },
 {
  "id": "scripture_4",
  "moment": "after_gap",
  "text": "فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "الشرح: 5"
  }
 },
 {
  "id": "surprise_3",
  "moment": "after_gap",
  "text": "{name}، انت مش متأخر. لسه في وقت تبدأ.",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "انت مش متأخر. لسه في وقت تبدأ."
 },
 {
  "id": "celebration_2",
  "moment": "celebration_regular",
  "text": "جلسة كمان خلصت. اليوم ماشي في اتجاه واحد.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_1",
  "moment": "celebration_regular",
  "text": "خلصت الفترة دي كاملة. ده اللي بيفرق.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_2",
  "moment": "celebration_regular",
  "text": "الوقت ده بقى مذاكرة حقيقية مش نية.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_3",
  "moment": "celebration_regular",
  "text": "كل دقيقة في الفترة دي انت اللي عملتها.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_5",
  "moment": "celebration_regular",
  "text": "ده مش حظ. ده إنك قعدت.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_6",
  "moment": "celebration_regular",
  "text": "خلّصت فترة كاملة من غير ما تسيبها في النص.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_7",
  "moment": "celebration_regular",
  "text": "شغل حقيقي. الفترة الجاية بتبدأ بعد الراحة.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_8",
  "moment": "celebration_regular",
  "text": "حتى لو مش فاهم كل حاجة، انت قعدت واشتغلت.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_1",
  "moment": "celebration_big",
  "text": "الجلسة خلصت. قعدت من أولها لآخرها.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_2",
  "moment": "celebration_big",
  "text": "خلصتها. الجلسة دي بقت وراك.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_3",
  "moment": "celebration_big",
  "text": "كل دقيقة في الجلسة دي انت اللي عملتها.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_4",
  "moment": "celebration_big",
  "text": "قعدت وخلصت. ده أصعب حاجة في اليوم كله.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_5",
  "moment": "celebration_big",
  "text": "خلصت النهاردة اللي عليك. الباقي بكرة.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_6",
  "moment": "celebration_big",
  "text": "مفيش حد قعد مكانك غيرك. الجلسة دي شغلك انت.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_7",
  "moment": "celebration_big",
  "text": "متبصش للناقص. بص للي قعدت عمله في الجلسة دي.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_8",
  "moment": "celebration_big",
  "text": "خلصت. قوم اتمشى شوية قبل ما تفتح أي حاجة تانية.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "celebration_1",
  "moment": "celebration_first_today",
  "text": "{name}، أول جلسة النهاردة خلصت. أول واحدة هي اللي بتكسر اليوم.",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "أول جلسة النهاردة خلصت. أول واحدة هي اللي بتكسر اليوم."
 },
 {
  "id": "cel_first_today_2",
  "moment": "celebration_first_today",
  "text": "بدأت النهاردة. الباقي بيمشي أسهل بعد أول جلسة.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "celebration_4",
  "moment": "celebration_first_ever",
  "text": "دي أول جلسة ليك هنا. البداية أصعب حاجة، وانت عديتها.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_first_ever_2",
  "moment": "celebration_first_ever",
  "text": "أول جلسة ليك خلصت. اتعلم حاجة واحدة: انت بتقدر تقعد.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "celebration_5",
  "moment": "celebration_return",
  "text": "رجعت. ده أهم من إنك ما غبتش.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_return_2",
  "moment": "celebration_return",
  "text": "رجعت بعد غيبة. الرجوع أصعب من الاستمرار، وانت عملته.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "celebration_3",
  "moment": "celebration_weekly_goal",
  "text": "وصلت لهدف الأسبوع. ده شغل انت اللي عملته.",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_week_2",
  "moment": "celebration_weekly_goal",
  "text": "هدف الأسبوع اتحقق. متزودش عليه النهاردة، خدها راحة.",
  "uses_name": false,
  "emoji": false
 }
];
