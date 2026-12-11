/**
 * بنك الجمل — نسخة 6 (184 جملة على 11 لحظة، صفر محايدة).
 * الحقول: id · text · moment · theme · uses_name · emoji · tone · text_no_name · source
 * uses_name: بدّل {name} بالاسم الأول. text_no_name احتياطي لو الاسم فاضي.
 * tone: encouraging على الجمل العادية. source.kind: quran/hadith/poem/quote/proverb.
 * source.lang: ar أو en — سطور en بتتعرض إنجليزي (LTR ومتوسّطة)، والترجمة في source.ar.
 * source.display مش بيتعرض خالص (مفيش سطر مصدر ولا رقم آية تحت النص).
 */
export const BANK = [
 {
  "id": "laziness_1",
  "text": "خمس دقايق بس. لو مش عايز تكمل بعدهم، سيبها.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "laziness_4",
  "text": "مش محتاج تحمس. محتاج تقعد على الكرسي وتفتح الكتاب.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "motivation_1",
  "text": "{name}، أول عشر دقايق أصعب حاجة. بعدهم الجلسة بتمشي لوحدها.",
  "moment": "session_start",
  "uses_name": true,
  "emoji": false,
  "tone": "encouraging",
  "text_no_name": "أول عشر دقايق أصعب حاجة. بعدهم الجلسة بتمشي لوحدها."
 },
 {
  "id": "motivation_4",
  "text": "{name}، الجاهزية بتيجي وانت شغال، مش قبل ما تبدأ.",
  "moment": "session_start",
  "uses_name": true,
  "emoji": false,
  "tone": "encouraging",
  "text_no_name": "الجاهزية بتيجي وانت شغال، مش قبل ما تبدأ."
 },
 {
  "id": "passion_1",
  "text": "الحاجة اللي بتشدك في المادة دي هي أحسن مكان تبدأ منه.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "passion_5",
  "text": "المادة اللي مش بتحبها غالبًا لسه محدش شرحهالك صح.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "scripture_1",
  "text": "وَأَن لَّيْسَ لِلْإِنسَٰنِ إِلَّا مَا سَعَىٰ",
  "moment": "session_start",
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
  "id": "start_yesterday",
  "text": "الجزء اللي فهمته امبارح هو أحسن حاجة تبدأ بيها.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ay_start_dua",
  "text": "قَالَ رَبِّ ٱشْرَحْ لِى صَدْرِى",
  "moment": "session_start",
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
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "poem",
   "display": "أبو القاسم الشابي"
  }
 },
 {
  "id": "w_start_1",
  "text": "أصعب حاجة في المذاكرة إنك تبدأ، وأسهل حاجة إنك تكمّل.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "b1_door",
  "text": "أول صفحة هي اللي بتفتح الباب. الباقي بيمشي وراها.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "b2_step",
  "text": "خطوة واحدة النهاردة أحسن من خطة كاملة بكرة.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "b3_ten",
  "text": "عشر دقايق مذاكرة أحسن من يوم كامل مؤجل.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ar_p_2",
  "text": "من جدّ وجد، ومن زرع حصد.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "proverb",
   "display": "مثل عربي",
   "lang": "ar"
  }
 },
 {
  "id": "ar_p_5",
  "text": "لا تؤجل عمل اليوم إلى الغد.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "proverb",
   "display": "قول مأثور",
   "lang": "ar"
  }
 },
 {
  "id": "ar_p_9",
  "text": "الوقت كالسيف، إن لم تقطعه قطعك.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "proverb",
   "display": "قول مأثور",
   "lang": "ar"
  }
 },
 {
  "id": "q_emerson_1",
  "text": "Nothing great was ever achieved without enthusiasm.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "quote",
   "display": "Ralph Waldo Emerson",
   "lang": "en",
   "ar": "مفيش حاجة كبيرة اتعملت من غير شغف."
  }
 },
 {
  "id": "q_gogh_1",
  "text": "بعمل دايمًا الحاجة اللي مش عارفها، عشان أتعلمها.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "quote",
   "display": "Vincent van Gogh",
   "lang": "ar",
   "original": "I am always doing what I cannot do yet, in order to learn how to do it."
  }
 },
 {
  "id": "frustration_4",
  "text": "حاسس إنك مش فاهم؟ ده مش غباء، ده إنك لسه في النص.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "laziness_3",
  "text": "قوم اغسل وشك وارجع، وأنا مستنيك.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "motivation_3",
  "text": "اللي عملته لحد دلوقتي مش قليل، وفاضل شوية عليه.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "motivation_5",
  "text": "انت مش لازم تخلص كل حاجة النهاردة. الجزء اللي قدامك كفاية.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "passion_2",
  "text": "{name}، لما تلاقي اللي بتحبه في الموضوع، المذاكرة بتبقى شكل تاني.",
  "moment": "mid_session",
  "uses_name": true,
  "emoji": false,
  "tone": "encouraging",
  "text_no_name": "لما تلاقي اللي بتحبه في الموضوع، المذاكرة بتبقى شكل تاني."
 },
 {
  "id": "passion_4",
  "text": "فاكر آخر حاجة فهمتها لوحدك؟ الجلسة دي بتزيد عليها.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "scripture_2",
  "text": "وَقُل رَّبِّ زِدْنِى عِلْمًۭا",
  "moment": "mid_session",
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
  "id": "mid_tired",
  "text": "لو دماغك ساحت، ده مش دليل إنك مش فاهم. ده دليل إنك شغال بقالك شوية.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ay_mid_was",
  "text": "لَا يُكَلِّفُ ٱللَّهُ نَفْسًا إِلَّا وُسْعَهَا",
  "moment": "mid_session",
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
  "id": "ay_mid_sabr",
  "text": "إِنَّ ٱللَّهَ مَعَ ٱلصَّٰبِرِينَ",
  "moment": "mid_session",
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
  "id": "w_mid_1",
  "text": "الصبر مش إنك تستحمل. الصبر إنك تكمّل وانت مش مرتاح.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "p1_curve",
  "text": "الطريق مش مستقيم. فيه أيام بترجع خطوة، وده مش نهاية الحكاية.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "p2_invisible",
  "text": "في أيام الشغل مش بيبان. ده مش معناه إنه مش موجود.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "p3_foundation",
  "text": "انت بتبني حاجة مش شايفها لسه. الأساس دايمًا تحت الأرض.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "p4_accum",
  "text": "اللي بتعمله النهاردة مش بيبان، بس بيتراكم.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "q1_everyone",
  "text": "كل واحد فينا بيحس إنه عايز يسيب كل حاجة. اللحظة دي بتيجي لكل الناس.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "q2_thought",
  "text": "الفكرة اللي بتقولك سيب كل حاجة هي فكرة، مش حكم عليك.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ar_p_1",
  "text": "العلم نور، والجهل ظلام.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "proverb",
   "display": "مثل عربي",
   "lang": "ar"
  }
 },
 {
  "id": "ar_p_3",
  "text": "الصبر مفتاح الفرج.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "proverb",
   "display": "مثل عربي",
   "lang": "ar"
  }
 },
 {
  "id": "ar_p_8",
  "text": "من سار على الدرب وصل.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "proverb",
   "display": "قول مأثور",
   "lang": "ar"
  }
 },
 {
  "id": "q_lamott_1",
  "text": "Bird by bird, buddy. Just take it bird by bird.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "quote",
   "display": "Anne Lamott",
   "lang": "en",
   "ar": "طير ورا طير. واحدة واحدة وخلاص."
  }
 },
 {
  "id": "q_johnson_1",
  "text": "الشغل الكبير بيتعمل بالصبر، مش بالقوة.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "quote",
   "display": "Samuel Johnson",
   "lang": "ar",
   "original": "Great works are performed not by strength but by perseverance."
  }
 },
 {
  "id": "q_doctorow_1",
  "text": "زي السواقة بالليل: شايف اللي قدام النور بس، وبتوصل كده.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "quote",
   "display": "E.L. Doctorow",
   "lang": "ar",
   "original": "Writing a novel is like driving a car at night. You can see only as far as your headlights, but you can make the whole trip that way."
  }
 },
 {
  "id": "laziness_5",
  "text": "البريك ده مش هيكمل لوحده. قوم قبل ما يبقى نوم.",
  "moment": "break",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "frustration_3",
  "text": "تعبت؟ طبيعي. ارتاح شوية والجلسة مستنياك.",
  "moment": "break",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "brk_right",
  "text": "الراحة جزء من الجلسة، مش مكافأة. خدها كاملة.",
  "moment": "break",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "brk_left",
  "text": "فاضل جزء صغير. ارتاح ورجع كمّله.",
  "moment": "break",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "brk_ok",
  "text": "مفيش حاجة غلط في إنك تاخد وقتك. الجلسة مش سباق.",
  "moment": "break",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "brk_back",
  "text": "لو الراحة طالت شوية، مفيش مشكلة. ارجع من المكان اللي وقفت فيه.",
  "moment": "break",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "w_brk_1",
  "text": "الراحة اللي بتحس فيها بالذنب مش راحة.",
  "moment": "break",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "s1_breath",
  "text": "عادي إنك تحس إنك تعبت. تعالَ نقعد شوية كمان.",
  "moment": "break",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "s2_small",
  "text": "جلسة صغيرة خالص أحسن من جلسة مش موجودة.",
  "moment": "break",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "q_lamott_2",
  "text": "Almost everything will work again if you unplug it for a few minutes, including you.",
  "moment": "break",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "quote",
   "display": "Anne Lamott",
   "lang": "en",
   "ar": "تقريبًا كل حاجة بترجع تشتغل لو فصلتها شوية. وانت كمان."
  }
 },
 {
  "id": "end_logged",
  "text": "الجلسة قفلت. اللي عملته النهاردة اتسجل، ومش لازم تزوده.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "end_enough",
  "text": "خلصت اللي قدرت عليه. ده اللي بيفرق على المدى الطويل.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "end_more",
  "text": "لو لسه فيك نفس، في جلسة تانية مستنياك. لو لأ، ارتاح.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "end_done",
  "text": "خلصت جلسة. مفيش حاجة تانية مطلوبة منك دلوقتي.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "end_tomorrow",
  "text": "اللي مش فهمته أحسن حاجة إنه يستنى بكرة. مش هيتحل وانت تعبان.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "end_nocompare",
  "text": "كل يوم لوحده. خلصت النهاردة وده اللي مطلوب.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "end_saved",
  "text": "قفلت. كفاية كده النهاردة.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "end_unfocused",
  "text": "لو حسيت إنك كنت مش مركز، عادي. الجلسة الجاية لحاجة واحدة بس.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ay_end_usr",
  "text": "سَيَجْعَلُ ٱللَّهُ بَعْدَ عُسْرٍۢ يُسْرًۭا",
  "moment": "session_end",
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
  "id": "w_end_1",
  "text": "النهاردة مش أول يوم ومش آخر يوم. ده يوم واحد.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "e1_slow",
  "text": "البطء مش فشل. الفشل إنك تسيبها خلاص.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "e2_pages",
  "text": "مفيش صفحة قريتها ضاعت. كلها في مكانها.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "e3_tomorrow",
  "text": "جلسة قصيرة النهاردة بتخلي بكرة أسهل.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "e4_looks",
  "text": "الاستسلام بيبان زي نهاية، وهو في الحقيقة لحظة تعب.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ar_p_7",
  "text": "اللي بيتعب في الصغر، يرتاح في الكبر.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "proverb",
   "display": "مثل عربي",
   "lang": "ar"
  }
 },
 {
  "id": "q_curie_2",
  "text": "اتعلمت إن طريق التقدم مش سريع ومش ساهل.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "quote",
   "display": "Marie Curie",
   "lang": "ar",
   "original": "I was taught that the way of progress was neither swift nor easy."
  }
 },
 {
  "id": "gap_plan",
  "text": "مش محتاج تخطط لكل حاجة. فترة واحدة كفاية تبدأ بيها.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "frustration_2",
  "text": "{name}، خد نفس. مش كل محاولة لازم تطلع صح من أول مرة.",
  "moment": "after_gap",
  "uses_name": true,
  "emoji": false,
  "tone": "encouraging",
  "text_no_name": "خد نفس. مش كل محاولة لازم تطلع صح من أول مرة."
 },
 {
  "id": "frustration_5",
  "text": "اليوم الوحش مش هيفضل وحش. ذاكر اللي تقدر عليه واقفل.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "laziness_2",
  "text": "مش محتاج طاقة، محتاج تبدأ.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "motivation_2",
  "text": "مش لازم تكون فايق خالص. افتح الكتاب وشوف، والباقي هيمشي.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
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
  "tone": "encouraging",
  "text_no_name": "انت مش متأخر. لسه في وقت تبدأ."
 },
 {
  "id": "ay_gap_qunut",
  "text": "لَا تَقْنَطُوا۟ مِن رَّحْمَةِ ٱللَّهِ",
  "moment": "after_gap",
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
  "id": "ay_gap_kurh",
  "text": "وَعَسَىٰٓ أَن تَكْرَهُوا۟ شَيْـًۭٔا وَهُوَ خَيْرٌۭ لَّكُمْ",
  "moment": "after_gap",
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
  "id": "w_gap_1",
  "text": "اللي فات مش هيرجع بالندم. اللي جاي في إيدك.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "r1_debt",
  "text": "الغيبة مش دين عليك. جلسة واحدة بترجّعك للطريق.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "r2_nosplain",
  "text": "مش محتاج تشرح لنفسك ليه غبت. محتاج بس تقعد تاني.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "r3_opens",
  "text": "الرجوع مش بيعوّض اللي فات، بيفتح اللي جاي.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "r4_notstop",
  "text": "اللي غاب مش هيوقف اللي جاي.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "r5_tomorrow",
  "text": "لو حسيت إنك خلاص، اقعد تاني خمس دقايق. لو مش قادر، بكرة يوم تاني.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ar_p_4",
  "text": "رب ضارة نافعة.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "proverb",
   "display": "مثل عربي",
   "lang": "ar"
  }
 },
 {
  "id": "ar_p_6",
  "text": "ما حكّ جلدك مثل ظفرك.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "proverb",
   "display": "مثل عربي",
   "lang": "ar"
  }
 },
 {
  "id": "q_curie_1",
  "text": "Nothing in life is to be feared, it is only to be understood.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "quote",
   "display": "Marie Curie",
   "lang": "en",
   "ar": "مفيش حاجة تستاهل الخوف. كلها محتاجة إنك تفهمها."
  }
 },
 {
  "id": "cel_period_1",
  "text": "خلصت الفترة دي كاملة. ده اللي بيفرق.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_period_2",
  "text": "الوقت ده بقى مذاكرة حقيقية مش نية.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_period_3",
  "text": "الفترة دي خلصت وهي محسوبة.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_period_5",
  "text": "ده مش حظ. ده إنك قعدت.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_period_6",
  "text": "خلّصت فترة كاملة من غير ما تسيبها في النص.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_period_7",
  "text": "شغل حقيقي. الفترة الجاية بتبدأ بعد الراحة.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_period_8",
  "text": "حتى لو مش فاهم كل حاجة، انت قعدت واشتغلت.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "w_cel_1",
  "text": "الشغل اللي بتعمله وانت مش حاسس بيه هو اللي بيفرق.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "c1_return",
  "text": "اللي بيوقف شوية ويرجع بيكمّل أكتر من اللي بيجري ويقف.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "c2_carry",
  "text": "اللي بيتعب دلوقتي هو اللي بيشيل اللي جاي.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "q_franklin_1",
  "text": "Well done is better than well said.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "quote",
   "display": "Benjamin Franklin",
   "lang": "en",
   "ar": "اللي بيتعمل أحسن من اللي بيتقال."
  }
 },
 {
  "id": "q_lamott_3",
  "text": "الكمالية صوت بيعطّلك، مش صاحبك.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "quote",
   "display": "Anne Lamott",
   "lang": "ar",
   "original": "Perfectionism is the voice of the oppressor, the enemy of the people."
  }
 },
 {
  "id": "cel_big_1",
  "text": "الجلسة خلصت. قعدت من أولها لآخرها.",
  "moment": "celebration_big",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_big_2",
  "text": "خلصتها. الجلسة دي بقت وراك.",
  "moment": "celebration_big",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_big_3",
  "text": "كل دقيقة في الجلسة دي انت اللي عملتها.",
  "moment": "celebration_big",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_big_4",
  "text": "قعدت وخلصت من غير ما تقوم في النص.",
  "moment": "celebration_big",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_big_5",
  "text": "خلصت النهاردة اللي عليك. الباقي بكرة.",
  "moment": "celebration_big",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_big_6",
  "text": "يوم فيه جلسة كاملة، مش يوم فاضي.",
  "moment": "celebration_big",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_big_7",
  "text": "متبصش للناقص. بص للي قعدت عمله في الجلسة دي.",
  "moment": "celebration_big",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ay_big_jahadu",
  "text": "وَٱلَّذِينَ جَٰهَدُوا۟ فِينَا لَنَهْدِيَنَّهُمْ سُبُلَنَا",
  "moment": "celebration_big",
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
  "id": "ay_big_ilm",
  "text": "يَرْفَعِ ٱللَّهُ ٱلَّذِينَ ءَامَنُوا۟ مِنكُمْ وَٱلَّذِينَ أُوتُوا۟ ٱلْعِلْمَ دَرَجَٰتٍۢ",
  "moment": "celebration_big",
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
  "id": "poem_shawqi",
  "text": "وما نيل المطالب بالتمني، ولكن تؤخذ الدنيا غلابا",
  "moment": "celebration_big",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "poem",
   "display": "أحمد شوقي"
  }
 },
 {
  "id": "g1_once",
  "text": "كل حاجة كبيرة كانت يوم من الأيام حاجة صغيرة حد بدأها.",
  "moment": "celebration_big",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "g2_halfhour",
  "text": "نص ساعة النهاردة أحسن من ساعتين بكرة.",
  "moment": "celebration_big",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ar_p_10",
  "text": "قيمة كل امرئ ما يُحسن.",
  "moment": "celebration_big",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging",
  "source": {
   "kind": "proverb",
   "display": "قول مأثور",
   "lang": "ar"
  }
 },
 {
  "id": "celebration_1",
  "text": "{name}، أول جلسة النهاردة خلصت. أول واحدة هي اللي بتكسر اليوم.",
  "moment": "celebration_first_today",
  "uses_name": true,
  "emoji": false,
  "tone": "encouraging",
  "text_no_name": "أول جلسة النهاردة خلصت. أول واحدة هي اللي بتكسر اليوم."
 },
 {
  "id": "cel_first_today_2",
  "text": "بدأت النهاردة. الباقي بيمشي أسهل بعد أول جلسة.",
  "moment": "celebration_first_today",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ft_1",
  "text": "أول جلسة النهاردة خلصت. اليوم بقى يوم مذاكرة مش يوم نية.",
  "moment": "celebration_first_today",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ft_2",
  "text": "أول واحدة في اليوم هي اللي بتخلي الباقي أسهل.",
  "moment": "celebration_first_today",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ft_3",
  "text": "ده أول شغل النهاردة. الباقي بقى عادة مش بداية.",
  "moment": "celebration_first_today",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ft_4",
  "text": "خلصت الأولى. لو عملت واحدة كمان النهاردة يبقى يوم كامل.",
  "moment": "celebration_first_today",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "celebration_4",
  "text": "دي أول جلسة ليك هنا. البداية أصعب حاجة، وانت عديتها.",
  "moment": "celebration_first_ever",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_first_ever_2",
  "text": "أول جلسة ليك خلصت. اتعلم حاجة واحدة: انت بتقدر تقعد.",
  "moment": "celebration_first_ever",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "f1_pretty",
  "text": "البداية مش لازم تبقى حلوة. لازم تبقى موجودة.",
  "moment": "celebration_first_ever",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "fe_1",
  "text": "أول جلسة ليك هنا. الباقي هيمشي أسهل بعد كده.",
  "moment": "celebration_first_ever",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "fe_2",
  "text": "بدأت. ده أصعب قرار في الحكاية كلها.",
  "moment": "celebration_first_ever",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "fe_3",
  "text": "دي أول واحدة، ومش آخر واحدة.",
  "moment": "celebration_first_ever",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "celebration_5",
  "text": "رجعت. ده أهم من إنك ما غبتش.",
  "moment": "celebration_return",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_return_2",
  "text": "رجعت بعد غيبة. الرجوع أصعب من الاستمرار، وانت عملته.",
  "moment": "celebration_return",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "v1_standing",
  "text": "مش لازم تبدأ من فوق. ابدأ من المكان اللي انت واقف فيه.",
  "moment": "celebration_return",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "rt_1",
  "text": "رجعت. الجلسة دي بتفتح اللي بعدها.",
  "moment": "celebration_return",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "rt_2",
  "text": "الغيبة خلصت من هنا. الشغل بدأ تاني.",
  "moment": "celebration_return",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "rt_3",
  "text": "رجعت تقعد تاني. ده اللي بيفرق.",
  "moment": "celebration_return",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "celebration_3",
  "text": "وصلت لهدف الأسبوع. ده شغل انت اللي عملته.",
  "moment": "celebration_weekly_goal",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "cel_week_2",
  "text": "هدف الأسبوع اتحقق. متزودش عليه النهاردة، خدها راحة.",
  "moment": "celebration_weekly_goal",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "wg_1",
  "text": "هدف الأسبوع خلص. اللي عملته ده وقت انت عشته.",
  "moment": "celebration_weekly_goal",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "wg_2",
  "text": "وصلت للهدف. خدها راحة، انت محتاجها.",
  "moment": "celebration_weekly_goal",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "wg_3",
  "text": "الأسبوع ده فيه شغل حقيقي. ده مش حظ.",
  "moment": "celebration_weekly_goal",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "wg_4",
  "text": "الهدف اتحقق. اللي جاي أسهل لأنك عرفت الطريق.",
  "moment": "celebration_weekly_goal",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ay_brk_nawm",
  "text": "وَجَعَلْنَا نَوْمَكُمْ سُبَاتًۭا",
  "moment": "break",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "النبأ: 9",
   "segment": false,
   "full_text": "وَجَعَلْنَا نَوْمَكُمْ سُبَاتًۭا",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_brk_wahn",
  "text": "وَلَا تَهِنُوا۟ وَلَا تَحْزَنُوا۟",
  "moment": "break",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "آل عمران: 139",
   "segment": true,
   "full_text": "وَلَا تَهِنُوا۟ وَلَا تَحْزَنُوا۟ وَأَنتُمُ ٱلْأَعْلَوْنَ إِن كُنتُم مُّؤْمِنِينَ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_end_ajr",
  "text": "وَٱصْبِرْ فَإِنَّ ٱللَّهَ لَا يُضِيعُ أَجْرَ ٱلْمُحْسِنِينَ",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "هود: 115",
   "segment": false,
   "full_text": "وَٱصْبِرْ فَإِنَّ ٱللَّهَ لَا يُضِيعُ أَجْرَ ٱلْمُحْسِنِينَ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_end_tawfiq",
  "text": "وَمَا تَوْفِيقِىٓ إِلَّا بِٱللَّهِ",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "هود: 88",
   "segment": true,
   "full_text": "قَالَ يَٰقَوْمِ أَرَءَيْتُمْ إِن كُنتُ عَلَىٰ بَيِّنَةٍۢ مِّن رَّبِّى وَرَزَقَنِى مِنْهُ رِزْقًا حَسَنًۭا ۚ وَمَآ أُرِيدُ أَنْ أُخَالِفَكُمْ إِلَىٰ مَآ أَنْهَىٰكُمْ عَنْهُ ۚ إِنْ أُرِيدُ إِلَّا ٱلْإِصْلَٰحَ مَا ٱسْتَطَعْتُ ۚ وَمَا تَوْفِيقِىٓ إِلَّا بِٱللَّهِ ۚ عَلَيْهِ تَوَكَّلْتُ وَإِلَيْهِ أُنِيبُ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_end_rghab",
  "text": "وَإِلَىٰ رَبِّكَ فَٱرْغَب",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "الشرح: 8",
   "segment": false,
   "full_text": "وَإِلَىٰ رَبِّكَ فَٱرْغَب",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_reg_shukr",
  "text": "لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "إبراهيم: 7",
   "segment": true,
   "full_text": "وَإِذْ تَأَذَّنَ رَبُّكُمْ لَئِن شَكَرْتُمْ لَأَزِيدَنَّكُمْ ۖ وَلَئِن كَفَرْتُمْ إِنَّ عَذَابِى لَشَدِيدٌۭ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_reg_nima",
  "text": "وَأَمَّا بِنِعْمَةِ رَبِّكَ فَحَدِّثْ",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "الضحى: 11",
   "segment": false,
   "full_text": "وَأَمَّا بِنِعْمَةِ رَبِّكَ فَحَدِّثْ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_ft_azm",
  "text": "فَإِذَا عَزَمْتَ فَتَوَكَّلْ عَلَى ٱللَّهِ",
  "moment": "celebration_first_today",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "آل عمران: 159",
   "segment": true,
   "full_text": "فَبِمَا رَحْمَةٍۢ مِّنَ ٱللَّهِ لِنتَ لَهُمْ ۖ وَلَوْ كُنتَ فَظًّا غَلِيظَ ٱلْقَلْبِ لَٱنفَضُّوا۟ مِنْ حَوْلِكَ ۖ فَٱعْفُ عَنْهُمْ وَٱسْتَغْفِرْ لَهُمْ وَشَاوِرْهُمْ فِى ٱلْأَمْرِ ۖ فَإِذَا عَزَمْتَ فَتَوَكَّلْ عَلَى ٱللَّهِ ۚ إِنَّ ٱللَّهَ يُحِبُّ ٱلْمُتَوَكِّلِينَ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_ft_taq",
  "text": "فَٱتَّقُوا۟ ٱللَّهَ مَا ٱسْتَطَعْتُمْ",
  "moment": "celebration_first_today",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "التغابن: 16",
   "segment": true,
   "full_text": "فَٱتَّقُوا۟ ٱللَّهَ مَا ٱسْتَطَعْتُمْ وَٱسْمَعُوا۟ وَأَطِيعُوا۟ وَأَنفِقُوا۟ خَيْرًۭا لِّأَنفُسِكُمْ ۗ وَمَن يُوقَ شُحَّ نَفْسِهِۦ فَأُو۟لَٰٓئِكَ هُمُ ٱلْمُفْلِحُونَ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_fe_ilm",
  "text": "قُلْ هَلْ يَسْتَوِى ٱلَّذِينَ يَعْلَمُونَ وَٱلَّذِينَ لَا يَعْلَمُونَ",
  "moment": "celebration_first_ever",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "الزمر: 9",
   "segment": true,
   "full_text": "أَمَّنْ هُوَ قَٰنِتٌ ءَانَآءَ ٱلَّيْلِ سَاجِدًۭا وَقَآئِمًۭا يَحْذَرُ ٱلْءَاخِرَةَ وَيَرْجُوا۟ رَحْمَةَ رَبِّهِۦ ۗ قُلْ هَلْ يَسْتَوِى ٱلَّذِينَ يَعْلَمُونَ وَٱلَّذِينَ لَا يَعْلَمُونَ ۗ إِنَّمَا يَتَذَكَّرُ أُو۟لُوا۟ ٱلْأَلْبَٰبِ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_fe_usr",
  "text": "فَسَنُيَسِّرُهُۥ لِلْيُسْرَىٰ",
  "moment": "celebration_first_ever",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "الليل: 7",
   "segment": false,
   "full_text": "فَسَنُيَسِّرُهُۥ لِلْيُسْرَىٰ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_rt_qarib",
  "text": "وَإِذَا سَأَلَكَ عِبَادِى عَنِّى فَإِنِّى قَرِيبٌ",
  "moment": "celebration_return",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "البقرة: 186",
   "segment": true,
   "full_text": "وَإِذَا سَأَلَكَ عِبَادِى عَنِّى فَإِنِّى قَرِيبٌ ۖ أُجِيبُ دَعْوَةَ ٱلدَّاعِ إِذَا دَعَانِ ۖ فَلْيَسْتَجِيبُوا۟ لِى وَلْيُؤْمِنُوا۟ بِى لَعَلَّهُمْ يَرْشُدُونَ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_rt_wakil",
  "text": "وَمَن يَتَوَكَّلْ عَلَى ٱللَّهِ فَهُوَ حَسْبُهُۥٓ",
  "moment": "celebration_return",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "الطلاق: 3",
   "segment": true,
   "full_text": "وَيَرْزُقْهُ مِنْ حَيْثُ لَا يَحْتَسِبُ ۚ وَمَن يَتَوَكَّلْ عَلَى ٱللَّهِ فَهُوَ حَسْبُهُۥٓ ۚ إِنَّ ٱللَّهَ بَٰلِغُ أَمْرِهِۦ ۚ قَدْ جَعَلَ ٱللَّهُ لِكُلِّ شَىْءٍۢ قَدْرًۭا",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_wk_ihsan",
  "text": "هَلْ جَزَآءُ ٱلْإِحْسَٰنِ إِلَّا ٱلْإِحْسَٰنُ",
  "moment": "celebration_weekly_goal",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "الرحمن: 60",
   "segment": false,
   "full_text": "هَلْ جَزَآءُ ٱلْإِحْسَٰنِ إِلَّا ٱلْإِحْسَٰنُ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "ay_wk_dhikr",
  "text": "فَٱذْكُرُونِىٓ أَذْكُرْكُمْ",
  "moment": "celebration_weekly_goal",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "quran",
   "display": "البقرة: 152",
   "segment": true,
   "full_text": "فَٱذْكُرُونِىٓ أَذْكُرْكُمْ وَٱشْكُرُوا۟ لِى وَلَا تَكْفُرُونِ",
   "verified_from": "api.alquran.cloud (quran-uthmani)"
  }
 },
 {
  "id": "po_mid_azm",
  "text": "على قدر أهل العزم تأتي العزائم، وتأتي على قدر الكرام المكارم",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "poem",
   "display": "المتنبي"
  }
 },
 {
  "id": "hd_brk_badan",
  "text": "إِنَّ لِبَدَنِكَ عَلَيْكَ حَقًّا",
  "moment": "break",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "hadith",
   "display": "البخاري: 1975"
  }
 },
 {
  "id": "po_end_ghamir",
  "text": "إذا غامرت في شرف مروم، فلا تقنع بما دون النجوم",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "poem",
   "display": "المتنبي"
  }
 },
 {
  "id": "hd_reg_shukr",
  "text": "اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "hadith",
   "display": "أبو داود: 1522"
  }
 },
 {
  "id": "hd_ft_niyyat",
  "text": "إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ",
  "moment": "celebration_first_today",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "hadith",
   "display": "البخاري: 1"
  }
 },
 {
  "id": "hd_fe_tariq",
  "text": "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ طَرِيقًا إِلَى الْجَنَّةِ",
  "moment": "celebration_first_ever",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "hadith",
   "display": "مسلم: 2699"
  }
 },
 {
  "id": "po_rt_majd",
  "text": "ولا تحسب المجد تمرًا أنت آكله، لن تبلغ المجد حتى تلعق الصبر",
  "moment": "celebration_return",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "poem",
   "display": "بيت شعر"
  }
 },
 {
  "id": "po_wk_kadd",
  "text": "بقدر الكد تكتسب المعالي، ومن طلب العلا سهر الليالي",
  "moment": "celebration_weekly_goal",
  "uses_name": false,
  "emoji": false,
  "source": {
   "kind": "poem",
   "display": "بيت شعر"
  }
 },
 {
  "id": "st_here",
  "text": "مش لازم تكون فايق. لازم تكون هنا.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "st_niyya",
  "text": "قبل ما تبدأ، خد نفس واحد وسمّي نيتك.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "st_notexam",
  "text": "الجلسة دي مش امتحان. دي وقت انت اخترته لنفسك.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "st_easy",
  "text": "لو دماغك لسه مش معاك، ابدأ بالحاجة السهلة وهييجي معاك.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "st_alone",
  "text": "مفيش حد بيحاسبك دلوقتي. دي ساعة بينك وبين نفسك.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "st_open",
  "text": "مش عايز منك تركيز كامل. عايز منك تقعد وتفتح.",
  "moment": "session_start",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "md_notfail",
  "text": "لو قريت ومش فاهم، ده مش فشل. ده جزء من الفهم.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "md_norace",
  "text": "خد وقتك. الفهم مش مسابقة.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "md_half",
  "text": "انت في النص، والنص أصعب مكان. كمّل شوية كمان.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "md_tired",
  "text": "التعب دلوقتي مش علامة إنك غلط. ده علامة إنك شغال.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "md_back",
  "text": "لو دماغك لفت، ارجع لآخر حاجة فهمتها وابدأ منها.",
  "moment": "mid_session",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "gp_notlost",
  "text": "الغيبة مش بتلغي اللي اتعلمته.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "gp_from_here",
  "text": "مش محتاج تبدأ من الأول. ابدأ من اللي انت واقف عنده.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "gp_once",
  "text": "رجوع واحد بيفرق أكتر من عشر بدايات.",
  "moment": "after_gap",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "se_done_counted",
  "text": "الجلسة خلصت، واللي عملته النهارده محسوب، حتى لو حسيت إنه قليل.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "se_rest_after",
  "text": "اقفل الكتاب وارتاح. انت خلصت حاجة كنت قادر تأجلها.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "se_no_compare",
  "text": "متقارنش جلسة النهارده بأي جلسة تانية. كل مرة بتتحسب لوحدها.",
  "moment": "session_end",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "rg_yours",
  "text": "الفترة خلصت، وانت اللي خليتها تخلص.",
  "moment": "celebration_regular",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ft_door",
  "text": "أول جلسة في اليوم هي اللي بتفتح الباب للباقي.",
  "moment": "celebration_first_today",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "fe_starts",
  "text": "النهارده أول يوم بتسجله. من هنا الحكاية بتبدأ تتحسب.",
  "moment": "celebration_first_ever",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "ft_small",
  "text": "بداية اليوم بحاجة صغيرة، وهي اللي بتفرق.",
  "moment": "celebration_first_today",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "fe_first",
  "text": "دي أول مرة، وأول مرة دايمًا أصعب وأحلى.",
  "moment": "celebration_first_ever",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "rt_back",
  "text": "رجعت، وده اللي بيفرق.",
  "moment": "celebration_return",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 },
 {
  "id": "wk_walk",
  "text": "الهدف اتحقق لأنك مشيت عليه، مش لأنه كان سهل.",
  "moment": "celebration_weekly_goal",
  "uses_name": false,
  "emoji": false,
  "tone": "encouraging"
 }
];
