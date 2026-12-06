(function(){
"use strict";

/* =========================================================
   AD LAYER — AdMob-ready (Google Play app).
   No ads run in the plain web version. Inside a Capacitor Android
   app with the @capacitor-community/admob plugin, these three
   functions show real AdMob banner / interstitial / rewarded ads.
   The IDs below are Google's public TEST ids — replace them with
   your own AdMob ids before publishing.
   ========================================================= */
// TRUE = Google test ads (safe while testing). Set to FALSE before you publish on Play Store.
const USE_TEST_ADS = true;
const ADMOB = USE_TEST_ADS ? {
  appId:        'ca-app-pub-3940256099942544~3347511713',
  banner:       'ca-app-pub-3940256099942544/6300978111',
  interstitial: 'ca-app-pub-3940256099942544/1033173712',
  appOpen:      'ca-app-pub-3940256099942544/9257395921',
  rewarded:     'ca-app-pub-3940256099942544/5224354917'
} : {
  appId:        'ca-app-pub-6340603473391148~1277487179',
  banner:       'ca-app-pub-6340603473391148/1639228069',
  interstitial: 'ca-app-pub-6340603473391148/2923730438',
  appOpen:      'ca-app-pub-6340603473391148/9214465753',
  rewarded:     'ca-app-pub-6340603473391148/7514371278'
};
const REWARD_HEARTS = 3;      // Quiz Battle: hearts after watching a reward ad
const LL_REWARD_HEARTS = 3;   // Letter Loop: lives after watching a reward ad
let admobPlugin = null;
function admob(){
  const C = window.Capacitor;
  if(!(C && C.isNativePlatform && C.isNativePlatform())) return null;
  if(!admobPlugin) admobPlugin = (C.Plugins && C.Plugins.AdMob) || (C.registerPlugin ? C.registerPlugin('AdMob') : null);
  return admobPlugin;
}
let admobReady = false;
async function initAds(){
  const p = admob();
  if(!p || admobReady) return;
  try{ await p.initialize({}); admobReady = true; }catch(e){}
}
let bannerShown = false;
async function showBannerAds(){
  const p = admob();
  if(!p || bannerShown) return;
  bannerShown = true;
  await initAds();
  try{
    await p.showBanner({adId:ADMOB.banner, adSize:'ADAPTIVE_BANNER', position:'BOTTOM_CENTER', margin:0});
    document.body.classList.add('has-banner');
  }catch(e){ bannerShown = false; }
}
// Between rounds. Never blocks the game if the ad fails.
async function showInterstitialAd(onDone){
  const p = admob();
  if(!p){ onDone(); return; }
  try{
    await initAds();
    await p.prepareInterstitial({adId:ADMOB.interstitial});
    await p.showInterstitial();
  }catch(e){}
  onDone();
}
function adsAvailable(){ return !!admob(); }
function toast(msg){
  let t = document.getElementById('qb-toast');
  if(!t){
    t = document.createElement('div'); t.id = 'qb-toast';
    t.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);background:#1B1E3D;color:#F5F3ED;padding:12px 16px;border:1px solid rgba(245,243,237,.3);border-radius:10px;font-size:14px;z-index:99;max-width:80%;text-align:center;display:none';
    document.body.appendChild(t);
  }
  t.textContent = msg; t.style.display = 'block';
  clearTimeout(t._h); t._h = setTimeout(()=>{ t.style.display = 'none'; }, 2600);
}
async function showAppOpenAd(){
  const p = admob();
  if(!p) return;
  try{
    await initAds();
    await p.prepareAppOpen({adId:ADMOB.appOpen});
    await p.showAppOpen();
  }catch(e){}
}
// Rewarded: hearts are given ONLY after AdMob reports a watched ad (never free).
async function showRewardedAd(onReward, onSkip){
  const p = admob();
  if(!p){ toast('No ad available right now. Try again later.'); if(onSkip) onSkip(); return; }
  try{
    await initAds();
    let rewarded = false;
    const h = await p.addListener('onRewardedVideoAdReward', ()=>{ rewarded = true; });
    await p.prepareRewardVideoAd({adId:ADMOB.rewarded});
    await p.showRewardVideoAd();
    if(h && h.remove) h.remove();
    if(rewarded) onReward();
    else { toast('Watch the full ad to get your hearts.'); if(onSkip) onSkip(); }
  }catch(e){ toast('Ad could not load. Try again.'); if(onSkip) onSkip(); }
}

/* =========================================================
   QUESTION BANK — 10 modes x 15 questions
   ========================================================= */
const MODES = [
  {id:'general', name:'General Knowledge', emoji:'🧠', color:'#FF5A36'},
  {id:'science', name:'Science', emoji:'🔬', color:'#35C97B'},
  {id:'history', name:'History', emoji:'🏛️', color:'#FFC93C'},
  {id:'geography', name:'Geography', emoji:'🌍', color:'#4EA8FF'},
  {id:'movies', name:'Movies & TV', emoji:'🎬', color:'#E23A5D'},
  {id:'sports', name:'Sports', emoji:'⚽', color:'#35C9B0'},
  {id:'music', name:'Music', emoji:'🎵', color:'#B98CFF'},
  {id:'tech', name:'Technology', emoji:'💻', color:'#FF9A3D'},
  {id:'nature', name:'Nature & Animals', emoji:'🦁', color:'#8CD837'},
  {id:'pop', name:'Pop Culture', emoji:'⭐', color:'#FF7BD1'}
];

const QUESTIONS = {
general:[
["What is the capital of France?",["Paris","Rome","Madrid","Berlin"],0],
["How many continents are there?",["5","6","7","8"],2],
["What is the largest ocean on Earth?",["Atlantic","Indian","Arctic","Pacific"],3],
["Which planet is known as the Red Planet?",["Venus","Mars","Jupiter","Saturn"],1],
["What is the tallest mountain in the world?",["K2","Kangchenjunga","Everest","Denali"],2],
["How many days are in a leap year?",["364","365","366","367"],2],
["What is the currency of Japan?",["Won","Yuan","Yen","Ringgit"],2],
["Which language has the most native speakers?",["English","Spanish","Mandarin Chinese","Hindi"],2],
["What is the smallest prime number?",["0","1","2","3"],2],
["Which organ pumps blood through the body?",["Lungs","Heart","Liver","Kidney"],1],
["What is the freezing point of water in Celsius?",["0°C","10°C","32°C","100°C"],0],
["Which country hosted the 2016 Summer Olympics?",["China","UK","Brazil","Russia"],2],
["What is the largest desert in the world?",["Sahara","Gobi","Antarctic","Kalahari"],2],
["How many strings does a standard guitar have?",["4","5","6","7"],2],
["What is the chemical symbol for gold?",["Go","Gd","Au","Ag"],2]
],
science:[
["What planet do we live on?",["Mars","Earth","Venus","Mercury"],1],
["What gas do plants absorb from the atmosphere?",["Oxygen","Nitrogen","Carbon dioxide","Hydrogen"],2],
["What is the powerhouse of the cell?",["Nucleus","Ribosome","Mitochondria","Golgi body"],2],
["What force pulls objects toward Earth?",["Magnetism","Gravity","Friction","Tension"],1],
["What is H2O commonly known as?",["Salt","Water","Hydrogen","Oxygen"],1],
["Which planet has the most moons in our solar system?",["Earth","Mars","Saturn","Mercury"],2],
["What is the study of living organisms called?",["Physics","Chemistry","Biology","Geology"],2],
["What particle carries a negative charge?",["Proton","Neutron","Electron","Photon"],2],
["What is the boiling point of water in Celsius?",["50°C","90°C","100°C","120°C"],2],
["Which vitamin is produced when skin is exposed to sunlight?",["Vitamin A","Vitamin C","Vitamin D","Vitamin K"],2],
["What is the process by which plants make food called?",["Respiration","Photosynthesis","Digestion","Transpiration"],1],
["What is the closest star to Earth?",["Proxima Centauri","The Sun","Sirius","Betelgeuse"],1],
["How many bones are in the adult human body?",["186","206","226","246"],1],
["What is the hardest natural substance on Earth?",["Gold","Iron","Diamond","Quartz"],2],
["What type of energy does a moving object have?",["Potential","Kinetic","Thermal","Chemical"],1]
],
history:[
["In what year did World War II end?",["1943","1945","1947","1950"],1],
["Who was the first President of the United States?",["Thomas Jefferson","John Adams","George Washington","Abraham Lincoln"],2],
["Which ancient civilization built the pyramids of Giza?",["Roman","Greek","Egyptian","Mayan"],2],
["The Berlin Wall fell in which year?",["1985","1989","1991","1993"],1],
["Who wrote the Declaration of Independence?",["Benjamin Franklin","Thomas Jefferson","James Madison","John Hancock"],1],
["Which empire was ruled by Julius Caesar?",["Persian","Roman","Ottoman","Byzantine"],1],
["What year did the Titanic sink?",["1905","1912","1918","1923"],1],
["Who was known as the 'Maid of Orléans'?",["Marie Antoinette","Joan of Arc","Catherine the Great","Cleopatra"],1],
["Which country gifted the Statue of Liberty to the USA?",["Spain","France","UK","Italy"],1],
["The Great Wall was built primarily to defend against whom?",["Romans","Mongols and northern invaders","Vikings","Persians"],1],
["Who was the leader of Nazi Germany during WWII?",["Joseph Stalin","Benito Mussolini","Adolf Hitler","Winston Churchill"],2],
["In which year did India gain independence?",["1945","1947","1950","1952"],1],
["What ancient wonder stood in Alexandria?",["Colossus of Rhodes","Lighthouse of Alexandria","Hanging Gardens","Temple of Artemis"],1],
["Who was the first man to walk on the Moon?",["Buzz Aldrin","Yuri Gagarin","Neil Armstrong","John Glenn"],2],
["The French Revolution began in which year?",["1776","1789","1799","1804"],1]
],
geography:[
["What is the longest river in the world?",["Amazon","Nile","Yangtze","Mississippi"],1],
["Which country is both in Europe and Asia?",["Russia","Germany","Italy","Norway"],0],
["What is the smallest country in the world?",["Monaco","San Marino","Vatican City","Liechtenstein"],2],
["Which country has the largest population?",["USA","India","China","Indonesia"],2],
["What is the capital of Australia?",["Sydney","Melbourne","Canberra","Perth"],2],
["Mount Kilimanjaro is located on which continent?",["Asia","Africa","South America","Australia"],1],
["Which sea has no coastline?",["Red Sea","Sargasso Sea","Black Sea","Caspian Sea"],1],
["What is the largest country by land area?",["Canada","USA","China","Russia"],3],
["Which strait separates Europe and Africa?",["Bering Strait","Strait of Gibraltar","Strait of Hormuz","Bosphorus"],1],
["What is the driest continent on Earth?",["Africa","Australia","Antarctica","Asia"],2],
["Which river flows through Egypt?",["Amazon","Nile","Congo","Niger"],1],
["What is the capital city of Canada?",["Toronto","Vancouver","Ottawa","Montreal"],2],
["Which country has the most time zones?",["USA","Russia","China","France"],3],
["What is the largest island in the world?",["Madagascar","Greenland","Borneo","New Guinea"],1],
["Which mountain range separates Europe from Asia?",["Alps","Andes","Ural Mountains","Himalayas"],2]
],
movies:[
["Which movie features the quote 'I'll be back'?",["Predator","The Terminator","RoboCop","Total Recall"],1],
["Who directed the movie 'Jaws'?",["George Lucas","Steven Spielberg","James Cameron","Martin Scorsese"],1],
["What is the highest-grossing film of all time (unadjusted)?",["Titanic","Avatar","Avengers: Endgame","Star Wars"],1],
["Which show features the fictional town of Hawkins, Indiana?",["Riverdale","Stranger Things","Twin Peaks","Fargo"],1],
["Who played Iron Man in the Marvel Cinematic Universe?",["Chris Evans","Chris Hemsworth","Robert Downey Jr.","Mark Ruffalo"],2],
["Which animated studio created 'Toy Story'?",["DreamWorks","Pixar","Illumination","Blue Sky Studios"],1],
["What is the name of the coffee shop in 'Friends'?",["Central Perk","The Grind","Java Junction","Bean There"],0],
["Which film won the Academy Award for Best Picture in 2020?",["1917","Joker","Parasite","Once Upon a Time in Hollywood"],2],
["Who plays the lead role in 'Breaking Bad'?",["Aaron Paul","Bryan Cranston","Bob Odenkirk","Dean Norris"],1],
["What is Batman's alter ego?",["Tony Stark","Bruce Wayne","Clark Kent","Peter Parker"],1],
["Which fantasy series features the character Frodo Baggins?",["Harry Potter","The Lord of the Rings","Narnia","Game of Thrones"],1],
["What is the name of the ship in 'Titanic'?",["Britannic","Olympic","Titanic","Carpathia"],2],
["Which TV series is set in the fictional Westeros?",["The Witcher","Vikings","Game of Thrones","House of Cards"],2],
["Who directed 'Inception'?",["Christopher Nolan","Denis Villeneuve","Ridley Scott","David Fincher"],0],
["What is the highest-grossing animated film of all time?",["Frozen","Frozen II","The Lion King (2019)","Minions"],1]
],
sports:[
["How many players are on a standard soccer team on the field?",["9","10","11","12"],2],
["In which sport would you perform a 'slam dunk'?",["Volleyball","Basketball","Tennis","Badminton"],1],
["How often are the Summer Olympic Games held?",["Every 2 years","Every 3 years","Every 4 years","Every 5 years"],2],
["What sport is known as 'the king of sports' worldwide?",["Cricket","Football/Soccer","Basketball","Rugby"],1],
["How many points is a touchdown worth in American football?",["3","6","7","10"],1],
["In tennis, what is a score of zero called?",["Nil","Love","Duck","Zero"],1],
["Which country has won the most FIFA World Cups?",["Germany","Argentina","Italy","Brazil"],3],
["How many rings are on the Olympic flag?",["4","5","6","7"],1],
["What is the maximum score in ten-pin bowling?",["200","250","300","350"],2],
["In golf, what term means one stroke under par?",["Bogey","Birdie","Eagle","Albatross"],1],
["How many players are on a basketball court per team?",["4","5","6","7"],1],
["Which sport uses terms like 'love', 'deuce', and 'ace'?",["Badminton","Table Tennis","Tennis","Squash"],2],
["What color card signals a player's ejection in soccer?",["Yellow","Red","Blue","Green"],1],
["How long is a marathon in kilometers (approx)?",["21 km","32 km","42 km","50 km"],2],
["In boxing, how many rounds are typically in a championship fight?",["8","10","12","15"],2]
],
music:[
["Which instrument has 88 keys?",["Guitar","Piano","Violin","Harp"],1],
["Who is known as the 'King of Pop'?",["Elvis Presley","Michael Jackson","Prince","James Brown"],1],
["Which band released the album 'Abbey Road'?",["The Rolling Stones","The Beatles","Led Zeppelin","Pink Floyd"],1],
["How many strings does a standard violin have?",["3","4","5","6"],1],
["Which genre originated in New Orleans in the late 19th century?",["Rock","Jazz","Blues","Country"],1],
["Who composed 'Symphony No. 9'?",["Mozart","Bach","Beethoven","Chopin"],2],
["Which pop star released the album '1989'?",["Ariana Grande","Taylor Swift","Katy Perry","Beyoncé"],1],
["What does 'a cappella' mean?",["With instruments","Without instruments","Very loud","Very slow"],1],
["Which instrument is central to reggae music?",["Bass guitar","Trumpet","Sitar","Accordion"],0],
["Who is known for the song 'Bohemian Rhapsody'?",["The Who","Queen","Genesis","Eagles"],1],
["What is the term for singing without musical accompaniment?",["Solo","Duet","A cappella","Chorus"],2],
["Which country is famous for originating flamenco music?",["Italy","Spain","Portugal","Greece"],1],
["How many members were originally in the band ABBA?",["2","3","4","5"],2],
["What music streaming platform launched in 2008 in Sweden?",["Apple Music","Spotify","Tidal","Deezer"],1],
["Which instrument family does the cello belong to?",["Brass","Woodwind","Percussion","String"],3]
],
tech:[
["What does 'CPU' stand for?",["Central Process Unit","Central Processing Unit","Computer Personal Unit","Central Processor Utility"],1],
["Who co-founded Apple alongside Steve Jobs?",["Bill Gates","Steve Wozniak","Elon Musk","Jeff Bezos"],1],
["What does 'HTTP' stand for?",["HyperText Transfer Protocol","High Transfer Text Protocol","HyperText Type Protocol","Home Tool Transfer Protocol"],0],
["Which company developed the Android operating system?",["Apple","Microsoft","Google","Samsung"],2],
["What does 'AI' stand for?",["Automated Interface","Artificial Intelligence","Applied Informatics","Advanced Integration"],1],
["What year was the first iPhone released?",["2005","2007","2009","2011"],1],
["What does 'URL' stand for?",["Uniform Resource Locator","Universal Reference Link","United Resource Locator","Uniform Reference Locator"],0],
["Which programming language is known for web page interactivity?",["Python","JavaScript","C++","Swift"],1],
["What does 'RAM' stand for?",["Random Access Memory","Read Access Memory","Random Allocation Module","Rapid Access Memory"],0],
["Which company created the Windows operating system?",["Apple","IBM","Microsoft","Google"],2],
["What is the name of Elon Musk's electric car company?",["SpaceX","Tesla","Neuralink","Solar City"],1],
["What does 'GPU' stand for?",["General Processing Unit","Graphics Processing Unit","Global Processing Unit","Graphic Program Unit"],1],
["Which social media platform uses a bird as its former logo?",["Facebook","Instagram","Twitter (X)","LinkedIn"],2],
["What does 'Wi-Fi' commonly refer to?",["Wireless Fidelity branding for wireless networking","Wired Field","Wide Field Internet","Wireless File"],0],
["Which company owns YouTube?",["Microsoft","Google","Amazon","Meta"],1]
],
nature:[
["What is the largest mammal in the world?",["Elephant","Blue whale","Giraffe","Hippopotamus"],1],
["How many legs does a spider have?",["6","8","10","12"],1],
["What is a baby kangaroo called?",["Cub","Joey","Kit","Pup"],1],
["Which bird is known for its inability to fly and lives in Antarctica?",["Ostrich","Penguin","Emu","Kiwi"],1],
["What do you call a group of lions?",["Pack","Pride","Herd","Flock"],1],
["Which animal is known as the 'Ship of the Desert'?",["Horse","Camel","Donkey","Goat"],1],
["What is the fastest land animal?",["Lion","Cheetah","Horse","Antelope"],1],
["How many hearts does an octopus have?",["1","2","3","4"],2],
["Which tree is known to live for thousands of years?",["Oak","Bristlecone Pine","Maple","Birch"],1],
["What is the largest species of big cat?",["Lion","Tiger","Jaguar","Leopard"],1],
["Which animal can change its skin color?",["Iguana","Chameleon","Gecko","Frog"],1],
["What is a group of wolves called?",["Pack","Herd","Colony","Troop"],0],
["Which mammal lays eggs?",["Kangaroo","Platypus","Koala","Wombat"],1],
["What is the tallest land animal?",["Elephant","Giraffe","Camel","Moose"],1],
["Which insect is known for producing honey?",["Wasp","Bee","Ant","Beetle"],1]
],
pop:[
["Which social media app is known for short dance videos?",["Twitter","TikTok","LinkedIn","Reddit"],1],
["What color is associated with the Barbie movie's marketing?",["Blue","Pink","Green","Yellow"],1],
["Which fast food chain uses a golden arches logo?",["Burger King","Wendy's","McDonald's","KFC"],2],
["What streaming platform is known for the show 'Stranger Things'?",["Hulu","Netflix","Disney+","HBO Max"],1],
["Which singer is known as 'Queen Bey'?",["Rihanna","Beyoncé","Adele","Alicia Keys"],1],
["What is the name of the social platform formerly known as Twitter?",["Threads","X","Bluesky","Mastodon"],1],
["Which brand's mascot is a red-haired girl with pigtails?",["McDonald's","Wendy's","KFC","Chick-fil-A"],1],
["What annual event awards the 'Album of the Year'?",["Oscars","Grammys","Emmys","Golden Globes"],1],
["Which gaming console is made by Sony?",["Xbox","PlayStation","Switch","Wii"],1],
["What is the name of the popular battle royale game by Epic Games?",["Fortnite","PUBG","Apex Legends","Warzone"],0],
["Which coffee chain uses a green mermaid logo?",["Costa Coffee","Starbucks","Dunkin'","Peet's Coffee"],1],
["What is the highest-selling video game franchise of all time?",["Call of Duty","Mario","Minecraft","Grand Theft Auto"],1],
["Which app is known for photo sharing with filters?",["Snapchat","Instagram","Pinterest","Flickr"],1],
["What is the term for a video that spreads rapidly online?",["Trending","Viral","Breaking","Streaming"],1],
["Which brand created the Air Jordan sneaker line?",["Adidas","Nike","Puma","Reebok"],1]
]
};

/* =========================================================
   STATE + STORAGE
   ========================================================= */
const LS = {
  bestOverall: 'qb_best_overall',
  bestMode: id => 'qb_best_' + id,
  streakBest: 'qb_streak_best',
  dailyDate: 'qb_daily_date',
  dailyScore: 'qb_daily_score',
  dailyBestScore: 'qb_daily_bestscore',
  dailyStreak: 'qb_daily_streak',
  dailyLastPlayed: 'qb_daily_lastplayed'
};
function getNum(key, fallback){ const v = localStorage.getItem(key); return v===null ? fallback : parseInt(v,10); }
function setNum(key, val){ localStorage.setItem(key, String(val)); }
function getStr(key){ return localStorage.getItem(key); }
function setStr(key,val){ localStorage.setItem(key,val); }

const state = {
  screen:'home',
  modeId:null,
  isDaily:false,
  queue:[],
  qi:0,
  score:0,
  correct:0,
  wrong:0,
  lives:3,
  streak:0,
  bestStreakThisRound:0,
  timer:null,
  timeLeft:15,
  answered:false
};

/* =========================================================
   NAV
   ========================================================= */
function goTo(id){
  document.querySelectorAll('.screen').forEach(s=>s.classList.remove('active'));
  document.getElementById('screen-'+id).classList.add('active');
  state.screen = id;
  if(id==='home') renderHome();
  if(id==='modeselect') renderModeSelect();
  if(id==='daily') renderDailyIntro();
  if(id==='loop') startLoop();
  showBannerAds();
}
document.querySelectorAll('[data-nav]').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const target = btn.getAttribute('data-nav');
    if(btn.getAttribute('data-quick')){
      goTo('modeselect');
      return;
    }
    goTo(target);
  });
});

