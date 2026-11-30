export const languages = [
  ['en-IN', 'English'], ['ml-IN', 'മലയാളം'], ['kn-IN', 'ಕನ್ನಡ'],
  ['hi-IN', 'हिन्दी'], ['ta-IN', 'தமிழ்'], ['te-IN', 'తెలుగు'],
  ['bn-IN', 'বাংলা'], ['mr-IN', 'मराठी'], ['gu-IN', 'ગુજરાતી'],
  ['pa-IN', 'ਪੰਜਾਬੀ'], ['od-IN', 'ଓଡ଼ିଆ'],
].map(([code, label]) => ({ code, label }));

export const targets = [
  { id: 'kiosk-a', type: 'kiosk', name: 'Snacks Kiosk', zone: 'A' },
  { id: 'kiosk-b', type: 'kiosk', name: 'Everyday Kiosk', zone: 'B' },
  { id: 'kiosk-c', type: 'kiosk', name: 'Dry Fruits Kiosk', zone: 'C' },
  { id: 'kiosk-d', type: 'kiosk', name: 'Personal Care Kiosk', zone: 'D' },
  { id: 'staff-a', type: 'staff', name: 'Snacks Staff', zone: 'A' },
  { id: 'staff-b', type: 'staff', name: 'Everyday Staff', zone: 'B' },
  { id: 'staff-c', type: 'staff', name: 'Dry Fruits Staff', zone: 'C' },
  { id: 'staff-d', type: 'staff', name: 'Personal Care Staff', zone: 'D' },
  { id: 'cashier', type: 'cashier', name: 'Cashier' },
];

