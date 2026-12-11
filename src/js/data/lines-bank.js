/**
 * بنك الجمل — نسخة 4 (96 جملة على 11 لحظة).
 * الحقول: id · moment · text · uses_name · emoji · text_no_name · theme · source
 * uses_name: بدّل {name} بالاسم الأول. text_no_name احتياطي لو الاسم فاضي.
 * theme وemoji وsource التطبيق بيتجاهلهم (مش بيتعرض مصدر ولا رقم آية).
 */
export const BANK = [
 {
  "id": "laziness_1",
  "text": "خمس دقايق بس. لو مش عايز تكمل بعدهم، سيبها.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "laziness_4",
  "text": "مش محتاج تحمس. محتاج تقعد على الكرسي وتفتح الكتاب.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "motivation_1",
  "text": "{name}، أول عشر دقايق أصعب حاجة. بعدهم الجلسة بتمشي لوحدها.",
  "moment": "session_start",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "أول عشر دقايق أصعب حاجة. بعدهم الجلسة بتمشي لوحدها."
 },
 {
  "id": "motivation_4",
  "text": "{name}، الجاهزية بتيجي وانت شغال، مش قبل ما تبدأ.",
  "moment": "session_start",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "الجاهزية بتيجي وانت شغال، مش قبل ما تبدأ."
 },
 {
  "id": "passion_1",
  "text": "الحاجة اللي بتشدك في المادة دي هي أحسن مكان تبدأ منه.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "passion_5",
  "text": "المادة اللي مش بتحبها غالبًا لسه محدش شرحهالك صح.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "scripture_1",
  "text": "وَأَن لَّيْسَ لِلْإِنسَٰنِ إِلَّا مَا سَعَىٰ",
  "moment": "session_start",
  "theme": "scripture",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "النجم: 39",
   "segment": false,
   "full_text": "وَأَن لَّيْسَ لِلْإِنسَٰنِ إِلَّا مَا سَعَىٰ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "scripture_5",
  "text": "مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُفَقِّهْهُ فِي الدِّينِ",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "hadith",
   "display": "البخاري: 71"
  }
 },
 {
  "id": "ay_start_dua",
  "text": "قَالَ رَبِّ ٱشْرَحْ لِى صَدْرِى",
  "moment": "session_start",
  "theme": "scripture",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "طه: 25",
   "segment": false,
   "full_text": "قَالَ رَبِّ ٱشْرَحْ لِى صَدْرِى",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "poem_shabbi",
  "text": "ومن يتهيب صعود الجبال، يعش أبد الدهر بين الحفر",
  "moment": "session_start",
  "theme": "poem",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "poem",
   "display": "أبو القاسم الشابي"
  }
 },
 {
  "id": "start_phone",
  "text": "التليفون لو قعد جنبك هياخد الجلسة منك. سيبه في أوضة تانية.",
  "moment": "session_start",
  "theme": "action",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "start_plan",
  "text": "لو عارف هتعمل إيه في الفترة دي بالظبط، هتوصل أسرع.",
  "moment": "session_start",
  "theme": "action",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "start_resume",
  "text": "الجلسة بتبدأ من الصفحة اللي وقفت عندها، مش من الأول.",
  "moment": "session_start",
  "theme": "action",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "start_yesterday",
  "text": "الجزء اللي فهمته امبارح هو أحسن حاجة تبدأ بيها.",
  "moment": "session_start",
  "theme": "action",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "w_start_1",
  "text": "أصعب حاجة في المذاكرة إنك تبدأ، وأسهل حاجة إنك تكمّل.",
  "moment": "session_start",
  "theme": "wisdom",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "frustration_4",
  "text": "حاسس إنك مش فاهم؟ ده مش غباء، ده إنك لسه في النص.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "joke_2",
  "text": "{name}، لو التركيز بيتباع بالكيلو، كنا اشترينا منه.",
  "moment": "mid_session",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "لو التركيز بيتباع بالكيلو، كنا اشترينا منه."
 },
 {
  "id": "laziness_3",
  "text": "قوم اغسل وشك وارجع، وأنا مستنيك.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "motivation_3",
  "text": "اللي عملته لحد دلوقتي مش قليل، وفاضل شوية عليه.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "motivation_5",
  "text": "انت مش لازم تخلص كل حاجة النهاردة. الجزء اللي قدامك كفاية.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "passion_2",
  "text": "{name}، لما تلاقي اللي بتحبه في الموضوع، المذاكرة بتبقى شكل تاني.",
  "moment": "mid_session",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "لما تلاقي اللي بتحبه في الموضوع، المذاكرة بتبقى شكل تاني."
 },
 {
  "id": "passion_4",
  "text": "فاكر آخر حاجة فهمتها لوحدك؟ الجلسة دي بتزيد عليها.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "scripture_2",
  "text": "وَقُل رَّبِّ زِدْنِى عِلْمًۭا",
  "moment": "mid_session",
  "theme": "scripture",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "طه: 114",
   "segment": true,
   "full_text": "فَتَعَٰلَى ٱللَّهُ ٱلْمَلِكُ ٱلْحَقُّ ۗ وَلَا تَعْجَلْ بِٱلْقُرْءَانِ مِن قَبْلِ أَن يُقْضَىٰٓ إِلَيْكَ وَحْيُهُۥ ۖ وَقُل رَّبِّ زِدْنِى عِلْمًۭا",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "surprise_5",
  "text": "الجلسة دي محتاجة مية. قوم اشرب وارجع.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "ay_mid_sabr",
  "text": "إِنَّ ٱللَّهَ مَعَ ٱلصَّٰبِرِينَ",
  "moment": "mid_session",
  "theme": "scripture",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "البقرة: 153",
   "segment": true,
   "full_text": "يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوا۟ ٱسْتَعِينُوا۟ بِٱلصَّبْرِ وَٱلصَّلَوٰةِ ۚ إِنَّ ٱللَّهَ مَعَ ٱلصَّٰبِرِينَ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_mid_was",
  "text": "لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا",
  "moment": "mid_session",
  "theme": "scripture",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "البقرة: 286",
   "segment": true,
   "full_text": "لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا ٱكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَآ إِن نَّسِينَآ أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَآ إِصْرًۭا كَمَا حَمَلْتَهُۥ عَلَى ٱلَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِۦ ۖ وَٱعْفُ عَنَّا وَٱغْفِرْ لَنَا وَٱرْحَمْنَآ ۚ أَنتَ مَوْلَىٰنَا فَٱنصُرْنَا عَلَى ٱلْقَوْمِ ٱلْكَٰفِرِينَ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "mid_drift",
  "text": "لو قريت صفحة كاملة ومش فاكر منها حاجة، ده وقت راحة مش وقت قراية أكتر.",
  "moment": "mid_session",
  "theme": "doubt",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "mid_explain",
  "text": "الفهم بييجي وانت بتشرح لنفسك. جرّب تقول اللي فهمته بصوت واطي.",
  "moment": "mid_session",
  "theme": "method",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "mid_recall",
  "text": "لو قفلت النوتة وافتكرت من غير ما تبص، اللي هتنساه هو اللي محتاج مراجعة.",
  "moment": "mid_session",
  "theme": "method",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "mid_skip",
  "text": "لو قعدت تفهم نفس الفقرة تالت مرة، سيبها وارجعلها بعدين.",
  "moment": "mid_session",
  "theme": "doubt",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "mid_tired",
  "text": "لو دماغك ساحت، ده مش دليل إنك مش فاهم. ده دليل إنك شغال بقالك شوية.",
  "moment": "mid_session",
  "theme": "doubt",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "w_mid_1",
  "text": "الصبر مش إنك تستحمل. الصبر إنك تكمّل وانت مش مرتاح.",
  "moment": "mid_session",
  "theme": "wisdom",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "frustration_3",
  "text": "تعبت؟ طبيعي. ارتاح شوية والجلسة مستنياك.",
  "moment": "break",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "joke_3",
  "text": "الكتاب ده بيبصلي من ساعة وأنا ببصله. مين فينا هيستسلم الأول؟",
  "moment": "break",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "joke_4",
  "text": "انا مش بعندك، بس الكتاب ده مش هيفتح لوحده.",
  "moment": "break",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "laziness_5",
  "text": "البريك ده مش هيكمل لوحده. قوم قبل ما يبقى نوم.",
  "moment": "break",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "surprise_2",
  "text": "آخر حاجة اتعلمتها وانت مش بذاكر؟",
  "moment": "break",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "brk_left",
  "text": "فاضل جزء صغير. ارتاح ورجع كمّله.",
  "moment": "break",
  "theme": "rest",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "brk_move",
  "text": "الوقت اللي بتقوم فيه بترجع أسرع.",
  "moment": "break",
  "theme": "rest",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "brk_one",
  "text": "راحة واحدة كفاية. مش محتاج تفتح حاجة فيها.",
  "moment": "break",
  "theme": "rest",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "brk_phone",
  "text": "بلاش تفتح حاجة على التليفون. الراحة اللي بتسحبك بتبوّظ اللي بعدها.",
  "moment": "break",
  "theme": "rest",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "brk_right",
  "text": "الراحة جزء من الجلسة، مش مكافأة. خدها كاملة.",
  "moment": "break",
  "theme": "rest",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "w_brk_1",
  "text": "الراحة اللي بتحس فيها بالذنب مش راحة.",
  "moment": "break",
  "theme": "wisdom",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "ay_end_usr",
  "text": "سَيَجْعَلُ ٱللَّهُ بَعْدَ عُسْرٍۢ يُسْرًۭا",
  "moment": "session_end",
  "theme": "scripture",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "الطلاق: 7",
   "segment": true,
   "full_text": "لِيُنفِقْ ذُو سَعَةٍۢ مِّن سَعَتِهِۦ ۖ وَمَن قُدِرَ عَلَيْهِ رِزْقُهُۥ فَلْيُنفِقْ مِمَّآ ءَاتَىٰهُ ٱللَّهُ ۚ لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا مَآ ءَاتَىٰهَا ۚ سَيَجْعَلُ ٱللَّهُ بَعْدَ عُسْرٍۢ يُسْرًۭا",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "end_brain",
  "text": "ده وقت تقفل. المخ بيرتب اللي ذاكرته وانت مش شايف.",
  "moment": "session_end",
  "theme": "body",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_done",
  "text": "خلصت جلسة. مفيش حاجة تانية مطلوبة منك دلوقتي.",
  "moment": "session_end",
  "theme": "close",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_enough",
  "text": "خلصت اللي قدرت عليه. ده اللي بيفرق على المدى الطويل.",
  "moment": "session_end",
  "theme": "close",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_logged",
  "text": "الجلسة قفلت. اللي عملته النهاردة اتسجل، ومش لازم تزوده.",
  "moment": "session_end",
  "theme": "close",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_more",
  "text": "لو لسه فيك نفس، في جلسة تانية مستنياك. لو لأ، ارتاح.",
  "moment": "session_end",
  "theme": "close",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_move",
  "text": "قفلت. أحسن حاجة بعدها إنك تبعد عن المكتب شوية.",
  "moment": "session_end",
  "theme": "body",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_nocompare",
  "text": "كل يوم لوحده. خلصت النهاردة وده اللي مطلوب.",
  "moment": "session_end",
  "theme": "close",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_note",
  "text": "ملاحظة صغيرة قبل ما تقوم بتوفر عليك وقت بكرة: هتبدأ منين.",
  "moment": "session_end",
  "theme": "next",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_saved",
  "text": "قفلت. كفاية كده النهاردة.",
  "moment": "session_end",
  "theme": "close",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_tomorrow",
  "text": "اللي مش فهمته أحسن حاجة إنه يستنى بكرة. مش هيتحل وانت تعبان.",
  "moment": "session_end",
  "theme": "close",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_unfocused",
  "text": "لو حسيت إنك كنت مش مركز، عادي. الجلسة الجاية لحاجة واحدة بس.",
  "moment": "session_end",
  "theme": "close",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "end_water",
  "text": "وقت مناسب لحاجة ساقعة وانت واقف، وبعدها شوف يومك.",
  "moment": "session_end",
  "theme": "body",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "w_end_1",
  "text": "النهاردة مش أول يوم ومش آخر يوم. ده يوم واحد.",
  "moment": "session_end",
  "theme": "wisdom",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "frustration_2",
  "text": "{name}، خد نفس. مش كل محاولة لازم تطلع صح من أول مرة.",
  "moment": "after_gap",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "خد نفس. مش كل محاولة لازم تطلع صح من أول مرة."
 },
 {
  "id": "frustration_5",
  "text": "اليوم الوحش مش هيفضل وحش. ذاكر اللي تقدر عليه واقفل.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "laziness_2",
  "text": "مش محتاج طاقة، محتاج تبدأ.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "motivation_2",
  "text": "مش لازم تكون فايق خالص. افتح الكتاب وشوف، والباقي هيمشي.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "scripture_3",
  "text": "احْرِصْ عَلَى مَا يَنْفَعُكَ وَاسْتَعِنْ بِاللَّهِ وَلاَ تَعْجِزْ",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "hadith",
   "display": "مسلم: 2664"
  }
 },
 {
  "id": "scripture_4",
  "text": "فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا",
  "moment": "after_gap",
  "theme": "scripture",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "الشرح: 5",
   "segment": false,
   "full_text": "فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "surprise_3",
  "text": "{name}، انت مش متأخر. لسه في وقت تبدأ.",
  "moment": "after_gap",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "انت مش متأخر. لسه في وقت تبدأ."
 },
 {
  "id": "ay_gap_kurh",
  "text": "وَعَسَىٰٓ أَن تَكْرَهُوا۟ شَيْـًۭٔا وَهُوَ خَيْرٌۭ لَّكُمْ",
  "moment": "after_gap",
  "theme": "scripture",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "البقرة: 216",
   "segment": true,
   "full_text": "كُتِبَ عَلَيْكُمُ ٱلْقِتَالُ وَهُوَ كُرْهٌۭ لَّكُمْ ۖ وَعَسَىٰٓ أَن تَكْرَهُوا۟ شَيْـًۭٔا وَهُوَ خَيْرٌۭ لَّكُمْ ۖ وَعَسَىٰٓ أَن تُحِبُّوا۟ شَيْـًۭٔا وَهُوَ شَرٌّۭ لَّكُمْ ۗ وَٱللَّهُ يَعْلَمُ وَأَنتُمْ لَا تَعْلَمُونَ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_gap_qunut",
  "text": "لَا تَقْنَطُوا۟ مِن رَّحْمَةِ ٱللَّهِ",
  "moment": "after_gap",
  "theme": "scripture",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "الزمر: 53",
   "segment": true,
   "full_text": "۞ قُلْ يَٰعِبَادِىَ ٱلَّذِينَ أَسْرَفُوا۟ عَلَىٰٓ أَنفُسِهِمْ لَا تَقْنَطُوا۟ مِن رَّحْمَةِ ٱللَّهِ ۚ إِنَّ ٱللَّهَ يَغْفِرُ ٱلذُّنُوبَ جَمِيعًا ۚ إِنَّهُۥ هُوَ ٱلْغَفُورُ ٱلرَّحِيمُ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "gap_plan",
  "text": "مش محتاج تخطط لكل حاجة. فترة واحدة كفاية تبدأ بيها.",
  "moment": "after_gap",
  "theme": "return",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "w_gap_1",
  "text": "اللي فات مش هيرجع بالندم. اللي جاي في إيدك.",
  "moment": "after_gap",
  "theme": "wisdom",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "celebration_2",
  "text": "الفترة دي خلصت، والجلسة لسه مكملة.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_1",
  "text": "خلصت الفترة دي كاملة. ده اللي بيفرق.",
  "moment": "celebration_regular",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_2",
  "text": "الوقت ده بقى مذاكرة حقيقية مش نية.",
  "moment": "celebration_regular",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_3",
  "text": "الفترة دي خلصت وهي محسوبة.",
  "moment": "celebration_regular",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_5",
  "text": "ده مش حظ. ده إنك قعدت.",
  "moment": "celebration_regular",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_6",
  "text": "خلّصت فترة كاملة من غير ما تسيبها في النص.",
  "moment": "celebration_regular",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_7",
  "text": "شغل حقيقي. الفترة الجاية بتبدأ بعد الراحة.",
  "moment": "celebration_regular",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_period_8",
  "text": "حتى لو مش فاهم كل حاجة، انت قعدت واشتغلت.",
  "moment": "celebration_regular",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "w_cel_1",
  "text": "الشغل اللي بتعمله وانت مش حاسس بيه هو اللي بيفرق.",
  "moment": "celebration_regular",
  "theme": "wisdom",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "ay_big_ilm",
  "text": "يَرْفَعِ ٱللَّهُ ٱلَّذِينَ ءَامَنُوا۟ مِنكُمْ وَٱلَّذِينَ أُوتُوا۟ ٱلْعِلْمَ دَرَجَٰتٍۢ",
  "moment": "celebration_big",
  "theme": "scripture",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "المجادلة: 11",
   "segment": true,
   "full_text": "يَٰٓأَيُّهَا ٱلَّذِينَ ءَامَنُوٓا۟ إِذَا قِيلَ لَكُمْ تَفَسَّحُوا۟ فِى ٱلْمَجَٰلِسِ فَٱفْسَحُوا۟ يَفْسَحِ ٱللَّهُ لَكُمْ ۖ وَإِذَا قِيلَ ٱنشُزُوا۟ فَٱنشُزُوا۟ يَرْفَعِ ٱللَّهُ ٱلَّذِينَ ءَامَنُوا۟ مِنكُمْ وَٱلَّذِينَ أُوتُوا۟ ٱلْعِلْمَ دَرَجَٰتٍۢ ۚ وَٱللَّهُ بِمَا تَعْمَلُونَ خَبِيرٌۭ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_big_jahadu",
  "text": "وَٱلَّذِينَ جَٰهَدُوا۟ فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا",
  "moment": "celebration_big",
  "theme": "scripture",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "العنكبوت: 69",
   "segment": true,
   "full_text": "وَٱلَّذِينَ جَٰهَدُوا۟ فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا ۚ وَإِنَّ ٱللَّهَ لَمَعَ ٱلْمُحْسِنِينَ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "cel_big_1",
  "text": "الجلسة خلصت. قعدت من أولها لآخرها.",
  "moment": "celebration_big",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_2",
  "text": "خلصتها. الجلسة دي بقت وراك.",
  "moment": "celebration_big",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_3",
  "text": "كل دقيقة في الجلسة دي انت اللي عملتها.",
  "moment": "celebration_big",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_4",
  "text": "قعدت وخلصت من غير ما تقوم في النص.",
  "moment": "celebration_big",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_5",
  "text": "خلصت النهاردة اللي عليك. الباقي بكرة.",
  "moment": "celebration_big",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_6",
  "text": "يوم فيه جلسة كاملة، مش يوم فاضي.",
  "moment": "celebration_big",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_7",
  "text": "متبصش للناقص. بص للي قعدت عمله في الجلسة دي.",
  "moment": "celebration_big",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_big_8",
  "text": "خلصت. قوم اتمشى شوية قبل ما تفتح أي حاجة تانية.",
  "moment": "celebration_big",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "poem_shawqi",
  "text": "وما نيل المطالب بالتمني، ولكن تؤخذ الدنيا غلابا",
  "moment": "celebration_big",
  "theme": "poem",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "poem",
   "display": "أحمد شوقي"
  }
 },
 {
  "id": "celebration_1",
  "text": "{name}، أول جلسة النهاردة خلصت. أول واحدة هي اللي بتكسر اليوم.",
  "moment": "celebration_first_today",
  "uses_name": true,
  "emoji": false,
  "text_no_name": "أول جلسة النهاردة خلصت. أول واحدة هي اللي بتكسر اليوم."
 },
 {
  "id": "cel_first_today_2",
  "text": "بدأت النهاردة. الباقي بيمشي أسهل بعد أول جلسة.",
  "moment": "celebration_first_today",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "celebration_4",
  "text": "دي أول جلسة ليك هنا. البداية أصعب حاجة، وانت عديتها.",
  "moment": "celebration_first_ever",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_first_ever_2",
  "text": "أول جلسة ليك خلصت. اتعلم حاجة واحدة: انت بتقدر تقعد.",
  "moment": "celebration_first_ever",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "celebration_5",
  "text": "رجعت. ده أهم من إنك ما غبتش.",
  "moment": "celebration_return",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_return_2",
  "text": "رجعت بعد غيبة. الرجوع أصعب من الاستمرار، وانت عملته.",
  "moment": "celebration_return",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "celebration_3",
  "text": "وصلت لهدف الأسبوع. ده شغل انت اللي عملته.",
  "moment": "celebration_weekly_goal",
  "uses_name": false,
  "emoji": false
 },
 {
  "id": "cel_week_2",
  "text": "هدف الأسبوع اتحقق. متزودش عليه النهاردة، خدها راحة.",
  "moment": "celebration_weekly_goal",
  "theme": "celebrate",
  "uses_name": false,
  "emoji": false
 }
];