/* =========================================================
   HOME
   ========================================================= */
function renderHome(){
  document.getElementById('home-best').textContent = getNum(LS.bestOverall,0);
  document.getElementById('home-daily-streak').textContent = getNum(LS.dailyStreak,0);
}

/* =========================================================
   MODE SELECT
   ========================================================= */
function renderModeSelect(){
  const grid = document.getElementById('mode-grid');
  grid.innerHTML = '';
  MODES.forEach(m=>{
    const div = document.createElement('div');
    div.className = 'mode-tag';
    div.style.setProperty('--m-color', m.color);
    div.innerHTML = `<span class="emoji">${m.emoji}</span><span class="name">${m.name}</span><span class="best">best ${getNum(LS.bestMode(m.id),0)}</span>`;
    div.addEventListener('click', ()=> startRound(m.id, false));
    grid.appendChild(div);
  });
}

/* =========================================================
   SHUFFLE HELPERS
   ========================================================= */
function shuffle(arr){
  const a = arr.slice();
  for(let i=a.length-1;i>0;i--){
    const j = Math.floor(Math.random()*(i+1));
    [a[i],a[j]]=[a[j],a[i]];
  }
  return a;
}
function buildQueue(modeId){
  const raw = QUESTIONS[modeId];
  return shuffle(raw).map(item=>{
    const [text, opts, correctIdx] = item;
    const order = shuffle(opts.map((o,i)=>i));
    const newOpts = order.map(i=>opts[i]);
    const newCorrect = order.indexOf(correctIdx);
    return {text, opts:newOpts, correct:newCorrect};
  });
}
function seededDailyQueue(){
  // deterministic pick: same set for everyone on the same calendar day
  const today = new Date();
  const dateKey = today.getFullYear()+'-'+(today.getMonth()+1)+'-'+today.getDate();
  let seed = 0;
  for(let i=0;i<dateKey.length;i++) seed += dateKey.charCodeAt(i) * (i+1);
  const allModeIds = MODES.map(m=>m.id);
  const pool = [];
  allModeIds.forEach(id=> QUESTIONS[id].forEach(q=> pool.push(q)) );
  // simple seeded shuffle
  function seededRand(){ seed = (seed*9301+49297)%233280; return seed/233280; }
  const shuffled = pool.slice();
  for(let i=shuffled.length-1;i>0;i--){
    const j = Math.floor(seededRand()*(i+1));
    [shuffled[i],shuffled[j]]=[shuffled[j],shuffled[i]];
  }
  return shuffled.slice(0,15).map(item=>{
    const [text, opts, correctIdx] = item;
    const order = shuffle(opts.map((o,i)=>i));
    const newOpts = order.map(i=>opts[i]);
    const newCorrect = order.indexOf(correctIdx);
    return {text, opts:newOpts, correct:newCorrect};
  });
}