// `available` is the inventory source for both spoken replies and the rendered shelf.
const entries = [
  ['good-day', 'Good Day Biscuits', 'A1', '#d72650', 'box', true, 'goodday|good day biscuit|biscuit|biscuits|cookie|cookies|ബിസ്കറ്റ്|ബിസ്ക്കറ്റ്|ബിസ്കറ്റുകൾ|ബിസ്കറ്റ്‌സ്|ഗുഡ് ഡേ|ബിസ്‌ക്കറ്റ്|ಬಿಸ್ಕತ್ತು|ಬಿಸ್ಕತ್|ಬಿಸ್ಕಿಟ್|ಗುಡ್ ಡೇ|बिस्कुट|बिस्किट|बिस्किटे|गुड डे|பிஸ்கட்|பிஸ்கெட்|குட் டே|బిస్కెట్|బిస్కట్లు|బిస్కెట్లు|గుడ్ డే|বিস্কুট|গুড ডে|બિસ્કિટ|ગુડ ડે|ਬਿਸਕੁਟ|ਗੁੱਡ ਡੇ|ବିସ୍କୁଟ|ଗୁଡ୍ ଡେ'],
  ['chocolate', 'Chocolate', 'A1', '#653b91', 'bar', true, 'chocolates|cadbury|cocoa bar|ചോക്ലേറ്റ്|ಚಾಕೊಲೇಟ್|चॉकलेट|சாக்லேட்|చాక్లెట్|চকলেট'],
  ['cupcake', 'Cupcakes', 'A1', '#e98289', 'cup', true, 'cup cake|cup cakes|cupcake|cake|കപ്പ് കേക്ക്|ಕಪ್ ಕೇಕ್|कपकेक|கப்கேக்|కప్ కేక్'],
  ['bun', 'Milk Buns', 'A2', '#ed9644', 'bag', true, 'bun|buns|milk bun|bread roll|bread rolls|ബൺ|ಬನ್|बन|பன்|బన్'],
  ['bread', 'Sandwich Bread', 'A2', '#dfad68', 'bag', true, 'bread|sliced bread|loaf|ബ്രെഡ്|ಬ್ರೆಡ್|ब्रेड|பிரெட்|బ్రెడ్|পাউরুটি'],
  ['utensils', 'Kitchen Utensils', 'B1', '#6b8498', 'box', true, 'utensil|utensils|kitchen tools|vessels|vessel|പാത്രങ്ങൾ|പാത്രം|ಅಡುಗೆ ಪಾತ್ರೆಗಳು|ಪಾತ್ರೆ|बर्तन|பாத்திரங்கள்|పాత్రలు'],
  ['spoon', 'Steel Spoons', 'B1', '#a6b9bd', 'pack', true, 'spoon|spoons|steel spoon|സ്പൂൺ|ಚಮಚ|ಚಮಚಗಳು|चम्मच|கரண்டி|చెంచా'],
  ['brush', 'Toothbrush', 'B1', '#54acb3', 'pack', true, 'brush|brushes|tooth brush|toothbrushes|ബ്രഷ്|ടൂത്ത് ബ്രഷ്|ಬ್ರಷ್|ಟೂತ್ ಬ್ರಷ್|ब्रश|टूथब्रश|பல் துலக்கி|టూత్ బ్రష్'],
  ['soap', 'Bath Soap', 'B2', '#4fbaaa', 'box', true, 'soap|soaps|bath soap|സോപ്പ്|സോപ്പുകൾ|ಸಾಬೂನು|ಸೋಪ್|साबुन|சோப்பு|సబ్బు|সাবান'],
  ['paste', 'Toothpaste', 'B2', '#3079c8', 'box', true, 'paste|tooth paste|ടൂത്ത് പേസ്റ്റ്|പേസ്റ്റ്|ಟೂತ್ ಪೇಸ್ಟ್|ಪೇಸ್ಟ್|टूथपेस्ट|पेस्ट|பற்பசை|టూత్ పేస్ట్'],
  ['shampoo', 'Shampoo', 'B2', '#b178d0', 'bottle', false, 'shampoo|shampoos|hair shampoo|ഷാംപൂ|ഷാമ്പൂ|ಶಾಂಪೂ|ಶಾಂಪೂವು|शैम्पू|शैम्पु|शैंपू|शॅम्पू|ஷாம்பு|షాంపూ|শ্যাম্পু|શેમ્પૂ|ਸ਼ੈਂਪੂ|ସାମ୍ପୁ|ସାମ୍ପୂ|ଶାମ୍ପୁ'],
  ['conditioner', 'Hair Conditioner', 'B2', '#8c75cf', 'bottle', true, 'conditioner|hair conditioner|കണ്ടീഷണർ|ಕಂಡಿಷನರ್|कंडीशनर|கண்டிஷனர்|కండిషనర్'],
  ['dry-fruits', 'Mixed Dry Fruits', 'C1', '#d58740', 'bag', true, 'dry fruits|dry fruit|dried fruits|dryfruit|ഉണക്കമുന്തിരി|ഉണക്കപ്പഴങ്ങൾ|ഡ്രൈ ഫ്രൂട്ട്സ്|ಒಣ ಹಣ್ಣುಗಳು|ड्राई फ्रूट्स|सूखे मेवे|உலர் பழங்கள்|ఎండు పండ్లు'],
  ['almonds', 'Almonds / Badam', 'C1', '#cc8a44', 'jar', true, 'almond|almonds|badam|baadam|almond nuts|ബദാം|ബദാം പരിപ്പ്|ಬಾದಾಮಿ|बादाम|பாதாம்|బాదం|বাদাম'],
  ['nuts', 'Mixed Nuts', 'C1', '#a77f3f', 'jar', true, 'nuts|nut|mixed nut|mixed nuts|പരിപ്പ്|നട്സ്|ಬೀಜಗಳು|ನಟ್ಸ್|मेवे|नट्स|கொட்டைகள்|గింజలు'],
  ['cashews', 'Cashews', 'C2', '#dda35b', 'jar', true, 'cashew|cashew nut|cashew nuts|kaju|കശുവണ്ടി|ഗോഡಂಬി|ಗೋಡಂಬಿ|काजू|முந்திரி|జీడిపప్పు|কাজু'],
  ['dates', 'Dates / Khajur', 'C2', '#783e32', 'bag', true, 'date|dates|kajur|khajur|kharjur|ഈന്തപ്പഴം|ಖರ್ಜೂರ|खजूर|பேரீச்சம் பழம்|ఖర్జూరం|খেজুর'],
  ['pads', 'Sanitary Pads', 'D1', '#d36c9e', 'box', true, 'pad|pads|sanitary pad|sanitary napkins|sanitary napkin|menstrual pads|സാനിറ്ററി പാഡ്|സാനിറ്ററി പാഡുകൾ|പാഡ്|ಸ್ಯಾನಿಟರಿ ಪ್ಯಾಡ್|सैनिटरी पैड|पैड|சானிட்டரி நாப்கின்|శానిటరీ ప్యాడ్స్'],
  ['napkins', 'Paper Napkins', 'D1', '#64a2d6', 'box', true, 'napkin|napkins|paper napkin|tissues|paper tissues|നാപ്കിൻ|പേപ്പർ നാപ്കിൻ|ನಾಪ್ಕಿನ್|नैपकिन|நாப்கின்|నాప్కిన్'],
  ['tampons', 'Tampons', 'D1', '#ad74b6', 'box', true, 'tampon|tampons|tampoons|ടാംപോൺ|ಟ್ಯಾಂಪೂನ್|टैम्पॉन|டாம்பான்|టాంపాన్'],
  ['diapers', 'Baby Diapers', 'D1', '#6ba9d4', 'bag', true, 'diaper|diapers|nappy|nappies|baby diaper|കുഞ്ഞിന്റെ ഡയപ്പർ|ഡയപ്പർ|ಡಯಾಪರ್|डायपर|டயப்பர்|డైపర్'],
  ['adult-diaper', 'Adult Diapers', 'D1', '#858cb7', 'bag', true, 'adult diaper|adult diapers| മുതിർന്നവരുടെ ഡയപ്പർ|ಅಡಲ್ಟ್ ಡಯಾಪರ್|एडल्ट डायपर|அடல்ட் டயப்பர்|అడల్ట్ డైపర్'],
  ['cream', 'Moisturizing Cream', 'D2', '#dbb4bb', 'jar', true, 'cream|creams|moisturizer|moisturising cream|ക്രീം|ಕ್ರೀಮ್|क्रीम|கிரீம்|క్రీమ్'],
  ['face-wash', 'Face Wash', 'D2', '#6bbfb0', 'bottle', true, 'face wash|facewash|facial cleanser|ഫേസ് വാഷ്|ಫೇಸ್ ವಾಶ್|फेस वॉश|பேஸ் வாஷ்|ఫేస్ వాష్'],
  ['lotion', 'Body Lotion', 'D2', '#e8a8a5', 'bottle', true, 'lotion|body lotion|lotions|ലോഷൻ|ಲೋಷನ್|लोशन|லோஷன்|లోషన్'],
];

