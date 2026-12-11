/**
 * بنك جمل التشجيع والهزار — 40 جملة في 8 أقسام.
 * مولّد من lines-7e91a008.json (النسخة الموسّعة المتراجعة).
 * متعدّلش الملف ده بإيدك: التعديل في الملف الأصلي وبعدين يتولّد من جديد.
 * اللحظات: session_start / mid_session / break / session_end / after_gap
 *          + celebration_first_ever / celebration_first_today / celebration_weekly_goal
 *            / celebration_return / celebration_regular
 */
export const BANK = [
  {"id": "motivation_1", "text": "{name}، أول عشر دقايق أصعب حاجة. ابدأ وهي هتعدي.", "moment": "session_start", "uses_name": true, "emoji": false, "text_no_name": "أول عشر دقايق أصعب حاجة. ابدأ وهي هتعدي."},
  {"id": "motivation_2", "text": "مش لازم تكون فايق خالص. افتح الكتاب وشوف، والباقي هيمشي.", "moment": "after_gap", "uses_name": false, "emoji": false},
  {"id": "motivation_3", "text": "اللي عملته لحد دلوقتي مش قليل. كمّل عليه شوية.", "moment": "mid_session", "uses_name": false, "emoji": false},
  {"id": "motivation_4", "text": "{name}، الجاهزية بتيجي وانت شغال، مش قبل ما تبدأ.", "moment": "session_start", "uses_name": true, "emoji": false, "text_no_name": "الجاهزية بتيجي وانت شغال، مش قبل ما تبدأ."},
  {"id": "motivation_5", "text": "انت مش لازم تخلص كل حاجة النهاردة. خلّص الجزء اللي قدامك.", "moment": "mid_session", "uses_name": false, "emoji": false},
  {"id": "joke_1", "text": "أربعين دقيقة مذاكرة وعشر دقايق راحة. الخطة دي بتفشل معانا كلنا، عادي.", "moment": "break", "uses_name": false, "emoji": false},
  {"id": "joke_2", "text": "{name}، لو التركيز بيتباع بالكيلو، كنا اشترينا منه.", "moment": "mid_session", "uses_name": true, "emoji": false, "text_no_name": "لو التركيز بيتباع بالكيلو، كنا اشترينا منه."},
  {"id": "joke_3", "text": "الكتاب ده بيبصلي من ساعة وأنا ببصله. مين فينا هيستسلم الأول؟", "moment": "break", "uses_name": false, "emoji": false},
  {"id": "joke_4", "text": "انا مش بعندك، بس الكتاب ده مش هيفتح لوحده.", "moment": "break", "uses_name": false, "emoji": false},
  {"id": "joke_5", "text": "لو النوم كان مادة، كنا جبنا الدرجة النهائية من غير مذاكرة.", "moment": "mid_session", "uses_name": false, "emoji": false},
  {"id": "scripture_1", "text": "وَأَن لَّيْسَ لِلْإِنسَٰنِ إِلَّا مَا سَعَىٰ", "moment": "session_start", "uses_name": false, "emoji": false, "source": {"kind": "quran", "display": "النجم: 39"}},
  {"id": "scripture_2", "text": "وَقُل رَّبِّ زِدْنِى عِلْمًۭا", "moment": "mid_session", "uses_name": false, "emoji": false, "source": {"kind": "quran", "display": "طه: 114"}},
  {"id": "scripture_3", "text": "احْرِصْ عَلَى مَا يَنْفَعُكَ وَاسْتَعِنْ بِاللَّهِ وَلاَ تَعْجِزْ", "moment": "after_gap", "uses_name": false, "emoji": false, "source": {"kind": "hadith", "display": "رواه مسلم"}},
  {"id": "scripture_4", "text": "فَإِنَّ مَعَ ٱلْعُسْرِ يُسْرًا", "moment": "after_gap", "uses_name": false, "emoji": false, "source": {"kind": "quran", "display": "الشرح: 5"}},
  {"id": "scripture_5", "text": "مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُفَقِّهْهُ فِي الدِّينِ", "moment": "session_start", "uses_name": false, "emoji": false, "source": {"kind": "hadith", "display": "البخاري: 71"}},
  {"id": "frustration_1", "text": "اللي حصل مش مقياس ليك. يوم وحش، وخلاص.", "moment": "after_gap", "uses_name": false, "emoji": false},
  {"id": "frustration_2", "text": "{name}، خد نفس. مش كل محاولة لازم تطلع صح من أول مرة.", "moment": "after_gap", "uses_name": true, "emoji": false, "text_no_name": "خد نفس. مش كل محاولة لازم تطلع صح من أول مرة."},
  {"id": "frustration_3", "text": "تعبت؟ طبيعي. ارتاح شوية والجلسة مستنياك.", "moment": "session_end", "uses_name": false, "emoji": false},
  {"id": "frustration_4", "text": "حاسس إنك مش فاهم؟ ده مش غباء، ده إنك لسه في النص.", "moment": "mid_session", "uses_name": false, "emoji": false},
  {"id": "frustration_5", "text": "اليوم الوحش مش هيفضل وحش. ذاكر اللي تقدر عليه واقفل.", "moment": "after_gap", "uses_name": false, "emoji": false},
  {"id": "passion_1", "text": "فكر في الحاجة اللي بتشدك في المادة دي، وابدأ منها.", "moment": "session_start", "uses_name": false, "emoji": false},
  {"id": "passion_2", "text": "{name}، لما تلاقي اللي بتحبه في الموضوع، المذاكرة بتبقى شكل تاني.", "moment": "mid_session", "uses_name": true, "emoji": false, "text_no_name": "لما تلاقي اللي بتحبه في الموضوع، المذاكرة بتبقى شكل تاني."},
  {"id": "passion_3", "text": "خلي عندك سؤال انت عايز تعرف إجابته، وذاكر عشان توصل له.", "moment": "session_start", "uses_name": false, "emoji": false},
  {"id": "passion_4", "text": "افتكر آخر حاجة فهمتها لوحدك. اللحظة دي هي السبب اللي انت هنا عشانه.", "moment": "mid_session", "uses_name": false, "emoji": false},
  {"id": "passion_5", "text": "المادة اللي بتكرهها غالبًا اللي لسه حد ما شرحهاش لك صح.", "moment": "session_start", "uses_name": false, "emoji": false},
  {"id": "laziness_1", "text": "خمس دقايق بس. لو مش عايز تكمل بعدهم، سيبها.", "moment": "session_start", "uses_name": false, "emoji": false},
  {"id": "laziness_2", "text": "مش محتاج طاقة، محتاج تبدأ.", "moment": "after_gap", "uses_name": false, "emoji": false},
  {"id": "laziness_3", "text": "قوم اغسل وشك وارجع، وأنا مستنيك.", "moment": "mid_session", "uses_name": false, "emoji": false},
  {"id": "laziness_4", "text": "مش محتاج تحمس. محتاج تقعد على الكرسي وتفتح الكتاب.", "moment": "session_start", "uses_name": false, "emoji": false},
  {"id": "laziness_5", "text": "البريك ده مش هيكمل لوحده. قوم قبل ما يبقى نوم.", "moment": "break", "uses_name": false, "emoji": false},
  {"id": "surprise_1", "text": "لو قريت السطر ده، خدلك بريك صغير على حسابي.", "moment": "break", "uses_name": false, "emoji": false},
  {"id": "surprise_2", "text": "سؤال عشوائي: آخر حاجة اتعلمتها وانت مش بذاكر؟", "moment": "break", "uses_name": false, "emoji": false},
  {"id": "surprise_3", "text": "{name}، انت مش متأخر. لسه في وقت تبدأ.", "moment": "after_gap", "uses_name": true, "emoji": false, "text_no_name": "انت مش متأخر. لسه في وقت تبدأ."},
  {"id": "surprise_4", "text": "سؤال: لو عندك ساعة فاضية النهاردة، هتعمل فيها إيه؟", "moment": "break", "uses_name": false, "emoji": false},
  {"id": "surprise_5", "text": "قوم اشرب مية وارجع. مش هزار، ده بيفرق فعلاً.", "moment": "mid_session", "uses_name": false, "emoji": false},
  {"id": "celebration_1", "text": "{name}، أول جلسة النهاردة خلصت. أول واحدة هي اللي بتكسر اليوم.", "moment": "celebration_first_today", "uses_name": true, "emoji": false, "text_no_name": "أول جلسة النهاردة خلصت. أول واحدة هي اللي بتكسر اليوم."},
  {"id": "celebration_2", "text": "جلسة كمان خلصت. اليوم ماشي في اتجاه واحد.", "moment": "celebration_regular", "uses_name": false, "emoji": false},
  {"id": "celebration_3", "text": "وصلت لعشرين ساعة الأسبوع ده. ده شغل انت اللي عملته.", "moment": "celebration_weekly_goal", "uses_name": false, "emoji": false},
  {"id": "celebration_4", "text": "دي أول جلسة ليك هنا. البداية أصعب حاجة، وانت عديتها.", "moment": "celebration_first_ever", "uses_name": false, "emoji": false},
  {"id": "celebration_5", "text": "رجعت. ده أهم من إنك ما غبتش.", "moment": "celebration_return", "uses_name": false, "emoji": false},
];