/* =========================================================
   ROUND FLOW
   ========================================================= */
function startRound(modeId, isDaily){
  state.modeId = modeId;
  state.isDaily = !!isDaily;
  state.queue = isDaily ? seededDailyQueue() : buildQueue(modeId);
  state.qi = 0;
  state.score = 0;
  state.correct = 0;
  state.wrong = 0;
  state.lives = 3;
  state.streak = 0;
  state.bestStreakThisRound = 0;
  goTo('play');
  renderQuestion();
}

function renderQuestion(){
  state.answered = false;
  const q = state.queue[state.qi];
  document.getElementById('q-index').textContent = `Question ${state.qi+1} / 15`;
  document.getElementById('q-text').textContent = q.text;
  document.getElementById('progress-fill').style.width = ((state.qi)/15*100)+'%';
  document.getElementById('hud-lives').textContent = '♥'.repeat(state.lives) + '♡'.repeat(3-state.lives);
  document.getElementById('streak-flag').textContent = state.streak>=2 ? `🔥 ${state.streak} in a row` : '';

  const optWrap = document.getElementById('q-options');
  optWrap.innerHTML = '';
  q.opts.forEach((opt, idx)=>{
    const b = document.createElement('button');
    b.className = 'option';
    b.textContent = opt;
    b.addEventListener('click', ()=> handleAnswer(idx));
    optWrap.appendChild(b);
  });

  startTimer();
}