const demoPrices = {
  'good-day': 45, chocolate: 65, cupcake: 35, bun: 30, bread: 60,
  utensils: 199, spoon: 79, brush: 49, soap: 55, paste: 95, shampoo: 160, conditioner: 185,
  'dry-fruits': 285, almonds: 260, nuts: 230, cashews: 310, dates: 170,
  pads: 105, napkins: 75, tampons: 249, diapers: 290, 'adult-diaper': 360,
  cream: 150, 'face-wash': 135, lotion: 175,
};

const demoOffers = { 'good-day': { price: 40, minimumBasket: 500 } };

const nextCompartment = new Map();

export const products = entries.map(([id, name, rack, color, shape, available]) => {
  const section = rack[0];
  const start = nextCompartment.get(section) ?? 1;
  const compartments = Array.from({ length: 4 }, (_, index) => `${section}${start + index}`);
  nextCompartment.set(section, start + compartments.length);
  return {
    id, name, section, rack, shelf: compartments[0], compartments, color, shape, available,
    price: demoPrices[id], offer: demoOffers[id] ?? null,
  };
});

const localized = {
  'good-day': [
    'Good Day ബിസ്കറ്റ്', 'Good Day ಬಿಸ್ಕತ್ತು', 'गुड डे बिस्कुट', 'குட் டே பிஸ்கட்', 'గుడ్ డే బిస్కెట్',
    'গুড ডে বিস্কুট', 'गुड डे बिस्किटे', 'ગુડ ડે બિસ્કિટ', 'ਗੁੱਡ ਡੇ ਬਿਸਕੁਟ', 'ଗୁଡ୍ ଡେ ବିସ୍କୁଟ',
  ],
  chocolate: ['ചോക്ലേറ്റ്', 'ಚಾಕೊಲೇಟ್', 'चॉकलेट', 'சாக்லேட்', 'చాక్లెట్'],
  cupcake: ['കപ്പ് കേക്ക്', 'ಕಪ್ ಕೇಕ್', 'कपकेक', 'கப்கேக்', 'కప్ కేక్'],
  bun: ['മിൽക്ക് ബൺ', 'ಮಿಲ್ಕ್ ಬನ್', 'मिल्क बन', 'மில்க் பன்', 'మిల్క్ బన్'],
  bread: ['ബ്രെഡ്', 'ಬ್ರೆಡ್', 'ब्रेड', 'பிரெட்', 'బ్రెడ్'],
  utensils: ['അടുക്കള പാത്രങ്ങൾ', 'ಅಡುಗೆ ಪಾತ್ರೆಗಳು', 'रसोई के बर्तन', 'சமையல் பாத்திரங்கள்', 'వంట పాత్రలు'],
  spoon: ['സ്റ്റീൽ സ്പൂൺ', 'ಸ್ಟೀಲ್ ಚಮಚ', 'स्टील के चम्मच', 'ஸ்டீல் கரண்டி', 'స్టీల్ చెంచాలు'],
  brush: ['ടൂത്ത് ബ്രഷ്', 'ಟೂತ್ ಬ್ರಷ್', 'टूथब्रश', 'பல் துலக்கி', 'టూత్ బ్రష్'],
  soap: ['കുളി സോപ്പ്', 'ಸ್ನಾನದ ಸಾಬೂನು', 'नहाने का साबुन', 'குளியல் சோப்பு', 'స్నానపు సబ్బు'],
  paste: ['ടൂത്ത് പേസ്റ്റ്', 'ಟೂತ್ ಪೇಸ್ಟ್', 'टूथपेस्ट', 'பற்பசை', 'టూత్ పేస్ట్'],
  shampoo: ['ഷാംപൂ', 'ಶಾಂಪೂ', 'शैंपू', 'ஷாம்பு', 'షాంపూ', 'শ্যাম্পু', 'शॅम्पू', 'શેમ્પૂ', 'ਸ਼ੈਂਪੂ', 'ସାମ୍ପୁ'],
  conditioner: ['കണ്ടീഷണർ', 'ಕಂಡಿಷನರ್', 'कंडीशनर', 'கண்டிஷனர்', 'కండిషనర్'],
  'dry-fruits': ['ഉണക്കപ്പഴങ്ങൾ', 'ಒಣ ಹಣ್ಣುಗಳು', 'सूखे मेवे', 'உலர் பழங்கள்', 'ఎండు పండ్లు'],
  almonds: ['ബദാം', 'ಬಾದಾಮಿ', 'बादाम', 'பாதாம்', 'బాదం'],
  nuts: ['മിക്സ്ഡ് നട്സ്', 'ಮಿಶ್ರ ಬೀಜಗಳು', 'मिश्रित मेवे', 'கலப்புக் கொட்டைகள்', 'మిశ్రమ గింజలు'],
  cashews: ['കശുവണ്ടി', 'ಗೋಡಂಬಿ', 'काजू', 'முந்திரி', 'జీడిపప్పు'],
  dates: ['ഈന്തപ്പഴം', 'ಖರ್ಜೂರ', 'खजूर', 'பேரீச்சம் பழம்', 'ఖర్జూరం'],
  pads: ['സാനിറ്ററി പാഡുകൾ', 'ಸ್ಯಾನಿಟರಿ ಪ್ಯಾಡ್‌ಗಳು', 'सैनिटरी पैड', 'சானிட்டரி நாப்கின்', 'శానిటరీ ప్యాడ్స్'],
  napkins: ['പേപ്പർ നാപ്കിൻ', 'ಪೇಪರ್ ನಾಪ್ಕಿನ್', 'पेपर नैपकिन', 'பேப்பர் நாப்கின்', 'పేపర్ నాప్కిన్'],
  tampons: ['ടാംപോൺ', 'ಟ್ಯಾಂಪೂನ್', 'टैम्पॉन', 'டாம்பான்', 'టాంపాన్'],
  diapers: ['കുഞ്ഞിന്റെ ഡയപ്പർ', 'ಮಕ್ಕಳ ಡಯಾಪರ್', 'बेबी डायपर', 'குழந்தை டயப்பர்', 'బేబీ డైపర్'],
  'adult-diaper': ['മുതിർന്നവരുടെ ഡയപ്പർ', 'ಅಡಲ್ಟ್ ಡಯಾಪರ್', 'एडल्ट डायपर', 'அடல்ட் டயப்பர்', 'అడల్ట్ డైపర్'],
  cream: ['മോയ്സ്ചറൈസിംഗ് ക്രീം', 'ಮಾಯಿಶ್ಚರೈಸಿಂಗ್ ಕ್ರೀಮ್', 'मॉइस्चराइज़िंग क्रीम', 'மாய்ஸ்சரைசிங் கிரீம்', 'మాయిశ్చరైజింగ్ క్రీమ్'],
  'face-wash': ['ഫേസ് വാഷ്', 'ಫೇಸ್ ವಾಶ್', 'फेस वॉश', 'பேஸ் வாஷ்', 'ఫేస్ వాష్'],
  lotion: ['ബോഡി ലോഷൻ', 'ಬಾಡಿ ಲೋಷನ್', 'बॉडी लोशन', 'பாடி லோஷன்', 'బాడీ లోషన్'],
};

