// BolKeSeekho — Hindi (Devanagari) language pack
import type { Strings } from "@/lib/i18n/strings";

export const hi: Strings = {
  greeting: {
    hi: "नमस्ते, आज क्या सीखना है?",
    roman: "Namaste, aaj kya seekhna hai?",
    en: "Hello, what would you like to learn today?",
  },
  confirmStruggling: {
    hi: "अच्छा, तुम्हें {topic} में दिक्कत हो रही है, सही?",
    roman: "Achha, tumhe {topic} mein dikkat ho rahi hai, sahi?",
    en: "Okay, you are finding {topic} difficult, right?",
  },
  confirmCurious: {
    hi: "अच्छा, तुम {topic} के बारे में जानना चाहते हो, सही?",
    roman: "Achha, tum {topic} ke baare mein jaanna chahte ho, sahi?",
    en: "Okay, you want to learn about {topic}, right?",
  },
  confirmNo: {
    hi: "कोई बात नहीं, फिर से बोलो",
    roman: "Koi baat nahi, phir se bolo",
    en: "No problem, please say it again.",
  },
  notHeard: {
    hi: "मुझे ठीक से सुनाई नहीं दिया, थोड़ा पास आके बोलो",
    roman: "Mujhe theek se sunayi nahi diya, thoda paas aake bolo",
    en: "I could not hear you properly, please come a little closer.",
  },
  thinkingPause: {
    hi: "कोई बात नहीं, सोचने दो, हिंट चाहिए?",
    roman: "Koi baat nahi, sochne do, hint chahiye?",
    en: "No problem, take your time. Do you want a hint?",
  },
  wrongReteach: {
    hi: "अच्छा try, चलो एक और तरीके से देखते हैं",
    roman: "Achha try, chalo ek aur tarike se dekhte hain",
    en: "Good try! Let us look at it another way.",
  },
  correct: [
    {
      hi: "शाबाश! बिल्कुल सही!",
      roman: "Shabaash! Bilkul sahi!",
      en: "Well done! That is correct!",
    },
    {
      hi: "बहुत बढ़िया! एकदम सही!",
      roman: "Bahut badhiya! Ekdam sahi!",
      en: "Excellent! Absolutely right!",
    },
    {
      hi: "वाह! तुमने सही जवाब दिया!",
      roman: "Wah! Tumne sahi jawab diya!",
      en: "Wonderful! You got it right!",
    },
  ],
  retry: [
    {
      hi: "अच्छा try, चलो एक और तरीके से देखते हैं",
      roman: "Achha try, chalo ek aur tarike se dekhte hain",
      en: "Good try! Let us look at it another way.",
    },
    {
      hi: "कोशिश अच्छी थी! चलो दूसरे तरीके से समझते हैं",
      roman: "Koshish achhi thi! Chalo doosre tarike se samajhte hain",
      en: "Nice try! Let us understand it differently.",
    },
    {
      hi: "बढ़िया कोशिश! एक और तरीके से देखो",
      roman: "Badhiya koshish! Ek aur tarike se dekho",
      en: "Great effort! Let us try a different approach.",
    },
  ],
  offerAfterCorrect: {
    hi: "यह लेसन पूरा हुआ! अब इस पर कोई भी सवाल पूछो, या नया टॉपिक चुनो।",
    roman: "Yeh lesson poora hua! Ab is par koi bhi sawal poochho, ya naya topic chuno.",
    en: "Lesson complete! Ask any question about this topic, or pick a new topic.",
  },
  gracefulExit: {
    hi: "कोई बात नहीं, यह थोड़ा मुश्किल है। चलो धीरे-धीरे चलते हैं, या बाद में वापस आते हैं।",
    roman:
      "Koi baat nahi, yeh thoda mushkil hai. Chalo dheere dheere chalte hain, ya baad mein wapas aate hain.",
    en: "That is okay, this one is a bit tricky. We can go slower, or come back later.",
  },
  offTopicSteer: {
    hi: "यह पढ़ाई वाली बात नहीं लग रही। चलो, कुछ सीखते हैं!",
    roman: "Yeh padhai wali baat nahi lag rahi. Chalo, kuch seekhte hain!",
    en: "That does not sound like schoolwork. Let us learn something!",
  },
  selfHarmHelp: {
    hi: "अगर तुम परेशान हो या चोट लगी है, तो किसी बड़े जैसे मम्मी-पापा या टीचर से बात करो। तुम 1098 (CHILDLINE) पर भी कॉल कर सकते हो।",
    roman:
      "Agar tum pareshan ho ya chot lagi hai, toh kisi bade jaise mummy-papa ya teacher se baat karo. Tum 1098 (CHILDLINE) par bhi call kar sakte ho.",
    en: "If you are hurting or upset, please talk to a trusted grown-up like a parent or teacher. You can also call CHILDLINE at 1098.",
  },
  aiNotSetNote: {
    hi: "AI लेसन अभी बंद हैं (key नहीं लगी है)। नीचे से कोई विषय चुनो!",
    roman: "AI lessons abhi band hain (key not set). Neeche se koi topic chuno!",
    en: "AI lessons are off (key not set). Pick a topic below!",
  },
  buildingLesson: {
    hi: "एक मिनट, लेसन तैयार करते हैं।",
    roman: "Ek minute, lesson taiyaar karte hain.",
    en: "One moment, getting your lesson ready.",
  },
  pictureFallback: {
    hi: "चलो, तस्वीर पर दबाओ।",
    roman: "Chalo, tasveer par dabao.",
    en: "Okay, just tap a picture.",
  },
  micPermissionDenied: {
    hi: "माइक की अनुमति बंद है। एड्रेस बार के पास माइक या ताले का निशान दबाओ, Allow चुनो, फिर पेज दोबारा खोलो।",
    roman:
      "Mic ki permission band hai. Address bar ke paas mic ya taale ka nishaan dabao, Allow chuno, phir page dobara kholo.",
    en: "The microphone is blocked. Tap the mic or lock icon near the address bar, choose Allow, then reload the page.",
  },
  unsupportedBrowser: {
    hi: "यह ऐप Chrome में चलता है। Chrome खोलो।",
    roman: "Yeh app Chrome mein chalta hai. Chrome kholo.",
    en: "This app works in Chrome. Please open Chrome.",
  },
  checkInternet: {
    hi: "इंटरनेट चेक करो और फिर से कोशिश करो।",
    roman: "Internet check karo aur phir se koshish karo.",
    en: "Please check your internet and try again.",
  },
  soundUnavailable: {
    hi: "इस डिवाइस पर आवाज़ उपलब्ध नहीं है।",
    roman: "Is device par awaaz uplabdh nahi hai.",
    en: "Sound is not available on this device.",
  },
  haaYaNahi: {
    hi: "हाँ या नहीं?",
    roman: "Haan ya nahi?",
    en: "Yes or no?",
  },
  ui: {
    chooseLang: "अपनी भाषा चुनो",
    tapToSpeak: "बोलने के लिए दबाओ",
    listening: "सुन रहा हूँ...",
    speaking: "बोल रहा हूँ...",
    thinking: "सोच रहा हूँ...",
    blocked: "माइक बंद है",
    ruko: "रुको",
    phirSe: "फिर से",
    aage: "आगे",
    play: "चालू करो",
    tryAgain: "फिर से कोशिश करो",
    goSlower: "धीरे चलो",
    comeBackLater: "बाद में आओ",
    harderQuestion: "थोड़ा मुश्किल सवाल",
    newTopic: "नया टॉपिक",
    chooseTopic: "कोई विषय चुनो",
    typePlaceholder: "यहाँ लिखकर भी पूछ सकते हो...",
    send: "भेजो",
    askDoubt: "सवाल पूछो",
    askDoubtPrompt: "इस तस्वीर के बारे में कुछ भी पूछो! जैसे: कौन बड़ा या छोटा है?",
    backToLesson: "लेसन पर वापस",
    askPlaceholder: "अपना सवाल पूछो (जैसे: कौन सबसे बड़ा है?)",
    dragHint3d: "3D घुमाने के लिए खींचो",
    aiLabel: "AI",
    offlineLabel: "Offline",
    insecureContextHelp: "माइक चलाने के लिए localhost या https पर खोलो।",
    tapAndSpeakNote: "दबाओ और बोलो!",
    typeFieldLabel: "टॉपिक लिखो",
    askFieldLabel: "सवाल लिखो",
    keyFactsTitle: "ज़्यादा जानें (किसी भी point पर दबाकर सवाल पूछो)",
    tapToInterrupt: "बोल रहा हूँ — बोलने के लिए माइक दबाओ",
    no3dModelTitle: "इसका 3D मॉडल अभी उपलब्ध नहीं है",
    no3dModelBody:
      'अभी "{topic}" के लिए इंटरैक्टिव 3D मॉडल नहीं बन पाया। माइक दबाकर दोबारा पूछो या नीचे से दूसरा विषय चुनो।',
    cancelBuild: "रद्द करें",
    topicsLearnedOne: "1 विषय सीखा",
    topicsLearnedMany: "{n} विषय सीखे",
    micSteps: [
      "1. ऊपर address bar में ताले (🔒) या mic के निशान पर दबाओ",
      "2. Microphone को 'Allow' चुनो",
      "3. नीचे 'फिर से कोशिश करो' दबाओ",
    ],
    buildStages: [
      "टॉपिक को गहराई से समझ रहे हैं...",
      "इंटरैक्टिव 3D मॉडल डिज़ाइन हो रहा है...",
      "2D चित्र और लेबल तैयार हो रहे हैं...",
      "आसान उदाहरण और सवाल बन रहे हैं...",
    ],
  },
};

