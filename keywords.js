// Word lists the free (no-AI) planner uses to understand a script.
// English and Roman Urdu words are both listed. Add your own words here any time.

export const PLACES = {
  mansion:   ['haveli', 'mansion', 'palace', 'mahal', 'castle', 'villa', 'kothi', 'bungalow', 'big house'],
  hall:      ['hall', 'living room', 'drawing room', 'lounge', 'corridor', 'inside the house', 'ghar ke andar', 'baithak', 'room', 'kamra', 'dark room'],
  kitchen:   ['kitchen', 'bawarchi khana', 'bawarchikhana', 'cooking', 'chef', 'stove', 'oven', 'khana bana'],
  garden:    ['garden', 'gate', 'lawn', 'bagh', 'bageecha', 'baghicha', 'yard', 'outside', 'bahar', 'darwaza', 'front gate'],
  bedroom:   ['bedroom', 'my room', 'apna kamra', 'sone ka kamra', 'bed', 'watching tv', 'tv dekh'],
  museum:    ['museum', 'gallery', 'display', 'exhibit', 'vault', 'tijori', 'locker', 'diamond', 'necklace', 'jewel', 'heera', 'stolen', 'chori', 'vanished', 'gayab'],
  office:    ['office', 'daftar', 'desk', 'company', 'boss', 'meeting', 'computer'],
  classroom: ['class', 'classroom', 'school', 'teacher', 'ustad', 'madam', 'student', 'exam', 'imtihan', 'blackboard'],
  street:    ['street', 'road', 'city', 'shehar', 'sarak', 'sadak', 'gali', 'market road', 'traffic', 'bazaar road'],
  park:      ['park', 'playground', 'ground', 'maidan', 'picnic', 'bench'],
  forest:    ['forest', 'jungle', 'woods', 'trees', 'darakht', 'jangal'],
  beach:     ['beach', 'sea', 'samundar', 'ocean', 'sahil', 'shore', 'clifton'],
  desert:    ['desert', 'sahra', 'registan', 'thar', 'sand', 'reet', 'camel', 'oont'],
  mountains: ['mountain', 'pahar', 'pahaar', 'hills', 'murree', 'snow peak', 'north', 'hunza', 'valley', 'wadi'],
  shop:      ['shop', 'store', 'dukaan', 'dukan', 'market', 'bazaar', 'mall', 'kiryana', 'shopkeeper', 'dukandar'],
  hospital:  ['hospital', 'clinic', 'doctor', 'nurse', 'aspataal', 'haspatal', 'dawai', 'medicine', 'patient', 'mareez'],
  police:    ['police station', 'thana', 'police', 'jail', 'prison', 'lockup', 'interrogation', 'evidence'],
  station:   ['train', 'railway', 'station', 'platform', 'rail gari', 'railgari'],
  village:   ['village', 'gaon', 'gaaon', 'pind', 'farm', 'khet', 'fields', 'kisan', 'farmer', 'dehat'],
  restaurant:['restaurant', 'cafe', 'hotel', 'dhaba', 'dinner', 'lunch', 'waiter', 'chai', 'tea'],
  library:   ['library', 'books', 'kitaben', 'kitab', 'study', 'parhai'],
  warehouse: ['warehouse', 'godown', 'garage', 'boxes', 'store room', 'basement', 'tehkhana'],
  rooftop:   ['roof', 'rooftop', 'chhat', 'chat par', 'terrace', 'balcony'],
  space:     ['space', 'planet', 'stars', 'rocket', 'moon landing', 'galaxy', 'aliens'],
  mosque:    ['mosque', 'masjid', 'namaz', 'azaan', 'minaret', 'eid'],
  lake:      ['lake', 'river', 'darya', 'boat', 'kashti', 'jheel', 'bridge', 'pul'],
  stage:     ['stage', 'show', 'tv show', 'concert', 'spotlight', 'award'],
  mystery:   ['question', 'riddle', 'paheli', 'sawal', 'guess', 'puzzle', 'who is', 'kaun', 'mystery', 'case #', 'next case'],
};

export const PLACE_LIST = Object.keys(PLACES);

// When a character speaks and the script did not set a scene, we use their "home" place.
export const ROLE_HOME = {
  chef: 'kitchen', cook: 'kitchen', bawarchi: 'kitchen',
  gardener: 'garden', mali: 'garden', guard: 'garden', chowkidar: 'garden', watchman: 'garden',
  maid: 'bedroom', servant: 'hall', naukar: 'hall', butler: 'hall',
  doctor: 'hospital', nurse: 'hospital',
  teacher: 'classroom', student: 'classroom', ustad: 'classroom',
  police: 'police', inspector: 'hall', detective: 'hall',
  shopkeeper: 'shop', dukandar: 'shop',
  farmer: 'village', kisan: 'village',
  driver: 'street', boss: 'office', manager: 'office', clerk: 'office',
  librarian: 'library', waiter: 'restaurant',
};

export const TIME_WORDS = {
  night:   ['night', 'raat', 'midnight', 'dark', 'andhera', 'andheri', '9 pm', '10 pm', '11 pm', 'pm...', 'moon', 'chand'],
  evening: ['evening', 'shaam', 'sunset', 'maghrib'],
  day:     ['day', 'morning', 'subah', 'din', 'noon', 'dopahar', 'sunny', 'dhoop'],
};

export const WEATHER_WORDS = {
  rain: ['rain', 'baarish', 'barish', 'storm', 'toofan', 'toofan', 'thunder', 'bijli'],
  snow: ['snow', 'barf', 'baraf', 'winter snow'],
};