const localizedProductLocales = ['ml-IN', 'kn-IN', 'hi-IN', 'ta-IN', 'te-IN', 'bn-IN', 'mr-IN', 'gu-IN', 'pa-IN', 'od-IN'];

const phrases = {
  'en-IN': {
    aisles: ['Snacks & Bakery', 'Kitchen & Daily Essentials', 'Dry Fruits & Nuts', 'Personal Care & Hygiene'],
    found: (item, aisle, shelf) => `You can find ${item} in ${aisle}, on shelf ${shelf}.`,
    missing: (item) => `${item}: currently out of stock.`,
    unknown: 'Could you say the name of the product again? I could not find that item in the store catalog.',
  },
  'ml-IN': {
    aisles: ['സ്നാക്ക്സും ബേക്കറിയും', 'അടുക്കളയും ദൈനംദിന സാധനങ്ങളും', 'ഉണക്കപ്പഴങ്ങളും നട്സും', 'വ്യക്തിഗത പരിചരണവും ശുചിത്വവും'],
    found: (item, aisle, shelf) => `${item} ലഭ്യമാണ്. ${aisle} വിഭാഗത്തിലെ ${shelf} നമ്പർ ഷെൽഫിൽ അത് കാണാം.`,
    missing: (item) => `${item} ഇപ്പോൾ സ്റ്റോക്കില്ല.`,
    unknown: 'ആ സാധനം കടയുടെ പട്ടികയിൽ കണ്ടെത്താനായില്ല. ദയവായി പേര് വീണ്ടും പറയാമോ?',
  },
  'kn-IN': {
    aisles: ['ತಿಂಡಿ ಮತ್ತು ಬೇಕರಿ', 'ಅಡುಗೆ ಮತ್ತು ದೈನಂದಿನ ಸಾಮಗ್ರಿ', 'ಒಣ ಹಣ್ಣುಗಳು ಮತ್ತು ಬೀಜಗಳು', 'ವೈಯಕ್ತಿಕ ಆರೈಕೆ ಮತ್ತು ನೈರ್ಮಲ್ಯ'],
    found: (item, aisle, shelf) => `${item} ಲಭ್ಯವಿದೆ. ${aisle} ವಿಭಾಗದ ${shelf} ಕಪಾಟಿನಲ್ಲಿ ಸಿಗುತ್ತದೆ.`,
    missing: (item) => `${item} ಈಗ ಸ್ಟಾಕ್‌ನಲ್ಲಿ ಇಲ್ಲ.`,
    unknown: 'ಆ ವಸ್ತು ಅಂಗಡಿಯ ಪಟ್ಟಿಯಲ್ಲಿ ಸಿಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಹೆಸರನ್ನು ಮತ್ತೆ ಹೇಳುತ್ತೀರಾ?',
  },
  'hi-IN': {
    aisles: ['स्नैक्स और बेकरी', 'रसोई और रोज़मर्रा का सामान', 'सूखे मेवे और नट्स', 'व्यक्तिगत देखभाल और स्वच्छता'],
    found: (item, aisle, shelf) => `${item} उपलब्ध है। यह ${aisle} सेक्शन की ${shelf} शेल्फ पर है।`,
    missing: (item) => `${item} अभी स्टॉक में नहीं है।`,
    unknown: 'यह सामान दुकान की सूची में नहीं मिला। कृपया उसका नाम फिर से बताइए।',
  },
  'ta-IN': {
    aisles: ['சிற்றுண்டி மற்றும் பேக்கரி', 'சமையல் மற்றும் அன்றாடப் பொருட்கள்', 'உலர் பழங்கள் மற்றும் கொட்டைகள்', 'தனிப்பட்ட பராமரிப்பு மற்றும் சுகாதாரம்'],
    found: (item, aisle, shelf) => `${item} கிடைக்கிறது. ${aisle} பிரிவில் ${shelf} அலமாரியில் உள்ளது.`,
    missing: (item) => `${item} தற்போது கையிருப்பில் இல்லை.`,
    unknown: 'அந்தப் பொருள் கடையின் பட்டியலில் கிடைக்கவில்லை. பெயரை மீண்டும் சொல்லுங்கள்.',
  },
  'te-IN': {
    aisles: ['స్నాక్స్ మరియు బేకరీ', 'వంటగది మరియు రోజువారీ వస్తువులు', 'ఎండు పండ్లు మరియు గింజలు', 'వ్యక్తిగత సంరక్షణ మరియు పరిశుభ్రత'],
    found: (item, aisle, shelf) => `${item} అందుబాటులో ఉంది. ${aisle} విభాగంలో ${shelf} అరలో ఉంది.`,
    missing: (item) => `${item} ప్రస్తుతం స్టాక్‌లో లేదు.`,
    unknown: 'ఆ వస్తువు దుకాణం జాబితాలో దొరకలేదు. దయచేసి పేరును మళ్లీ చెప్పండి.',
  },
  'bn-IN': {
    aisles: ['স্ন্যাকস ও বেকারি', 'রান্নাঘর ও দৈনন্দিন সামগ্রী', 'শুকনো ফল ও বাদাম', 'ব্যক্তিগত পরিচর্যা ও স্বাস্থ্যবিধি'],
    found: (item, aisle, shelf) => `${item} পাওয়া যাচ্ছে। ${aisle} বিভাগের ${shelf} তাকটিতে আছে।`,
    missing: (item) => `${item} এখন স্টকে নেই।`,
    unknown: 'পণ্যটি দোকানের তালিকায় পাওয়া যায়নি। দয়া করে নামটি আবার বলুন।',
  },
  'mr-IN': {
    aisles: ['स्नॅक्स आणि बेकरी', 'स्वयंपाकघर आणि दैनंदिन वस्तू', 'सुकामेवा आणि काजू-बदाम', 'वैयक्तिक काळजी आणि स्वच्छता'],
    found: (item, aisle, shelf) => `${item} उपलब्ध आहे. ${aisle} विभागातील ${shelf} कप्प्यात ते मिळेल.`,
    missing: (item) => `${item} सध्या स्टॉकमध्ये नाही.`,
    unknown: 'हा माल दुकानाच्या यादीत सापडला नाही. कृपया नाव पुन्हा सांगा.',
  },
  'gu-IN': {
    aisles: ['નાસ્તો અને બેકરી', 'રસોડું અને રોજિંદી ચીજવસ્તુઓ', 'સૂકા ફળ અને મેવા', 'વ્યક્તિગત સંભાળ અને સ્વચ્છતા'],
    found: (item, aisle, shelf) => `${item} ઉપલબ્ધ છે. ${aisle} વિભાગમાં ${shelf} શેલ્ફ પર છે.`,
    missing: (item) => `${item} હાલમાં સ્ટોકમાં નથી.`,
    unknown: 'સ્ટોરની યાદીમાં તે વસ્તુ મળી નથી. કૃપા કરીને નામ ફરી કહો.',
  },
  'pa-IN': {
    aisles: ['ਸਨੈਕਸ ਅਤੇ ਬੇਕਰੀ', 'ਰਸੋਈ ਅਤੇ ਰੋਜ਼ਾਨਾ ਸਮਾਨ', 'ਸੁੱਕੇ ਫਲ ਅਤੇ ਮੇਵੇ', 'ਨਿੱਜੀ ਦੇਖਭਾਲ ਅਤੇ ਸਫ਼ਾਈ'],
    found: (item, aisle, shelf) => `${item} ਉਪਲਬਧ ਹੈ। ਇਹ ${aisle} ਵਿਭਾਗ ਦੀ ${shelf} ਸ਼ੈਲਫ਼ ਉੱਤੇ ਹੈ।`,
    missing: (item) => `${item} ਇਸ ਵੇਲੇ ਸਟਾਕ ਵਿੱਚ ਨਹੀਂ ਹੈ।`,
    unknown: 'ਇਹ ਵਸਤੂ ਦੁਕਾਨ ਦੀ ਸੂਚੀ ਵਿੱਚ ਨਹੀਂ ਮਿਲੀ। ਕਿਰਪਾ ਕਰਕੇ ਨਾਮ ਫਿਰ ਦੱਸੋ।',
  },
  'od-IN': {
    aisles: ['ଜଳଖିଆ ଓ ବେକେରୀ', 'ରୋଷେଇ ଓ ଦୈନନ୍ଦିନ ସାମଗ୍ରୀ', 'ଶୁଖିଲା ଫଳ ଓ ବାଦାମ', 'ବ୍ୟକ୍ତିଗତ ଯତ୍ନ ଓ ସ୍ୱଚ୍ଛତା'],
    found: (item, aisle, shelf) => `${item} ମିଳିବ। ${aisle} ବିଭାଗର ${shelf} ସେଲ୍ଫରେ ଅଛି।`,
    missing: (item) => `${item} ବର୍ତ୍ତମାନ ଷ୍ଟକ୍‌ରେ ନାହିଁ।`,
    unknown: 'ଦୋକାନ ତାଲିକାରେ ସେହି ସାମଗ୍ରୀ ମିଳିଲା ନାହିଁ। ଦୟାକରି ନାମ ପୁଣି କୁହନ୍ତୁ।',
  },
};