function startTimer(){
  clearInterval(state.timer);
  state.timeLeft = 15;
  const el = document.getElementById('hud-timer');
  el.classList.remove('warn');
  el.textContent = '00:' + String(state.timeLeft).padStart(2,'0');
  state.timer = setInterval(()=>{
    state.timeLeft--;
    el.textContent = '00:' + String(state.timeLeft).padStart(2,'0');
    if(state.timeLeft<=5) el.classList.add('warn');
    if(state.timeLeft<=0){
      clearInterval(state.timer);
      if(!state.answered) handleAnswer(-1); // timeout = wrong
    }
  },1000);
}

function handleAnswer(idx){
  if(state.answered) return;
  state.answered = true;
  clearInterval(state.timer);
  const q = state.queue[state.qi];
  const opts = document.querySelectorAll('#q-options .option');
  opts.forEach(o=>o.setAttribute('disabled','true'));

  const isCorrect = idx === q.correct;
  document.getElementById('streak-flag').textContent = isCorrect ? pick(QB_CHEERS) : (idx < 0 ? pick(QB_TIMEOUT) : pick(QB_ROASTS));
  if(isCorrect){
    opts[idx].classList.add('correct');
    state.score++;
    state.correct++;
    state.streak++;
    state.bestStreakThisRound = Math.max(state.bestStreakThisRound, state.streak);
  } else {
    if(idx>=0) opts[idx].classList.add('wrong');
    opts[q.correct].classList.add('correct');
    state.wrong++;
    state.streak = 0;
    state.lives--;
  }

  setTimeout(()=>{
    if(state.lives<=0){
      showGameOver();
      return;
    }
    state.qi++;
    if(state.qi>=15){
      finishRound();
    } else {
      renderQuestion();
    }
  }, 1300);
}