export const MOODS = {
  happy:     ['happy', 'khush', 'smile', 'muskura', 'excited', 'laugh', 'hans'],
  surprised: ['surprised', 'hairan', 'shocked', 'shock', 'wow', 'hayran'],
  sad:       ['sad', 'udaas', 'udas', 'cry', 'ro', 'upset', 'pareshan'],
  angry:     ['angry', 'gussa', 'ghussa', 'mad', 'naraz'],
  scared:    ['scared', 'dar', 'darr', 'afraid', 'nervous', 'ghabra'],
  normal:    ['normal', 'calm'],
};

// Props (icons) that can be drawn. Words that map to each.
export const PROPS = {
  bulb:     ['bulb', 'light', 'lights', 'roshni', 'battiyan', 'power', 'bijli'],
  tv:       ['tv', 'television', 'tee vee'],
  candle:   ['candle', 'candles', 'mom batti', 'mombatti'],
  key:      ['key', 'chabi', 'chaabi', 'lock'],
  diamond:  ['diamond', 'necklace', 'jewel', 'heera', 'haar', 'ring', 'anguthi'],
  phone:    ['phone', 'mobile', 'call'],
  cake:     ['cake', 'birthday'],
  clock:    ['clock', 'time', 'ghari', 'ghadi', 'watch', 'o\'clock'],
  money:    ['money', 'paisa', 'paise', 'cash', 'rupees', 'wallet', 'batua', 'bag of money'],
  book:     ['book', 'kitab', 'diary', 'notebook'],
  letter:   ['letter', 'khat', 'note', 'chitthi', 'envelope'],
  footprint:['footprint', 'footprints', 'paon ke nishan', 'shoe print', 'mud'],
  cup:      ['cup', 'tea', 'chai', 'coffee', 'glass'],
  umbrella: ['umbrella', 'chhatri'],
  laptop:   ['laptop', 'computer'],
  car:      ['car', 'gari', 'gaari', 'taxi'],
  painting: ['painting', 'tasveer', 'picture', 'frame'],
  door:     ['door', 'darwaza', 'window', 'khirki'],
  trophy:   ['trophy', 'award', 'prize', 'inaam'],
  question: ['?', 'question', 'sawal'],
  pizza:    ['pizza', 'food', 'khana', 'biryani'],
  cat:      ['cat', 'billi'],
  dog:      ['dog', 'kutta'],
  camera:   ['camera', 'cctv', 'photo'],
  gift:     ['gift', 'tohfa', 'present', 'box'],
};

// Roles: used to dress built-in characters automatically from their name or description.
export const ROLES = {
  chef:       ['chef', 'cook', 'bawarchi', 'khansama'],
  maid:       ['maid', 'kaam wali', 'kaamwali', 'masi', 'maasi', 'housemaid'],
  gardener:   ['gardener', 'mali', 'maali'],
  detective:  ['detective', 'inspector', 'jasoos', 'sherlock', 'investigator'],
  police:     ['police', 'policeman', 'officer', 'cop', 'sipahi', 'constable'],
  doctor:     ['doctor', 'dr', 'dactar', 'nurse'],
  teacher:    ['teacher', 'ustad', 'sir', 'madam', 'professor', 'principal'],
  student:    ['student', 'boy', 'larka', 'ladka', 'kid', 'bacha', 'baccha', 'son', 'beta'],
  girl:       ['girl', 'larki', 'ladki', 'daughter', 'beti', 'sister', 'behen', 'baji'],
  oldman:     ['grandpa', 'dada', 'nana', 'old man', 'buzurg', 'baba', 'chacha', 'uncle'],
  oldwoman:   ['grandma', 'dadi', 'nani', 'old woman', 'amma', 'khala', 'aunty', 'phuppo'],
  business:   ['boss', 'manager', 'businessman', 'seth', 'owner', 'malik', 'rich man', 'ceo'],
  thief:      ['thief', 'chor', 'robber', 'daku', 'burglar'],
  guard:      ['guard', 'chowkidar', 'watchman', 'security'],
  driver:     ['driver', 'chauffeur'],
  farmer:     ['farmer', 'kisan'],
  shopkeeper: ['shopkeeper', 'dukandar', 'seller'],
  mother:     ['mother', 'mom', 'ammi', 'maa', 'wife', 'begum', 'woman', 'lady', 'aurat'],
  father:     ['father', 'dad', 'abbu', 'abba', 'husband', 'man', 'aadmi', 'sahab'],
  king:       ['king', 'badshah', 'raja', 'queen', 'malika', 'rani', 'prince', 'shehzada'],
  narrator:   ['narrator'],
};

export const FEMALE_HINTS = ['maid', 'girl', 'oldwoman', 'mother', 'she', 'her', 'larki', 'ladki', 'aunty', 'begum', 'madam', 'queen', 'rani', 'malika', 'nurse', 'sister', 'baji'];

export function findKey(dict, text) {
  // returns the key whose word appears first/most strongly in text
  const t = ' ' + text.toLowerCase().replace(/[^a-z0-9#?' ]+/g, ' ') + ' ';
  let best = null, bestPos = Infinity, bestLen = 0;
  for (const [key, words] of Object.entries(dict)) {
    for (const w of words) {
      const needle = w === '?' ? '?' : ' ' + w + ' ';
      const pos = t.indexOf(needle);
      if (pos >= 0 && (pos < bestPos || (pos === bestPos && w.length > bestLen))) {
        best = key; bestPos = pos; bestLen = w.length;
      }
    }
  }
  return best;
}

export function findAllKeys(dict, text) {
  const t = ' ' + text.toLowerCase().replace(/[^a-z0-9#?' ]+/g, ' ') + ' ';
  const out = [];
  for (const [key, words] of Object.entries(dict)) {
    if (words.some(w => t.includes(' ' + w + ' '))) out.push(key);
  }
  return out;
}