const commercePhrases = {
  'en-IN': {
    price: (amount) => `The regular price is ₹${amount}.`,
    offer: (amount, minimum) => `The offer price is ₹${amount} when eligible purchases total ₹${minimum} or more.`,
    none: 'There is no active offer for this product.',
  },
  'ml-IN': {
    price: (amount) => `സാധാരണ വില ₹${amount} ആണ്.`,
    offer: (amount, minimum) => `ഓഫറിന് യോഗ്യമായ സാധനങ്ങൾ ₹${minimum} അല്ലെങ്കിൽ അതിലധികം വിലയ്ക്ക് വാങ്ങിയാൽ, ഇത് ₹${amount}യ്ക്ക് കിട്ടും.`,
    none: 'ഈ സാധനത്തിന് ഇപ്പോൾ ഓഫർ ഇല്ല.',
  },
  'kn-IN': {
    price: (amount) => `ಸಾಮಾನ್ಯ ಬೆಲೆ ₹${amount}.`,
    offer: (amount, minimum) => `ಆಫರ್‌ಗೆ ಅರ್ಹವಾದ ವಸ್ತುಗಳ ಖರೀದಿ ಮೊತ್ತ ₹${minimum} ಅಥವಾ ಹೆಚ್ಚಿದ್ದರೆ, ಈ ವಸ್ತು ₹${amount}ಕ್ಕೆ ಸಿಗುತ್ತದೆ.`,
    none: 'ಈ ವಸ್ತುವಿಗೆ ಸದ್ಯ ಯಾವುದೇ ಆಫರ್ ಇಲ್ಲ.',
  },
  'hi-IN': {
    price: (amount) => `सामान्य कीमत ₹${amount} है।`,
    offer: (amount, minimum) => `ऑफ़र में शामिल सामान की कुल खरीद ₹${minimum} या अधिक होने पर यह ₹${amount} में मिलेगा।`,
    none: 'इस सामान पर अभी कोई ऑफ़र नहीं है।',
  },
  'ta-IN': {
    price: (amount) => `வழக்கமான விலை ₹${amount}.`,
    offer: (amount, minimum) => `சலுகைக்குத் தகுதியான பொருட்களின் மொத்தம் ₹${minimum} அல்லது அதற்கு மேல் இருந்தால், இதன் விலை ₹${amount}.`,
    none: 'இந்தப் பொருளுக்கு இப்போது சலுகை இல்லை.',
  },
  'te-IN': {
    price: (amount) => `సాధారణ ధర ₹${amount}.`,
    offer: (amount, minimum) => `ఆఫర్‌కు అర్హమైన వస్తువుల కొనుగోలు మొత్తం ₹${minimum} లేదా అంతకంటే ఎక్కువైతే, ఇది ₹${amount}కు లభిస్తుంది.`,
    none: 'ఈ వస్తువుపై ప్రస్తుతం ఆఫర్ లేదు.',
  },
  'bn-IN': {
    price: (amount) => `সাধারণ দাম ₹${amount}।`,
    offer: (amount, minimum) => `অফারের জন্য যোগ্য কেনাকাটার মোট ₹${minimum} বা তার বেশি হলে, এর দাম ₹${amount}।`,
    none: 'এখন এই পণ্যে কোনো অফার নেই।',
  },
  'mr-IN': {
    price: (amount) => `नेहमीची किंमत ₹${amount} आहे.`,
    offer: (amount, minimum) => `ऑफरसाठी पात्र वस्तूंची एकूण खरेदी ₹${minimum} किंवा जास्त असल्यास, ही वस्तू ₹${amount} ला मिळेल.`,
    none: 'या वस्तूवर सध्या ऑफर नाही.',
  },
  'gu-IN': {
    price: (amount) => `સામાન્ય કિંમત ₹${amount} છે.`,
    offer: (amount, minimum) => `ઓફર માટે પાત્ર વસ્તુઓની ખરીદી ₹${minimum} કે તેથી વધુ હોય, તો આ વસ્તુ ₹${amount}માં મળશે.`,
    none: 'આ વસ્તુ પર હાલમાં કોઈ ઓફર નથી.',
  },
  'pa-IN': {
    price: (amount) => `ਆਮ ਕੀਮਤ ₹${amount} ਹੈ।`,
    offer: (amount, minimum) => `ਆਫ਼ਰ ਵਾਲੀਆਂ ਯੋਗ ਚੀਜ਼ਾਂ ਦੀ ਕੁੱਲ ਖਰੀਦ ₹${minimum} ਜਾਂ ਵੱਧ ਹੋਵੇ ਤਾਂ ਇਹ ਚੀਜ਼ ₹${amount} ਦੀ ਮਿਲੇਗੀ।`,
    none: 'ਇਸ ਚੀਜ਼ ਉੱਤੇ ਹੁਣ ਕੋਈ ਆਫ਼ਰ ਨਹੀਂ ਹੈ।',
  },
  'od-IN': {
    price: (amount) => `ସାଧାରଣ ମୂଲ୍ୟ ₹${amount}।`,
    offer: (amount, minimum) => `ଅଫର ପାଇଁ ଯୋଗ୍ୟ ସାମଗ୍ରୀ କିଣାକିଣି ₹${minimum} କିମ୍ବା ତାଠାରୁ ଅଧିକ ହେଲେ, ଏହା ₹${amount}ରେ ମିଳିବ।`,
    none: 'ଏହି ସାମଗ୍ରୀରେ ବର୍ତ୍ତମାନ କୌଣସି ଅଫର ନାହିଁ।',
  },
};