/* =========================================================
   RESULTS
   ========================================================= */
function finishRound(){
  document.getElementById('progress-fill').style.width = '100%';
  const bestOverall = Math.max(getNum(LS.bestOverall,0), state.score);
  setNum(LS.bestOverall, bestOverall);

  if(state.isDaily){
    finishDaily();
    return;
  }

  const bestModeKey = LS.bestMode(state.modeId);
  const bestMode = Math.max(getNum(bestModeKey,0), state.score);
  setNum(bestModeKey, bestMode);
  const streakBest = Math.max(getNum(LS.streakBest,0), state.bestStreakThisRound);
  setNum(LS.streakBest, streakBest);

  document.getElementById('res-score').textContent = state.score;
  document.getElementById('res-funny').textContent = state.score >= 13 ? 'GENIUS! Google is nervous about you 🧠' : state.score >= 9 ? 'Solid! Einstein\'s cousin 😎' : state.score >= 5 ? 'Not bad... not good either. Mid! 😅' : 'Did you play with your eyes closed? 🙈';
  document.getElementById('res-correct').textContent = state.correct;
  document.getElementById('res-wrong').textContent = state.wrong;
  document.getElementById('res-best').textContent = bestMode;
  document.getElementById('res-streak').textContent = streakBest;

  // Interstitial ad between games, then show results
  showInterstitialAd(()=>{
    goTo('results');
  });
}

document.getElementById('res-again').addEventListener('click', ()=> startRound(state.modeId, false));
document.getElementById('res-change').addEventListener('click', ()=> goTo('modeselect'));
document.getElementById('res-home').addEventListener('click', ()=> goTo('home'));

/* =========================================================
   GAME OVER + REWARDED CONTINUE
   ========================================================= */
function showGameOver(){
  document.getElementById('go-score').textContent = state.score;
  document.getElementById('go-funny').textContent = pick(QB_OVER);
  document.getElementById('go-streak').textContent = state.bestStreakThisRound;
  goTo('gameover');
  if(adsAvailable()) setTimeout(()=>{ if(state.screen === 'gameover') triggerResurrectAd(); }, 800);
}
function triggerResurrectAd(){
  showRewardedAd(()=>{
    state.lives = REWARD_HEARTS;
    goTo('play');
    renderQuestion();
  });
}
document.getElementById('go-tryagain').addEventListener('click', ()=> startRound(state.modeId, state.isDaily));
document.getElementById('go-home').addEventListener('click', ()=> goTo('home'));
document.getElementById('go-watchad').addEventListener('click', triggerResurrectAd);

/* =========================================================
   DAILY CHALLENGE
   ========================================================= */
