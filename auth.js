/**
 * auth.js
 * SCASFLIX — Shared authentication & profile state
 * Loaded by: login.html, profile.html, pin.html, index.html
 */

// ─── Storage keys ─────────────────────────────────────────────────────────────
var USERS_KEY    = 'scasflix_users';
var SESSION_KEY  = 'scasflix_session';   // signed-in account object
var PROFILE_KEY  = 'scasflix_profile';   // active profile chosen this session
var PROFILES_KEY = 'scasflix_profiles';  // { [accountId]: [ profileObj, … ] }

var AVATAR_COLORS = ['#e50914', '#0071eb', '#2ecc71', '#f39c12'];

// ═══════════════════════════════════════════════════════════════════
//  ACCOUNT (USER) STORE
// ═══════════════════════════════════════════════════════════════════

function initUsers() {
  if (!sessionStorage.getItem(USERS_KEY)) {
    var seed = [
      { id: '699d5e4e854c9', name: 'Raymond Bien M. Ibarbia',
        email: 'ibarbiaraymond0@gmail.com', password: 'Demo@1234',
        createdAt: '2026-02-24 08:16:14' },
      { id: '699d5eb3e393f', name: 'Bryan Avila',
        email: 'bryanpaolo@gmail.com',      password: 'Demo@1234',
        createdAt: '2026-02-24 08:17:55' }
    ];
    sessionStorage.setItem(USERS_KEY, JSON.stringify(seed));
  }
}

function getUsers()        { return JSON.parse(sessionStorage.getItem(USERS_KEY) || '[]'); }
function saveUsers(list)   { sessionStorage.setItem(USERS_KEY, JSON.stringify(list)); }

function getCurrentUser()  {
  var r = sessionStorage.getItem(SESSION_KEY);
  return r ? JSON.parse(r) : null;
}
function setCurrentUser(u) {
  if (u) sessionStorage.setItem(SESSION_KEY, JSON.stringify(u));
  else   sessionStorage.removeItem(SESSION_KEY);
}

// ═══════════════════════════════════════════════════════════════════
//  PROFILE SLOTS
//  Each profile object:
//  { slot, name, color, pin: null | '4-digit-string', locked: bool }
// ═══════════════════════════════════════════════════════════════════

function _profileStore()       { return JSON.parse(sessionStorage.getItem(PROFILES_KEY) || '{}'); }
function _saveProfileStore(s)  { sessionStorage.setItem(PROFILES_KEY, JSON.stringify(s)); }

function getProfiles() {
  var acct = getCurrentUser();
  if (!acct) return [];
  var store = _profileStore();
  if (!store[acct.id]) {
    var base = acct.name.split(' ')[0];
    store[acct.id] = [
      { slot:1, name: base+' 1', color: AVATAR_COLORS[0], pin: null, locked: false },
      { slot:2, name: base+' 2', color: AVATAR_COLORS[1], pin: null, locked: false },
      { slot:3, name: base+' 3', color: AVATAR_COLORS[2], pin: null, locked: false },
      { slot:4, name: base+' 4', color: AVATAR_COLORS[3], pin: null, locked: false },
    ];
    _saveProfileStore(store);
  }
  return store[acct.id];
}

function saveProfiles(profiles) {
  var acct = getCurrentUser();
  if (!acct) return;
  var store = _profileStore();
  store[acct.id] = profiles;
  _saveProfileStore(store);
}

function getProfileBySlot(slot) {
  return getProfiles().find(function(p){ return p.slot === slot; }) || null;
}

// ── Rename ────────────────────────────────────────────────────────
function renameProfile(slot, newName) {
  newName = newName.trim();
  if (!newName)          return { ok:false, error:'Name cannot be empty.' };
  if (newName.length>30) return { ok:false, error:'Name must be 30 characters or fewer.' };
  var profiles = getProfiles();
  var t = profiles.find(function(p){ return p.slot===slot; });
  if (!t) return { ok:false, error:'Profile not found.' };
  t.name = newName;
  saveProfiles(profiles);
  // keep active profile in sync
  var active = getActiveProfile();
  if (active && active.slot===slot) { active.name=newName; setActiveProfile(active); }
  return { ok:true };
}

// ── PIN / Lock ────────────────────────────────────────────────────

/**
 * Set a 4-digit PIN on a profile.
 * Requires the current PIN to be supplied if one already exists (for changes).
 * @param {number} slot
 * @param {string} newPin       — must be exactly 4 digits
 * @param {string} currentPin   — required only when changing an existing PIN
 */
function setProfilePin(slot, newPin, currentPin) {
  if (!/^\d{4}$/.test(newPin)) return { ok:false, error:'PIN must be exactly 4 digits.' };
  var profiles = getProfiles();
  var t = profiles.find(function(p){ return p.slot===slot; });
  if (!t) return { ok:false, error:'Profile not found.' };
  // If a PIN already exists, verify the old one first
  if (t.pin !== null && t.pin !== currentPin) {
    return { ok:false, error:'Current PIN is incorrect.' };
  }
  t.pin    = newPin;
  t.locked = true;
  saveProfiles(profiles);
  return { ok:true };
}