const languageByBase = new Map(languages.map(({ code }) => [code.split('-')[0], code]));
const scriptLanguages = [
  [/\p{Script=Malayalam}/u, 'ml-IN'], [/\p{Script=Kannada}/u, 'kn-IN'],
  [/\p{Script=Tamil}/u, 'ta-IN'], [/\p{Script=Telugu}/u, 'te-IN'],
  [/\p{Script=Bengali}/u, 'bn-IN'], [/\p{Script=Gujarati}/u, 'gu-IN'],
  [/\p{Script=Gurmukhi}/u, 'pa-IN'], [/\p{Script=Oriya}/u, 'od-IN'],
];

export function supportedLanguage(value) {
  return languageByBase.get(String(value ?? '').toLowerCase().split(/[-_]/, 1)[0]);
}

function normalize(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[\u200C\u200D]/g, '')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

const aliases = entries.flatMap(([id, name, , , , , terms], index) =>
  [name, id, ...terms.split('|'), ...(localized[id] ?? [])]
    .map((term) => ({ length: normalize(term).length, match: ` ${normalize(term)} `, item: products[index] })),
).sort((left, right) => right.length - left.length);

export function detectLanguage(text, hint) {
  for (const [script, language] of scriptLanguages) {
    if (script.test(text)) return language;
  }
  if (/\p{Script=Devanagari}/u.test(text)) return hint === 'mr-IN' || /सवलत|किंमत|कुठे|आहे|मिळेल|मिळतील/u.test(text) ? 'mr-IN' : 'hi-IN';
  if (/\b(ev(i|a)de(yanu)?|undo|undoo|venam|kittumo|undo?)\b/i.test(text)) return 'ml-IN';
  if (/\b(elli(de)?|ideya|beku|sigutta)\b/i.test(text)) return 'kn-IN';
  if (/\b(kahan|kahaan|kaha|chahiye|milega|batao|kaunsa)\b/i.test(text)) return 'hi-IN';
  if (/\b(enga|engae|irukka|irukku|vendum)\b/i.test(text)) return 'ta-IN';
  if (/\b(ekkada|undaa|kaavali|kavali|dorukutundi)\b/i.test(text)) return 'te-IN';
  if (/\b(where|which|have|available|find|stock|shelf|aisle|please|looking|for|is|are|what|much|cost|price|offer|discount)\b/i.test(text)) return 'en-IN';
  return supportedLanguage(hint) ?? 'en-IN';
}