function todayKey(){
  const d = new Date();
  return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();
}
function renderDailyIntro(){
  const key = todayKey();
  const storedDate = getStr(LS.dailyDate);
  const playedToday = storedDate === key;
  document.getElementById('daily-today-best').textContent = playedToday ? getNum(LS.dailyBestScore,0) : '—';
  document.getElementById('daily-streak-box').textContent = getNum(LS.dailyStreak,0);
  const btn = document.getElementById('daily-start');
  btn.textContent = playedToday ? "Play Today's Challenge Again" : "Start Today's Challenge";
}
document.getElementById('daily-start').addEventListener('click', ()=> startRound(null, true));

function finishDaily(){
  const key = todayKey();
  const prevDate = getStr(LS.dailyDate);
  let bestToday = state.score;
  if(prevDate === key){
    bestToday = Math.max(getNum(LS.dailyBestScore,0), state.score);
  }
  setStr(LS.dailyDate, key);
  setNum(LS.dailyBestScore, bestToday);

  // streak: only increments the first time a NEW day is completed
  const lastPlayed = getStr(LS.dailyLastPlayed);
  if(lastPlayed !== key){
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate()-1);
    const yKey = yesterday.getFullYear()+'-'+(yesterday.getMonth()+1)+'-'+yesterday.getDate();
    const newStreak = (lastPlayed === yKey) ? getNum(LS.dailyStreak,0)+1 : 1;
    setNum(LS.dailyStreak, newStreak);
    setStr(LS.dailyLastPlayed, key);
  }

  document.getElementById('dr-score').textContent = state.score;
  document.getElementById('dr-best').textContent = getNum(LS.dailyBestScore,0);
  document.getElementById('dr-streak').textContent = getNum(LS.dailyStreak,0);

  showInterstitialAd(()=>{
    goTo('dailyresult');
  });
}
document.getElementById('dr-home').addEventListener('click', ()=> goTo('home'));

/* ===== jokes ===== */
function pick(a){ return a[Math.floor(Math.random() * a.length)]; }
const QB_CHEERS = ['Big brain energy! 🧠','Correct! Your teacher is crying proud tears 😭','Genius alert! 🚨','You are dangerous with that brain 😎','Ding ding ding! 🔔 Easy work!','Did you Google that? Kidding, nice! 😂'];
const QB_ROASTS = ['Wrong! But confidently wrong, I respect it 😂','Oops! That brain needs a software update 🔧','Nope! Did your finger slip or your brain? 🤔','Ouch! Your streak just fell down the stairs 🪜','Wrong! Please blame the network 📶😂','Not even close. Nice try though! 🙈'];
const QB_TIMEOUT = ["Time's up! Were you sleeping? 😴",'The clock won. Again. ⏰😂','Hello? Anybody home? 🚪'];
const QB_OVER = ['OUCH! That hurt me too 💔','Your lives went to buy bread and never came back 🍞','RIP your lives. Gone but not forgotten 🪦'];
const LL_CHEERS = ['Correct! Big brain time 🧠','Boom! Word wizard 🧙','Spelling bee champ! 🐝','The dictionary is shaking 📖😂'];
const LL_OOPS = ['Nope! Even autocorrect is laughing 😂','Close... in a different universe 🌌','That word does not exist (I checked) 🙈','Try again! Maybe use your brain this time? 😜'];
const LL_HINTS = ["Cheating a little? We won't tell 🤫",'Hint used! Your secret is safe 🤐'];
const LL_SKIPS = ['Running away from a word? Brave. 🏃','Skipped! The word will remember this 😤'];

/* ===== extra jokes ===== */
QB_CHEERS.push('Correct! Please stay humble 🙏','Who told you the answer? 👀','Correct! Teacher\'s pet detected 🍎','Genius! Or a lucky guess. We won\'t tell 🤫','Boom! Brain: 1, Question: 0 🥊','Even your phone is surprised 📱😲','You, sir/madam, are a menace to quizzes 😤');
QB_ROASTS.push('Wrong! Your brain just buffered 🌀','Nope. Even Google is embarrassed for you 😂','Wrong! You looked so confident though 😎➡️🤡','That answer was brave. And wrong. 🫡','Wrong! A life just flew away 💔🕊️','Did you even read the question? 👀','Wrong! Your teacher just sneezed 🤧');
QB_TIMEOUT.push('Too slow! A snail finished already 🐌','Tick tock... you ghosted the question 👻','The timer sends its regards 👋');
QB_OVER.push('Your lives have left the chat 💀','Your brain has gone on strike ✊','All lives gone. Time to blame the question 😭','The quiz won. Don\'t tell anyone 🤐','Congratulations! You found the "game over" screen 🎉');
LL_CHEERS.push('Yes! Your brain has Wi-Fi 📶','Scrabble players fear you 😤','Correct! Autocorrect is jealous 😏');
LL_OOPS.push('Not quite. Did you pass English? 😅','The letters are confused too 🔀','Almost... not really though 🙃');
LL_HINTS.push('Hint used. We saw nothing 👀','Peeking? Your secret dies with us 🪦');
LL_SKIPS.push('Coward. 😏','Too hard? We won\'t judge. (We will.) 😂');

/* =========================================================
   LETTER LOOP — endless word scramble
   ========================================================= */
