/* ===== FIREBASE CONFIG ===== */
const firebaseConfig = {
  apiKey: "AIzaSyDNVsi-Dk-YiNnJMW4X4Y97doIwCVTyYkM",
  authDomain: "kaloria-ai-6a233.firebaseapp.com",
  projectId: "kaloria-ai-6a233",
  storageBucket: "kaloria-ai-6a233.firebasestorage.app",
  messagingSenderId: "56699710994",
  appId: "1:56699710994:web:f9d9f3bfacec3ee73232cb"
};

/* ===== INIT ===== */
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

/* ===== CONSTANTS ===== */
const RING_CIRC = 515.22; // 2 * PI * 82

/* ===== STATE ===== */
let currentUser = null;
let userProfile = null;
let todayLog = { meals: [], waterIntake: 0, waterLogs: [] };
let scannedMealData = null;
let currentCategory = 'all';

/* ===== EXAMPLE MEALS DATA ===== */
const EXAMPLE_MEALS = [
  { id:1, cat:'breakfast', emoji:'🍳', name:'Yumurtalı Kahvaltı Tabağı', desc:'2 yumurta, beyaz peynir, zeytin, domates', cal:380, prot:22, carb:15, fat:26, portion:'1 tabak' },
  { id:2, cat:'breakfast', emoji:'🥣', name:'Yulaf Ezmesi', desc:'Yulaf, muz, bal, tarçın, ceviz', cal:320, prot:12, carb:54, fat:8, portion:'1 kase' },
  { id:3, cat:'breakfast', emoji:'🥑', name:'Avokadolu Tost', desc:'Tam buğday ekmek, avokado, haşlanmış yumurta', cal:420, prot:16, carb:36, fat:24, portion:'2 dilim' },
  { id:4, cat:'breakfast', emoji:'🫐', name:'Protein Smoothie', desc:'Muz, yulaf, protein tozu, süt, buz', cal:350, prot:28, carb:42, fat:6, portion:'1 bardak' },
  { id:5, cat:'breakfast', emoji:'🧀', name:'Lor Peynirli Gözleme', desc:'Tam buğday, lor peyniri, ıspanak', cal:290, prot:18, carb:28, fat:12, portion:'2 adet' },
  { id:6, cat:'lunch', emoji:'🥗', name:'Tavuk Izgara Salata', desc:'Izgara tavuk, marul, domates, salatalık, zeytinyağı', cal:350, prot:36, carb:12, fat:16, portion:'1 porsiyon' },
  { id:7, cat:'lunch', emoji:'🍲', name:'Mercimek Çorbası', desc:'Kırmızı mercimek, havuç, soğan, nane', cal:220, prot:14, carb:32, fat:4, portion:'1 kase' },
  { id:8, cat:'lunch', emoji:'🍚', name:'Tavuklu Pirinç Pilavı', desc:'Buğday pilavı, haşlanmış tavuk göğsü', cal:480, prot:32, carb:58, fat:10, portion:'1 tabak' },
  { id:9, cat:'lunch', emoji:'🥪', name:'Ton Balıklı Sandviç', desc:'Çavdar ekmeği, ton balığı, marul, domates', cal:390, prot:30, carb:38, fat:12, portion:'1 sandviç' },
  { id:10, cat:'lunch', emoji:'🫘', name:'Kuru Fasulye', desc:'Kuru fasulye, domates sosu, ekmek', cal:440, prot:22, carb:68, fat:8, portion:'1 porsiyon' },
  { id:11, cat:'dinner', emoji:'🐟', name:'Somon Izgara', desc:'Izgara somon, fırın sebze, limon', cal:380, prot:36, carb:8, fat:22, portion:'150g + sebze' },
  { id:12, cat:'dinner', emoji:'🍖', name:'Köfte + Salata', desc:'Dana köfte, yeşil salata, yoğurt', cal:520, prot:36, carb:22, fat:28, portion:'1 porsiyon' },
  { id:13, cat:'dinner', emoji:'🦐', name:'Karides Güveç', desc:'Karides, domates, biber, zeytinyağı', cal:280, prot:28, carb:12, fat:14, portion:'1 porsiyon' },
  { id:14, cat:'dinner', emoji:'🥦', name:'Fırın Sebze Tabağı', desc:'Brokoli, havuç, patates, zeytinyağı', cal:240, prot:8, carb:38, fat:8, portion:'1 tabak' },
  { id:15, cat:'dinner', emoji:'🍝', name:'Tam Buğday Makarna', desc:'Tam buğday makarna, kıymalı bolonez sos', cal:580, prot:30, carb:70, fat:18, portion:'1 tabak' },
  { id:16, cat:'snack', emoji:'🌰', name:'Karışık Kuruyemiş', desc:'Badem, ceviz, fındık, Hindistan cevizi', cal:180, prot:5, carb:8, fat:16, portion:'30g' },
  { id:17, cat:'snack', emoji:'🥛', name:'Yunan Yoğurdu + Bal', desc:'Sade Yunan yoğurdu, bal, tarçın', cal:130, prot:16, carb:12, fat:2, portion:'200g' },
  { id:18, cat:'snack', emoji:'🍎', name:'Elma + Fıstık Ezmesi', desc:'Orta boy elma, doğal fıstık ezmesi', cal:200, prot:5, carb:24, fat:10, portion:'1 elma + 2 kaşık' },
  { id:19, cat:'snack', emoji:'🍫', name:'Protein Bar', desc:'Yüksek protein, düşük şeker', cal:220, prot:20, carb:22, fat:6, portion:'1 adet' },
  { id:20, cat:'snack', emoji:'🥕', name:'Sebze + Humus', desc:'Havuç, salatalık, kereviz çubukları, humus', cal:150, prot:6, carb:18, fat:7, portion:'1 porsiyon' },
];