export function findTarget(id) {
  return targets.find((target) => target.id === id);
}

function detectIntent(text) {
  if (/\b(offers?|discounts?|deals?|promo(?:tion)?s?|coupons?|qualify)\b|ഓഫർ|ഡിസ്കൗണ്ട്|ആനുകൂല്യം|ಆಫರ್|ರಿಯಾಯಿತಿ|ऑफ़र|ऑफर|छूट|सवलत|ஆஃபர்|ஆபர்|தள்ளுபடி|சலுகை|ఆఫర్|డిస్కౌంట్|తగ్గింపు|অফার|ছাড়|ছাড়|ઓફર|છૂટ|ਆਫ਼ਰ|ਛੂਟ|ଅଫର|ରିହାତି/iu.test(text)) return 'offer';
  if (/\b(prices?|costs?|how much|mrp|daam|kitne|kitna)\b|വില|എത്ര|ಬೆಲೆ|ದರ|ಎಷ್ಟು|दाम|कीमत|दाम|कितने|किंमत|விலை|எவ்வளவு|ధర|ఎంత|দাম|মূল্য|કિંમત|ભાવ|ਕੀਮਤ|ਮੁੱਲ|ମୂଲ୍ୟ|ଦାମ/iu.test(text)) return 'price';
  return 'location';
}