const LL_BONUS_EVERY = 3;   // correct words in a row needed for a bonus
const LL_BONUS_POINTS = 5;  // bonus points
const LL_WORDS = {
  Animals:['LION','ZEBRA','TIGER','HORSE','SHEEP','EAGLE','MONKEY','RABBIT'],
  Food:['RICE','BEANS','BREAD','MANGO','PIZZA','HONEY','LEMON','CAKE'],
  Countries:['GHANA','KENYA','INDIA','SPAIN','ITALY','CHINA','EGYPT','CUBA'],
  Sports:['GOLF','TENNIS','RUGBY','BOXING','JUDO','SKATE','SWIM','HOCKEY'],
  Nature:['RIVER','OCEAN','CLOUD','STORM','BEACH','LEAF','STONE','FIELD'],
  Tech:['PHONE','MOUSE','LAPTOP','EMAIL','ROBOT','PIXEL','CODE','WIFI']
};
const ll = {deck:[], word:'', cat:'', letters:[], picked:[], hints:0, score:0, streak:0, busy:false};
function llDraw(){
  if(!ll.deck.length){
    Object.keys(LL_WORDS).forEach(c=>LL_WORDS[c].forEach(w=>ll.deck.push({w:w,c:c})));
    ll.deck = shuffle(ll.deck);
  }
  return ll.deck.pop();
}
function llScramble(w){
  let a = w.split(''), t = 0;
  do { a = shuffle(a); t++; } while(a.join('') === w && t < 20);
  return a;
}
function llMsg(t){ document.getElementById('ll-msg').textContent = t; }
function llNextScramble(){
  const n = llDraw();
  ll.word = n.w; ll.cat = n.c; ll.letters = llScramble(n.w);
  ll.picked = []; ll.hints = 0; ll.busy = false;
  llRender();
  llMsg('Best: ' + getNum('qb_ll_best',0) + ' \u00b7 ' + LL_BONUS_EVERY + ' in a row = bonus +' + LL_BONUS_POINTS);
}
function llRender(){
  document.getElementById('ll-cat').textContent = ll.cat;
  llHud();
  const ans = document.getElementById('ll-answer'); ans.innerHTML = '';
  for(let i=0;i<ll.word.length;i++){
    const b = document.createElement('button'); b.className = 'll-slot';
    const idx = ll.picked[i];
    if(idx !== undefined){
      b.textContent = ll.letters[idx];
      b.addEventListener('click', ()=>{ if(ll.busy) return; ll.picked.splice(i,1); llRender(); });
    }
    ans.appendChild(b);
  }
  const pool = document.getElementById('ll-pool'); pool.innerHTML = '';
  ll.letters.forEach((ch,i)=>{
    const b = document.createElement('button'); b.className = 'll-tile'; b.textContent = ch;
    if(ll.picked.includes(i)) b.disabled = true;
    b.addEventListener('click', ()=> llPick(i));
    pool.appendChild(b);
  });
}
function llPick(i){
  if(ll.busy || ll.picked.includes(i) || ll.picked.length >= ll.word.length) return;
  ll.picked.push(i);
  llRender();
  if(ll.picked.length < ll.word.length) return;
  const guess = ll.picked.map(k=>ll.letters[k]).join('');
  ll.busy = true;
  if(guess === ll.word){
    llAward(Math.max(1, 3 - ll.hints));
    setTimeout(llNext, 1100);
  } else {
    ll.streak = 0;
    llMsg(pick(LL_OOPS));
    if(llLoseLife()) return;
    setTimeout(()=>{ ll.picked = []; ll.busy = false; llRender(); }, 700);
  }
}
const LL_LIVES = 10;        // starting lives for each game mode
const LL_LIFE_GAIN = 1;     // lives gained for each correct answer
const LL_TIME = {scramble:30, missing:10, hangman:45};  // seconds per word
const LL_RULE = 'You have 10 lives. Wrong answer or time up = lose 1 life. Correct answer = +1 life.';
const LL_HELP = {
  scramble: 'The letters are mixed up. Tap them in the right order to spell the word. Tap a letter in your answer to take it back.',
  missing: 'One letter is hidden and shown as "?". Tap the correct letter before the time runs out!',
  hangman: 'A secret word is hidden. Each "_" is one missing letter. Tap letters to guess: right letters show up, wrong letters use up your 6 mistakes. Use all 6 and you lose the word.'
};
ll.mode = 'scramble';
ll.lives = {scramble:LL_LIVES, missing:LL_LIVES, hangman:LL_LIVES};
function llHud(){ document.getElementById('ll-score').textContent = 'Score ' + ll.score + ' \u00b7 Streak ' + ll.streak + ' \u00b7 ❤️ ' + Math.max(ll.lives[ll.mode], 0); }
function llAward(base){
  let pts = base, note = pick(LL_CHEERS);
  ll.streak++;
  if(ll.streak % LL_BONUS_EVERY === 0){ pts += LL_BONUS_POINTS; note = '🔥 ' + ll.streak + ' in a row! Bonus +' + LL_BONUS_POINTS + '. Show-off 😎'; }
  ll.score += pts;
  if(ll.score > getNum('qb_ll_best',0)) setNum('qb_ll_best', ll.score);
  ll.lives[ll.mode] += LL_LIFE_GAIN; clearInterval(ll.mTimer);
  llHud(); llMsg(note + ' · +' + LL_LIFE_GAIN + ' ❤️');
}
function llShow(){
  const m = ll.mode, over = ll.lives[m] <= 0, d = (id, on)=>{ document.getElementById(id).style.display = on ? '' : 'none'; };
  d('ll-answer', !over && m==='scramble'); d('ll-pool', !over && m==='scramble'); d('ll-scr-btns', !over && m==='scramble');
  d('ll-missing', !over && m==='missing'); d('ll-hang', !over && m==='hangman'); d('ll-over', over);
  document.querySelectorAll('.ll-tab').forEach(t=> t.classList.toggle('on', t.dataset.m === m));
  document.getElementById('ll-help').textContent = LL_HELP[m] + ' ' + LL_RULE;
}
function llGameOver(){
  clearInterval(ll.mTimer); ll.busy = true;
  document.getElementById('ll-time').textContent = '';
  document.getElementById('ll-over-q').textContent = pick(QB_OVER);
  llShow();
  if(adsAvailable()) setTimeout(()=>{
    if(ll.lives[ll.mode] <= 0 && document.getElementById('screen-loop').classList.contains('active')) llReviveAd();
  }, 800);
}
function llReviveAd(){
  showRewardedAd(()=>{
    ll.lives[ll.mode] = LL_REWARD_HEARTS;
    ll.busy = false;
    llNext();
  });
}
function llLoseLife(){
  ll.lives[ll.mode]--; llHud();
  if(ll.lives[ll.mode] <= 0){ llGameOver(); return true; }
  return false;
}
function llStartTimer(){
  clearInterval(ll.mTimer);
  ll.mLeft = LL_TIME[ll.mode];
  const el = document.getElementById('ll-time');
  el.textContent = '⏱ ' + ll.mLeft + 's';
  ll.mTimer = setInterval(()=>{
    if(!document.getElementById('screen-loop').classList.contains('active')){ clearInterval(ll.mTimer); return; }
    ll.mLeft--;
    el.textContent = '⏱ ' + Math.max(ll.mLeft, 0) + 's';
    if(ll.mLeft <= 0) llTimeout();
  }, 1000);
}
function llTimeout(){
  clearInterval(ll.mTimer); ll.busy = true; ll.streak = 0;
  if(ll.mode === 'missing') llWordRow('ll-mword', i => ll.word[i]);
  else if(ll.mode === 'hangman') llHangDraw(true);
  else {
    ll.picked = [];
    for(let k=0;k<ll.word.length;k++){
      const i = ll.letters.findIndex((ch,x)=> ch === ll.word[k] && !ll.picked.includes(x));
      ll.picked.push(i);
    }
    llRender();
  }
  llMsg("Time's up! ⏰ The answer was " + ll.word + ' 😅');
  if(llLoseLife()) return;
  setTimeout(llNext, 1600);
}
function llNext(){
  clearInterval(ll.mTimer);
  llShow();
  if(ll.lives[ll.mode] <= 0){ llGameOver(); return; }
  if(ll.mode === 'missing') llMissingNew();
  else if(ll.mode === 'hangman') llHangNew();
  else llNextScramble();
  llStartTimer();
}
document.getElementById('ll-over-again').addEventListener('click', ()=>{ ll.lives[ll.mode] = LL_LIVES; ll.score = 0; ll.streak = 0; ll.busy = false; llNext(); });
document.getElementById('ll-over-ad').addEventListener('click', llReviveAd);
function llWordRow(id, show){
  const row = document.getElementById(id); row.innerHTML = '';
  for(let i=0;i<ll.word.length;i++){
    const b = document.createElement('button'); b.className = 'll-slot'; b.textContent = show(i); row.appendChild(b);
  }
}
/* --- Missing Letter --- */
function llMissingNew(){
  const n = llDraw(); ll.word = n.w; ll.cat = n.c; ll.busy = false; ll.tries = 0;
  ll.miss = Math.floor(Math.random() * n.w.length);
  document.getElementById('ll-cat').textContent = n.c; llHud();
  const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'; let opts = [n.w[ll.miss]];
  while(opts.length < 4){ const c = ABC[Math.floor(Math.random()*26)]; if(!opts.includes(c)) opts.push(c); }
  llWordRow('ll-mword', i => i === ll.miss ? '?' : ll.word[i]);
  const box = document.getElementById('ll-mopts'); box.innerHTML = '';
  shuffle(opts).forEach(c=>{
    const b = document.createElement('button'); b.className = 'll-tile'; b.textContent = c;
    b.addEventListener('click', ()=> llMissingPick(c, b)); box.appendChild(b);
  });
  llMsg('Find the missing letter! 🔍');
}
function llMissingPick(c, b){
  if(ll.busy) return;
  if(c === ll.word[ll.miss]){
    ll.busy = true; llWordRow('ll-mword', i => ll.word[i]);
    llAward(ll.tries === 0 ? 2 : 1); setTimeout(llNext, 1100);
  } else {
    ll.tries++; ll.streak = 0; b.disabled = true; b.classList.add('bad'); llMsg(pick(LL_OOPS)); llLoseLife();
  }
}
/* --- Hangman --- */
function llHangDraw(reveal){
  document.getElementById('ll-hlives').textContent = 'Mistakes left: ' + (6 - ll.wrongs) + ' of 6';
  llWordRow('ll-hword', i => (reveal || ll.guessed.includes(ll.word[i])) ? ll.word[i] : '_');
  document.getElementById('ll-hinfo').textContent = 'The word has ' + ll.word.length + ' letters · Wrong letters: ' + (ll.wrongLetters.length ? ll.wrongLetters.join(', ') : 'none yet');
}
function llHangNew(){
  const n = llDraw(); ll.word = n.w; ll.cat = n.c; ll.busy = false; ll.guessed = []; ll.wrongs = 0; ll.wrongLetters = [];
  document.getElementById('ll-cat').textContent = n.c; llHud();
  const keys = document.getElementById('ll-keys'); keys.innerHTML = '';
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(ch=>{
    const b = document.createElement('button'); b.className = 'll-tile ll-key'; b.textContent = ch;
    b.addEventListener('click', ()=> llGuess(ch, b)); keys.appendChild(b);
  });
  llHangDraw(false); llMsg('Tap a letter below to guess. You can make 6 mistakes! 😬');
}
function llGuess(ch, b){
  if(ll.busy) return; b.disabled = true;
  if(ll.word.includes(ch)){
    ll.guessed.push(ch); b.classList.add('good'); llHangDraw(false);
    if(ll.word.split('').every(c => ll.guessed.includes(c))){ ll.busy = true; llAward(ll.wrongs === 0 ? 3 : 2); setTimeout(llNext, 1100); }
  } else {
    ll.wrongs++; ll.wrongLetters.push(ch); b.classList.add('bad'); llHangDraw(false);
    if(ll.wrongs >= 6){
      ll.busy = true; clearInterval(ll.mTimer); ll.streak = 0; llHangDraw(true); llMsg('Out of mistakes! The word was ' + ll.word + ' 💀'); if(llLoseLife()) return; setTimeout(llNext, 1800);
    } else llMsg(pick(LL_OOPS));
  }
}
document.querySelectorAll('.ll-tab').forEach(t=> t.addEventListener('click', ()=>{ ll.mode = t.dataset.m; ll.busy = false; llNext(); }));
function startLoop(){ llNext(); }
document.getElementById('ll-clear').addEventListener('click', ()=>{ if(ll.busy) return; ll.picked = []; llRender(); });
document.getElementById('ll-skip').addEventListener('click', ()=>{ if(ll.busy) return; ll.streak = 0; llNext(); llMsg(pick(LL_SKIPS)); });
document.getElementById('ll-reveal').addEventListener('click', ()=>{
  if(ll.busy) return;
  showRewardedAd(()=>{
    ll.busy = true; ll.streak = 0; ll.picked = [];
    for(let k=0;k<ll.word.length;k++){
      const i = ll.letters.findIndex((ch,x)=> ch === ll.word[k] && !ll.picked.includes(x));
      ll.picked.push(i);
    }
    llRender();
    llMsg('Answer: ' + ll.word + ' \u2014 now pretend you knew it \uD83D\uDE0E');
    setTimeout(llNext, 1800);
  });
});
document.getElementById('ll-hint').addEventListener('click', ()=>{
  if(ll.busy) return;
  ll.hints = Math.min(ll.hints + 1, ll.word.length - 1);
  ll.picked = [];
  for(let k=0;k<ll.hints;k++){
    const i = ll.letters.findIndex((ch,x)=> ch === ll.word[k] && !ll.picked.includes(x));
    if(i >= 0) ll.picked.push(i);
  }
  llRender();
  llMsg(pick(LL_HINTS));
});

/* =========================================================
   INIT
   ========================================================= */
renderHome();
showBannerAds();

})();