/* ===== NUTRITION CALCULATIONS ===== */
function calcBMR(p) {
  if (p.gender === 'male') return 10 * p.weight + 6.25 * p.height - 5 * p.age + 5;
  return 10 * p.weight + 6.25 * p.height - 5 * p.age - 161;
}
function calcTDEE(bmr, activity) {
  const m = { sedentary:1.2, light:1.375, moderate:1.55, active:1.725, very_active:1.9 };
  return Math.round(bmr * (m[activity] || 1.375));
}
function calcGoalCal(tdee, goal) {
  if (goal === 'lose') return tdee - 500;
  if (goal === 'gain') return tdee + 300;
  return tdee;
}

/* ===== GEMINI API ===== */
const _gk = ['AIzaSyA8N0cGCxLGePoZtWF1UtH', 'vQW3nSOzR7-Y'].join('');
function getGeminiKey() { return _gk; }
async function analyzeImageWithGemini(base64, mime) {
  const key = getGeminiKey();
  if (!key) throw new Error('Gemini API anahtarı girilmemiş. Profil > Ayarlar\'dan ekleyin.');
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${key}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [
        { inline_data: { mime_type: mime, data: base64 } },
        { text: `Bu yiyecek görselini analiz et. SADECE JSON döndür, başka hiçbir şey yazma:\n{"name":"yemek adı türkçe","calories":kalori sayısı,"protein":gram,"carbs":gram,"fat":gram,"portion":"porsiyon bilgisi"}\nYiyecek yoksa: {"error":"Yiyecek tespit edilemedi"}` }
      ]}],
      generationConfig: { temperature: 0.1, maxOutputTokens: 300 }
    })
  });
  if (!r.ok) {
    const err = await r.json().catch(() => ({}));
    throw new Error(err.error?.message || `API Hatası: ${r.status}`);
  }
  const data = await r.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('AI yanıtı ayrıştırılamadı');
  return JSON.parse(match[0]);
}

/* ===== FIRESTORE HELPERS ===== */
function todayId() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function logDocRef() {
  return db.collection('dailyLogs').doc(`${currentUser.uid}_${todayId()}`);
}
function userDocRef() {
  return db.collection('users').doc(currentUser.uid);
}

async function loadProfile() {
  const snap = await userDocRef().get();
  if (snap.exists) userProfile = snap.data();
  return snap.exists;
}