export function respond({ text, target, language, productId }) {
  const kiosk = target.type === 'kiosk';
  if (!kiosk && language !== 'en-IN') {
    return {
      text: "Sorry, I don't understand. I speak English. The multilingual kiosk can help you.",
      language: 'en-IN', shelf: null, product: null, status: 'language_barrier',
    };
  }

  const replyLanguage = kiosk ? supportedLanguage(language) : 'en-IN';
  if (!replyLanguage) {
    return {
      text: 'This speech language is not available at the kiosk yet. Please choose one of the listed languages.',
      language: 'en-IN', shelf: null, product: null, status: 'not_found',
    };
  }
  const reply = phrases[replyLanguage];
  const intent = detectIntent(text);
  const query = ` ${normalize(text)} `;
  const item = aliases.find(({ match }) => query.includes(match))?.item
    ?? (intent !== 'location' ? products.find(({ id }) => id === productId) : undefined);
  if (!item) {
    return { text: reply.unknown, language: replyLanguage, shelf: null, product: null, status: 'not_found' };
  }

  const localizedName = localized[item.id]?.[localizedProductLocales.indexOf(replyLanguage)] ?? item.name;
  const aisle = reply.aisles[item.section.charCodeAt(0) - 65];
  let answer = item.available ? reply.found(localizedName, aisle, item.shelf) : reply.missing(localizedName);
  if (item.available && intent !== 'location') {
    const commerce = commercePhrases[replyLanguage];
    answer += ` ${commerce.price(item.price)}`;
    if (item.offer) answer += ` ${commerce.offer(item.offer.price, item.offer.minimumBasket)}`;
    else if (intent === 'offer') answer += ` ${commerce.none}`;
  }
  return {
    text: answer,
    language: replyLanguage,
    shelf: item.available ? item.shelf : null,
    product: item,
    status: item.available ? 'available' : 'unavailable',
    intent,
    price: item.price,
    offer: item.offer,
  };
}