/**
 * Remove the PIN from a profile.
 * Requires the correct current PIN.
 */
function removeProfilePin(slot, currentPin) {
  var profiles = getProfiles();
  var t = profiles.find(function(p){ return p.slot===slot; });
  if (!t) return { ok:false, error:'Profile not found.' };
  if (t.pin === null) return { ok:false, error:'This profile has no PIN set.' };
  if (t.pin !== currentPin) return { ok:false, error:'Incorrect PIN.' };
  t.pin    = null;
  t.locked = false;
  saveProfiles(profiles);
  return { ok:true };
}

/**
 * Verify a PIN attempt. Returns { ok } only; never exposes the stored PIN.
 */
function verifyProfilePin(slot, attempt) {
  var t = getProfileBySlot(slot);
  if (!t)        return { ok:false, error:'Profile not found.' };
  if (!t.locked) return { ok:true };                     // unlocked, pass through
  if (t.pin === attempt) return { ok:true };
  return { ok:false, error:'Incorrect PIN. Please try again.' };
}

// ── Active profile ────────────────────────────────────────────────
function getActiveProfile()    {
  var r = sessionStorage.getItem(PROFILE_KEY);
  return r ? JSON.parse(r) : null;
}
function setActiveProfile(p)   {
  if (p) sessionStorage.setItem(PROFILE_KEY, JSON.stringify(p));
  else   sessionStorage.removeItem(PROFILE_KEY);
}
function clearActiveProfile()  { sessionStorage.removeItem(PROFILE_KEY); }

// ═══════════════════════════════════════════════════════════════════
//  AUTH ACTIONS
// ═══════════════════════════════════════════════════════════════════

function authSignIn(email, password) {
  email = email.trim();
  if (!email || !password)    return { ok:false, error:'Email and password are required.' };
  if (!validateEmail(email))  return { ok:false, error:'Invalid email format.' };
  var u = getUsers().find(function(u){ return u.email.toLowerCase()===email.toLowerCase(); });
  if (!u || u.password!==password) return { ok:false, error:'Incorrect email or password.' };
  setCurrentUser(u);
  clearActiveProfile();
  return { ok:true, user:u };
}

function authSignUp(name, email, password, confirm, agreed) {
  name=name.trim(); email=email.trim();
  if (!name||!email||!password||!confirm) return { ok:false, error:'All fields are required.' };
  if (name.length<2)         return { ok:false, error:'Please enter a valid full name.' };
  if (!validateEmail(email)) return { ok:false, error:'Invalid email format.' };
  if (password.length<8)     return { ok:false, error:'Password must be at least 8 characters.' };
  if (password!==confirm)    return { ok:false, error:'Passwords do not match.' };
  if (!/[A-Z]/.test(password)) return { ok:false, error:'Password needs at least one uppercase letter.' };
  if (!/[0-9]/.test(password)) return { ok:false, error:'Password needs at least one number.' };
  if (!agreed)               return { ok:false, error:'You must agree to the Terms of Use.' };
  var users = getUsers();
  if (users.find(function(u){ return u.email.toLowerCase()===email.toLowerCase(); }))
    return { ok:false, error:'An account with that email already exists.' };
  var newUser = { id:Date.now().toString(16), name:name, email:email.toLowerCase(),
                  password:password, createdAt:new Date().toLocaleString() };
  users.push(newUser);
  saveUsers(users);
  return { ok:true, name:name };
}

function authSignOut() { setCurrentUser(null); clearActiveProfile(); }

// ═══════════════════════════════════════════════════════════════════
//  UTILITIES
// ═══════════════════════════════════════════════════════════════════

function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;')
                  .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function validateEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }

function getPasswordStrength(pw) {
  var score=0;
  if (pw.length>=8)            score++;
  if (/[A-Z]/.test(pw))       score++;
  if (/[0-9]/.test(pw))       score++;
  if (/[^A-Za-z0-9]/.test(pw))score++;
  var lvls=[
    {pct:'0%',  color:'#555',   text:''},
    {pct:'25%', color:'#e50914',text:'Weak'},
    {pct:'50%', color:'#f39c12',text:'Fair'},
    {pct:'75%', color:'#27ae60',text:'Good'},
    {pct:'100%',color:'#1abc9c',text:'Strong'},
  ];
  return pw.length===0 ? lvls[0] : lvls[score];
}

function validateContact(name,email,subject,message) {
  name=name.trim(); email=email.trim(); message=message.trim();
  if (!name||!email||!subject||!message) return {ok:false,error:'All fields are required.'};
  if (!validateEmail(email))             return {ok:false,error:'Invalid email format.'};
  if (name.length<2)                     return {ok:false,error:'Please enter a valid name.'};
  if (message.length<10)                 return {ok:false,error:'Message must be at least 10 characters.'};
  return {ok:true};
}

var _toastTimer;
function showToast(msg, type) {
  type = type||'success';
  var el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.className   = 'toast-alert '+type;
  clearTimeout(_toastTimer);
  _toastTimer = setTimeout(function(){ el.className='toast-alert hidden'; }, 4500);
}

// ─── Boot ─────────────────────────────────────────────────────────
initUsers();