async function saveProfile(data) {
  await userDocRef().set({ ...data, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
  userProfile = { ...userProfile, ...data };
}

async function loadTodayLog() {
  const snap = await logDocRef().get();
  if (snap.exists) {
    todayLog = { meals: [], waterIntake: 0, waterLogs: [], ...snap.data() };
  } else {
    todayLog = { meals: [], waterIntake: 0, waterLogs: [] };
  }
}

async function saveTodayLog() {
  await logDocRef().set({ ...todayLog, userId: currentUser.uid, date: todayId(), updatedAt: firebase.firestore.FieldValue.serverTimestamp() }, { merge: true });
}

/* ===== AUTH HANDLERS ===== */
async function handleLogin() {
  const email = document.getElementById('login-email').value.trim();
  const pass = document.getElementById('login-password').value;
  if (!email || !pass) { showToast('E-posta ve şifre girin', 'error'); return; }
  showLoader('Giriş yapılıyor...');
  try {
    await auth.signInWithEmailAndPassword(email, pass);
  } catch(e) {
    hideLoader();
    showToast(getAuthError(e.code), 'error');
  }
}

async function handleRegister() {
  const name = document.getElementById('reg-name').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const pass = document.getElementById('reg-password').value;
  if (!name || !email || !pass) { showToast('Tüm alanları doldurun', 'error'); return; }
  if (pass.length < 6) { showToast('Şifre en az 6 karakter olmalı', 'error'); return; }
  showLoader('Hesap oluşturuluyor...');
  try {
    const cred = await auth.createUserWithEmailAndPassword(email, pass);
    await cred.user.updateProfile({ displayName: name });
    await saveProfile({ name, email, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
  } catch(e) {
    hideLoader();
    showToast(getAuthError(e.code), 'error');
  }
}

async function handleLogout() {
  closeModal('modal-profile');
  await auth.signOut();
}

function getAuthError(code) {
  const m = { 'auth/user-not-found':'Kullanıcı bulunamadı', 'auth/wrong-password':'Yanlış şifre', 'auth/email-already-in-use':'Bu e-posta zaten kayıtlı', 'auth/invalid-email':'Geçersiz e-posta', 'auth/weak-password':'Şifre çok zayıf', 'auth/invalid-credential':'Geçersiz e-posta veya şifre' };
  return m[code] || 'Bir hata oluştu, tekrar deneyin';
}

/* ===== AUTH STATE ===== */
auth.onAuthStateChanged(async user => {
  if (user) {
    currentUser = user;
    showLoader('Yükleniyor...');
    const hasProfile = await loadProfile();
    if (!hasProfile || !userProfile?.age) {
      hideLoader();
      showScreen('setup');
    } else {
      await loadTodayLog();
      hideLoader();
      showApp();
    }
  } else {
    currentUser = null;
    userProfile = null;
    showScreen('auth');
  }
});

/* ===== SETUP ===== */
function gotoStep(n) {
  if (n > 1) {
    if (n === 2) {
      const age = parseInt(document.getElementById('s-age').value);
      const gender = document.querySelector('input[name="gender"]:checked')?.value;
      const height = parseInt(document.getElementById('s-height').value);
      const weight = parseInt(document.getElementById('s-weight').value);
      if (!age || !gender || !height || !weight) { showToast('Tüm alanları doldurun', 'error'); return; }
      if (age < 10 || age > 100) { showToast('Geçerli yaş girin (10-100)', 'error'); return; }
    }
    if (n === 3) {
      const activity = document.querySelector('input[name="activity"]:checked')?.value;
      if (!activity) { showToast('Aktivite seviyesi seçin', 'error'); return; }
    }
  }
  document.querySelectorAll('.setup-step').forEach(s => s.classList.remove('active'));
  document.getElementById(`setup-${n}`).classList.add('active');
  document.querySelectorAll('.sdot').forEach((d,i) => d.classList.toggle('active', i < n));
}

async function completeSetup() {
  const goal = document.querySelector('input[name="goal"]:checked')?.value;
  if (!goal) { showToast('Hedefinizi seçin', 'error'); return; }
  const profile = {
    name: currentUser.displayName || 'Kullanıcı',
    email: currentUser.email,
    age: parseInt(document.getElementById('s-age').value),
    gender: document.querySelector('input[name="gender"]:checked').value,
    height: parseInt(document.getElementById('s-height').value),
    weight: parseInt(document.getElementById('s-weight').value),
    activityLevel: document.querySelector('input[name="activity"]:checked').value,
    goal,
    targetWeight: parseInt(document.getElementById('s-target').value) || null,
    waterGoal: 2500
  };
  showLoader('Profil kaydediliyor...');
  try {
    await saveProfile(profile);
    await loadTodayLog();
    hideLoader();
    showApp();
  } catch(e) {
    hideLoader();
    showToast('Profil kaydedilemedi', 'error');
  }
}

/* ===== SHOW APP ===== */
function showApp() {
  document.getElementById('splash').style.display = 'none';
  document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
  document.getElementById('app').classList.remove('hidden');
  updateHeader();
  updateDashboard();
  renderPlanPage();
  renderExamples();
  showPage('dashboard');

}

/* ===== HEADER ===== */
function updateHeader() {
  const days = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  const months = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const d = new Date();
  document.getElementById('hdr-date').textContent = `${days[d.getDay()]}, ${d.getDate()} ${months[d.getMonth()]}`;
}

/* ===== PAGES ===== */
function showPage(name) {
  document.querySelectorAll('.page').forEach(p => { p.classList.remove('active'); p.classList.add('hidden'); });
  const pg = document.getElementById(`page-${name}`);
  if (pg) { pg.classList.remove('hidden'); pg.classList.add('active'); }
  document.querySelectorAll('.bnav').forEach(b => b.classList.toggle('active', b.dataset.p === name));
  const fab = document.querySelector('.bnav-fab');
  if (fab) fab.classList.toggle('active', name === 'scan');
  const titles = { dashboard:'Kaloria AI', scan:'Yemek Ekle', water:'Su Takibi', plan:'Diyet Planı', examples:'Örnek Yemekler' };
  document.getElementById('hdr-title').textContent = titles[name] || 'Kaloria AI';
  if (name === 'water') updateWaterPage();
  if (name === 'plan') renderPlanPage();
  if (name === 'history') renderHistory();
}

/* ===== DASHBOARD ===== */
function updateDashboard() {
  if (!userProfile) return;
  const bmr = calcBMR(userProfile);
  const tdee = calcTDEE(bmr, userProfile.activityLevel);
  const goal = calcGoalCal(tdee, userProfile.goal);
  const consumed = todayLog.meals.reduce((s, m) => s + (m.calories || 0), 0);
  const protein = todayLog.meals.reduce((s, m) => s + (m.protein || 0), 0);
  const carbs = todayLog.meals.reduce((s, m) => s + (m.carbs || 0), 0);
  const fat = todayLog.meals.reduce((s, m) => s + (m.fat || 0), 0);
  const remaining = Math.max(0, goal - consumed);
  const pct = Math.min(1, consumed / goal);

  // Greeting
  const h = new Date().getHours();
  const greet = h < 12 ? 'Günaydın' : h < 18 ? 'İyi günler' : 'İyi akşamlar';
  document.getElementById('greet-text').textContent = `${greet}! 👋`;
  document.getElementById('greet-name').textContent = userProfile.name || 'Hoş geldin';

  // Ring
  document.getElementById('ring-prog').style.strokeDashoffset = RING_CIRC * (1 - pct);
  document.getElementById('cal-consumed').textContent = consumed;
  document.getElementById('cal-goal-lbl').textContent = `/ ${goal} hedef`;
  document.getElementById('cal-remain').textContent = remaining;
  document.getElementById('cal-eaten').textContent = consumed;
  document.getElementById('cal-burned').textContent = tdee;

  // Goal macros
  const goalProt = Math.round(goal * 0.30 / 4);
  const goalCarb = Math.round(goal * 0.40 / 4);
  const goalFat = Math.round(goal * 0.30 / 9);

  document.getElementById('m-prot').textContent = `${Math.round(protein)}g`;
  document.getElementById('m-carb').textContent = `${Math.round(carbs)}g`;
  document.getElementById('m-fat').textContent = `${Math.round(fat)}g`;
  document.getElementById('mbar-prot').style.width = `${Math.min(100, (protein/goalProt)*100)}%`;
  document.getElementById('mbar-carb').style.width = `${Math.min(100, (carbs/goalCarb)*100)}%`;
  document.getElementById('mbar-fat').style.width = `${Math.min(100, (fat/goalFat)*100)}%`;

  // Water
  const wg = userProfile.waterGoal || 2500;
  const wi = todayLog.waterIntake || 0;
  document.getElementById('water-sum-txt').textContent = `${wi} / ${wg} ml`;
  document.getElementById('wsbar-fill').style.width = `${Math.min(100, (wi/wg)*100)}%`;

  // Meals
  renderMealsList();
}

function renderMealsList() {
  const el = document.getElementById('meals-list');
  if (!todayLog.meals.length) {
    el.innerHTML = `<div class="empty-state"><span>🍽️</span><p>Henüz öğün eklenmedi</p><button class="btn-outline" onclick="showPage('scan')">İlk öğünü ekle</button></div>`;
    return;
  }
  const typeEmoji = { breakfast:'🌅', lunch:'☀️', dinner:'🌙', snack:'🍎', scan:'📷' };
  el.innerHTML = todayLog.meals.map((m, i) => `
    <div class="meal-item">
      <div class="meal-left">
        <span class="meal-emoji">${m.emoji || typeEmoji[m.mealType] || '🍽️'}</span>
        <div class="meal-info">
          <div class="meal-name">${m.name}</div>
          <div class="meal-meta">
            <span>${m.portion || '1 porsiyon'}</span>
            ${m.protein ? `<span>P: ${m.protein}g</span>` : ''}
            ${m.carbs ? `<span>K: ${m.carbs}g</span>` : ''}
          </div>
        </div>
      </div>
      <span class="meal-cal">${m.calories} kcal</span>
      <button class="meal-del" onclick="deleteMeal(${i})">✕</button>
    </div>
  `).join('');
}

/* ===== SCAN / ADD MEAL ===== */
let currentImageBase64 = null;
let currentImageMime = null;

function openCamera() { document.getElementById('cam-input').click(); }
function openGallery() { document.getElementById('gal-input').click(); }

function handleImageSelect(e) {
  const file = e.target.files[0];
  if (!file) return;
  currentImageMime = file.type;
  const reader = new FileReader();
  reader.onload = ev => {
    const dataUrl = ev.target.result;
    currentImageBase64 = dataUrl.split(',')[1];
    document.getElementById('prev-img').src = dataUrl;
    document.getElementById('scan-preview').classList.remove('hidden');
    document.getElementById('scan-result').classList.add('hidden');
  };
  reader.readAsDataURL(file);
  e.target.value = '';
}

async function analyzeFood() {
  if (!currentImageBase64) { showToast('Önce bir fotoğraf seçin', 'error'); return; }
  showLoader('🤖 AI analiz ediyor...');
  try {
    const result = await analyzeImageWithGemini(currentImageBase64, currentImageMime || 'image/jpeg');
    if (result.error) { hideLoader(); showToast(result.error, 'error'); return; }
    scannedMealData = result;
    document.getElementById('res-name').textContent = result.name || 'Bilinmeyen yemek';
    document.getElementById('res-cal').textContent = `${result.calories || 0} kcal`;
    document.getElementById('res-prot').textContent = `P: ${result.protein || 0}g`;
    document.getElementById('res-carb').textContent = `K: ${result.carbs || 0}g`;
    document.getElementById('res-fat').textContent = `Y: ${result.fat || 0}g`;
    document.getElementById('res-portion').textContent = result.portion || '';
    document.getElementById('scan-result').classList.remove('hidden');
    hideLoader();
  } catch(e) {
    hideLoader();
    showToast(e.message, 'error');
  }
}

async function addScannedMeal() {
  if (!scannedMealData) return;
  const meal = { ...scannedMealData, mealType: 'scan', emoji: '📷', addedAt: Date.now() };
  todayLog.meals.push(meal);
  await saveTodayLog();
  updateDashboard();
  resetScan();
  showToast('Öğün kaydedildi ✓', 'success');
  setTimeout(() => showPage('dashboard'), 800);
}

function resetScan() {
  scannedMealData = null;
  currentImageBase64 = null;
  document.getElementById('scan-preview').classList.add('hidden');
  document.getElementById('scan-result').classList.add('hidden');
  document.getElementById('prev-img').src = '';
}

async function addManualMeal() {
  const name = document.getElementById('man-name').value.trim();
  const cal = parseInt(document.getElementById('man-cal').value) || 0;
  if (!name || !cal) { showToast('Yemek adı ve kalori gerekli', 'error'); return; }
  const meal = {
    name, calories: cal,
    protein: parseInt(document.getElementById('man-prot').value) || 0,
    carbs: parseInt(document.getElementById('man-carb').value) || 0,
    fat: parseInt(document.getElementById('man-fat').value) || 0,
    portion: document.getElementById('man-portion').value || '1 porsiyon',
    mealType: document.getElementById('man-type').value,
    addedAt: Date.now()
  };
  todayLog.meals.push(meal);
  await saveTodayLog();
  updateDashboard();
  ['man-name','man-cal','man-prot','man-carb','man-fat','man-portion'].forEach(id => document.getElementById(id).value = '');
  showToast('Öğün kaydedildi ✓', 'success');
  setTimeout(() => showPage('dashboard'), 800);
}

async function deleteMeal(index) {
  todayLog.meals.splice(index, 1);
  await saveTodayLog();
  updateDashboard();
  showToast('Öğün silindi', 'success');
}

/* ===== WATER ===== */
async function addWater(amount) {
  todayLog.waterIntake = (todayLog.waterIntake || 0) + amount;
  todayLog.waterLogs = todayLog.waterLogs || [];
  todayLog.waterLogs.push({ amount, time: Date.now() });
  await saveTodayLog();
  updateWaterPage();
  updateDashboard();
  showToast(`+${amount} ml eklendi 💧`, 'success');
}

async function addCustomWater() {
  const amt = parseInt(document.getElementById('cust-w').value);
  if (!amt || amt <= 0) { showToast('Geçerli miktar girin', 'error'); return; }
  document.getElementById('cust-w').value = '';
  await addWater(amt);
}

async function resetWater() {
  if (!confirm('Su kaydı sıfırlansın mı?')) return;
  todayLog.waterIntake = 0;
  todayLog.waterLogs = [];
  await saveTodayLog();
  updateWaterPage();
  updateDashboard();
}

async function deleteWaterLog(index) {
  const item = todayLog.waterLogs[index];
  if (item) todayLog.waterIntake = Math.max(0, (todayLog.waterIntake || 0) - item.amount);
  todayLog.waterLogs.splice(index, 1);
  await saveTodayLog();
  updateWaterPage();
  updateDashboard();
}

async function setWaterGoal() {
  const goal = parseInt(document.getElementById('w-goal-input').value);
  if (!goal || goal < 500) { showToast('Geçerli hedef girin (min 500ml)', 'error'); return; }
  await saveProfile({ waterGoal: goal });
  updateWaterPage();
  updateDashboard();
  showToast(`Günlük hedef: ${goal} ml`, 'success');
}

function updateWaterPage() {
  const goal = userProfile?.waterGoal || 2500;
  const current = todayLog.waterIntake || 0;
  const pct = Math.min(100, Math.round((current / goal) * 100));
  const glasses = Math.floor(current / 200);

  document.getElementById('w-cur').textContent = current;
  document.getElementById('w-goal').textContent = goal;
  document.getElementById('w-pct').textContent = `${pct}%`;
  document.getElementById('w-glasses').textContent = `${glasses} bardak`;
  document.getElementById('bottle-fill').style.height = `${pct}%`;
  document.getElementById('w-goal-input').placeholder = goal;

  const logEl = document.getElementById('water-log');
  const logs = (todayLog.waterLogs || []).slice().reverse();
  if (!logs.length) {
    logEl.innerHTML = `<div class="empty-state" style="padding:16px"><p style="font-size:13px">Henüz kayıt yok</p></div>`;
    return;
  }
  logEl.innerHTML = logs.map((l, ri) => {
    const realIndex = (todayLog.waterLogs.length - 1) - ri;
    const t = new Date(l.time);
    const time = `${String(t.getHours()).padStart(2,'0')}:${String(t.getMinutes()).padStart(2,'0')}`;
    return `<div class="water-log-item">
      <div class="wlog-left"><span>💧</span><div><span class="wlog-amount">${l.amount} ml</span><div class="wlog-time">${time}</div></div></div>
      <button class="wlog-del" onclick="deleteWaterLog(${realIndex})">✕</button>
    </div>`;
  }).join('');
}

/* ===== PLAN PAGE ===== */
function renderPlanPage() {
  if (!userProfile) return;
  const bmr = Math.round(calcBMR(userProfile));
  const tdee = calcTDEE(bmr, userProfile.activityLevel);
  const goalCal = calcGoalCal(tdee, userProfile.goal);
  const bmi = (userProfile.weight / Math.pow(userProfile.height / 100, 2)).toFixed(1);
  const goalProt = Math.round(goalCal * 0.30 / 4);
  const goalCarb = Math.round(goalCal * 0.40 / 4);
  const goalFat = Math.round(goalCal * 0.30 / 9);

  document.getElementById('pl-height').textContent = `${userProfile.height} cm`;
  document.getElementById('pl-weight').textContent = `${userProfile.weight} kg`;
  document.getElementById('pl-age').textContent = `${userProfile.age} yaş`;
  document.getElementById('pl-bmi').textContent = bmi;
  document.getElementById('pl-bmr').textContent = `${bmr} kcal`;
  document.getElementById('pl-tdee').textContent = `${tdee} kcal`;
  document.getElementById('pl-goal').textContent = `${goalCal} kcal`;
  document.getElementById('pl-prot').textContent = `${goalProt}g / gün`;
  document.getElementById('pl-carb').textContent = `${goalCarb}g / gün`;
  document.getElementById('pl-fat-g').textContent = `${goalFat}g / gün`;

  const goalDescs = { lose:'Kilo vermek için kalori açığı', maintain:'Kilo koruma için denge', gain:'Kilo almak için kalori fazlası' };
  document.getElementById('pl-goal-desc').textContent = goalDescs[userProfile.goal] || '';

  // Schedule
  const bf = Math.round(goalCal * 0.25);
  const sn = Math.round(goalCal * 0.10);
  const lu = Math.round(goalCal * 0.35);
  const di = Math.round(goalCal * 0.20);
  document.getElementById('sched-bf').textContent = `~${bf} kcal`;
  document.getElementById('sched-s1').textContent = `~${sn} kcal`;
  document.getElementById('sched-lu').textContent = `~${lu} kcal`;
  document.getElementById('sched-s2').textContent = `~${sn} kcal`;
  document.getElementById('sched-di').textContent = `~${di} kcal`;

  // Tips
  const tips = getTips(userProfile, bmi);
  document.getElementById('tips-list').innerHTML = tips.map(t => `<div class="tip-item"><span>${t.icon}</span><p>${t.text}</p></div>`).join('');
}

function getTips(p, bmi) {
  const tips = [];
  if (p.goal === 'lose') {
    tips.push({ icon:'🥗', text:'Protein ağırlıklı beslenin. Her öğünde protein kaynağı bulundurun.' });
    tips.push({ icon:'🚫', text:'İşlenmiş gıda ve şekerli içeceklerden kaçının.' });
    tips.push({ icon:'⏰', text:'Yemeklerinizi yavaş yiyin, tokluk sinyaline dikkat edin.' });
  } else if (p.goal === 'gain') {
    tips.push({ icon:'💪', text:'Karbonhidrat ve protein kombinasyonu ile kas yapımını destekleyin.' });
    tips.push({ icon:'🕐', text:'Antrenman sonrası 30-60 dakika içinde protein alın.' });
    tips.push({ icon:'😴', text:'Yeterli uyku kas gelişimi için kritik öneme sahiptir.' });
  } else {
    tips.push({ icon:'⚖️', text:'Düzenli öğün saatleri metabolizma dengenizi korur.' });
    tips.push({ icon:'🌈', text:'Tabağınızın yarısı sebze olsun, renkli ve çeşitli beslenin.' });
  }
  if (parseFloat(bmi) > 25) tips.push({ icon:'🚶', text:'Günde en az 8.000 adım atmayı hedefleyin.' });
  if (p.activityLevel === 'sedentary') tips.push({ icon:'🧘', text:'Masa başında çalışıyorsanız her saat kısa yürüyüş molası verin.' });
  tips.push({ icon:'💧', text:`Günde ${p.waterGoal || 2500} ml su içmeyi hedefleyin. Su metabolizma için hayati önem taşır.` });
  return tips;
}

/* ===== EXAMPLES PAGE ===== */
function renderExamples(cat = 'all') {
  currentCategory = cat;
  const filtered = cat === 'all' ? EXAMPLE_MEALS : EXAMPLE_MEALS.filter(m => m.cat === cat);
  document.getElementById('examples-list').innerHTML = filtered.map(m => `
    <div class="ex-card">
      <span class="ex-emoji">${m.emoji}</span>
      <div class="ex-info">
        <div class="ex-name">${m.name}</div>
        <div class="ex-desc">${m.desc}</div>
        <div class="ex-macros">
          <span class="ex-m">P: ${m.prot}g</span>
          <span class="ex-m">K: ${m.carb}g</span>
          <span class="ex-m">Y: ${m.fat}g</span>
        </div>
      </div>
      <div class="ex-right">
        <div><div class="ex-cal">${m.cal}</div><div class="ex-cal-lbl">kcal</div></div>
        <button class="btn-ex-add" onclick="addExampleMeal(${m.id})">+ Ekle</button>
      </div>
    </div>
  `).join('');
}

function filterExamples(cat) {
  currentCategory = cat;
  document.querySelectorAll('.ctab').forEach(b => b.classList.remove('active'));
  event.target.classList.add('active');
  renderExamples(cat);
}

async function addExampleMeal(id) {
  const m = EXAMPLE_MEALS.find(x => x.id === id);
  if (!m) return;
  const mealTypeMap = { breakfast:'breakfast', lunch:'lunch', dinner:'dinner', snack:'snack' };
  const meal = { name:m.name, calories:m.cal, protein:m.prot, carbs:m.carb, fat:m.fat, portion:m.portion, mealType:mealTypeMap[m.cat], emoji:m.emoji, addedAt:Date.now() };
  todayLog.meals.push(meal);
  await saveTodayLog();
  updateDashboard();
  showToast(`${m.name} eklendi ✓`, 'success');
}

/* ===== HISTORY PAGE ===== */
function dateStr(d) {
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}
function dayLabel(dateString) {
  const days = ['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'];
  const d = new Date(dateString + 'T00:00:00');
  return days[d.getDay()];
}
function dayFullLabel(dateString) {
  const months = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
  const d = new Date(dateString + 'T00:00:00');
  return `${d.getDate()} ${months[d.getMonth()]}`;
}

async function renderHistory() {
  if (!userProfile) return;
  showLoader('Geçmiş yükleniyor...');

  const today = new Date();
  const dates = Array.from({length: 14}, (_, i) => {
    const d = new Date(today); d.setDate(today.getDate() - i); return dateStr(d);
  });

  const snaps = await Promise.all(dates.map(dt => db.collection('dailyLogs').doc(`${currentUser.uid}_${dt}`).get()));
  hideLoader();

  const goalCal = calcGoalCal(calcTDEE(calcBMR(userProfile), userProfile.activityLevel), userProfile.goal);

  const records = snaps.map((snap, i) => {
    const data = snap.exists ? snap.data() : null;
    const calories = data?.meals?.reduce((s, m) => s + (m.calories || 0), 0) ?? 0;
    const water = data?.waterIntake ?? 0;
    const hasMeals = data?.meals?.length > 0;
    const pct = goalCal > 0 ? (calories / goalCal) : 0;
    const status = !hasMeals ? 'empty' : pct >= 0.85 && pct <= 1.15 ? 'green' : pct >= 0.7 && pct <= 1.3 ? 'orange' : 'red';
    return { date: dates[i], calories, water, hasMeals, pct, status };
  });

  // --- ÖZET ---
  const tracked = records.filter(r => r.hasMeals);
  const onTarget = tracked.filter(r => r.status === 'green');
  const adherence = tracked.length > 0 ? Math.round((onTarget.length / tracked.length) * 100) : 0;

  let streak = 0;
  for (const r of records) {
    if (r.status === 'green') streak++; else break;
  }

  const avgCal = tracked.length > 0 ? Math.round(tracked.reduce((s, r) => s + r.calories, 0) / tracked.length) : 0;

  document.getElementById('hist-adherence').textContent = `${adherence}%`;
  document.getElementById('hist-tracked').textContent = `${tracked.length} gün`;
  document.getElementById('hist-streak').textContent = `${streak} gün`;
  document.getElementById('hist-avg').textContent = `Ort: ${avgCal} kcal`;

  // --- BAR CHART (son 7 gün, eskiden yeniye) ---
  const week = records.slice(0, 7).reverse();
  const maxCal = Math.max(goalCal * 1.3, ...week.map(r => r.calories), 100);
  const goalPct = Math.round((goalCal / maxCal) * 100);

  document.getElementById('hist-goal-line').style.bottom = `${goalPct}%`;
  document.getElementById('hist-bars').innerHTML = week.map(r => {
    const h = r.hasMeals ? Math.max(4, Math.round((r.calories / maxCal) * 100)) : 4;
    return `<div class="hist-bar-wrap">
      <div class="hist-bar ${r.status}" style="height:${h}%">
        ${r.hasMeals ? `<span class="hist-bar-cal">${r.calories}</span>` : ''}
      </div>
    </div>`;
  }).join('');
  document.getElementById('hist-bar-labels').innerHTML = week.map(r =>
    `<span>${dayLabel(r.date)}</span>`
  ).join('');

  // --- HAFTALIK RAPOR ---
  const waterDays = records.slice(0,7).filter(r => r.water >= (userProfile.waterGoal || 2500));
  const calDays = records.slice(0,7).filter(r => r.status === 'green').length;
  document.getElementById('hist-report-items').innerHTML = `
    <div class="hrep-item">
      <div class="hrep-label"><span>🎯</span>Kalori hedefi</div>
      <div class="hrep-bar-wrap"><div class="hrep-bar" style="width:${(calDays/7)*100}%"></div></div>
      <span class="hrep-val">${calDays}/7 gün</span>
    </div>
    <div class="hrep-item">
      <div class="hrep-label"><span>💧</span>Su hedefi</div>
      <div class="hrep-bar-wrap"><div class="hrep-bar" style="width:${(waterDays.length/7)*100}%;background:var(--blue)"></div></div>
      <span class="hrep-val">${waterDays.length}/7 gün</span>
    </div>
    <div class="hrep-item">
      <div class="hrep-label"><span>📊</span>Takip oranı</div>
      <div class="hrep-bar-wrap"><div class="hrep-bar" style="width:${(tracked.length/14)*100}%;background:var(--purple)"></div></div>
      <span class="hrep-val">${tracked.length}/14 gün</span>
    </div>`;

  // --- GÜNLÜK LİSTE ---
  document.getElementById('hist-list').innerHTML = records.map(r => `
    <div class="hday-card">
      <div class="hday-dot ${r.status}"></div>
      <div class="hday-info">
        <div class="hday-date">${dayFullLabel(r.date)}, ${dayLabel(r.date)}</div>
        <div class="hday-sub">${r.hasMeals ? `${r.water} ml su · ${r.calories > goalCal ? '+' : ''}${r.calories - goalCal} kcal fark` : 'Kayıt yok'}</div>
      </div>
      <div class="hday-right">
        <div class="hday-cal ${r.status}">${r.hasMeals ? r.calories + ' kcal' : '-'}</div>
        <div class="hday-pct">${r.hasMeals ? `%${Math.round(r.pct * 100)} uyum` : ''}</div>
      </div>
    </div>`).join('');
}

/* ===== PROFILE MODAL ===== */
function showProfileModal() {
  document.getElementById('mod-name').textContent = userProfile?.name || currentUser?.displayName || '-';
  document.getElementById('mod-email').textContent = currentUser?.email || '-';
  document.getElementById('upd-weight').value = userProfile?.weight || '';
  document.getElementById('modal-profile').classList.remove('hidden');
}

async function updateWeight() {
  const w = parseInt(document.getElementById('upd-weight').value);
  if (!w || w < 30 || w > 300) { showToast('Geçerli kilo girin', 'error'); return; }
  await saveProfile({ weight: w });
  renderPlanPage();
  showToast('Kilo güncellendi ✓', 'success');
}


function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

/* ===== AUTH TAB ===== */
function showAuthTab(tab) {
  document.getElementById('login-form').classList.toggle('hidden', tab !== 'login');
  document.getElementById('register-form').classList.toggle('hidden', tab !== 'register');
  document.getElementById('tab-login').classList.toggle('active', tab === 'login');
  document.getElementById('tab-register').classList.toggle('active', tab === 'register');
}

/* ===== SCREEN HELPERS ===== */
function showScreen(name) {
  document.getElementById('splash').style.display = 'none';
  document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden'));
  document.getElementById('app').classList.add('hidden');
  document.getElementById(`${name}-screen`).classList.remove('hidden');
}

/* ===== LOADER ===== */
function showLoader(msg = 'Yükleniyor...') {
  document.getElementById('loader-txt').textContent = msg;
  document.getElementById('loader').classList.remove('hidden');
}
function hideLoader() {
  document.getElementById('loader').classList.add('hidden');
}

/* ===== TOAST ===== */
let toastTimer;
function showToast(msg, type = '') {
  clearTimeout(toastTimer);
  const t = document.getElementById('toast');
  document.getElementById('toast-msg').textContent = msg;
  t.className = `toast ${type}`;
  t.classList.remove('hidden');
  toastTimer = setTimeout(() => t.classList.add('hidden'), 3000);
}

/* ===== PWA SERVICE WORKER ===== */
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}

/* ===== HIDE SPLASH AFTER ANIMATION ===== */
setTimeout(() => {
  const splash = document.getElementById('splash');
  if (splash) splash.style.display = 'none';
}, 2700);
