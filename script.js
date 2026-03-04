// ── My List: stored in sessionStorage as an array of movie objects ─────────────
var MY_LIST_KEY = 'scasflix_mylist';

function getMyList() {
  return JSON.parse(sessionStorage.getItem(MY_LIST_KEY) || '[]');
}

function saveMyList(list) {
  sessionStorage.setItem(MY_LIST_KEY, JSON.stringify(list));
}

// Returns true if a movie with the given title is already saved
function isInList(title) {
  return getMyList().some(function(item) { return item.title === title; });
}

function addToList(title, genre, match, img) {
  var list = getMyList();
  if (!isInList(title)) {
    list.push({ title: title, genre: genre, match: match, img: img });
    saveMyList(list);
  }
}

function removeFromList(title) {
  var list = getMyList().filter(function(item) { return item.title !== title; });
  saveMyList(list);
}

// Toggles a movie in/out of the list and updates the button's visual state
function toggleList(btn, title, genre, match, img) {
  if (isInList(title)) {
    removeFromList(title);
    btn.textContent = '+ Add to List';
    btn.style.background  = 'transparent';
    btn.style.borderColor = 'rgba(255,255,255,0.6)';
    btn.style.color       = '#fff';
    if (typeof showToast === 'function') showToast('"' + title + '" removed from My List.', 'info');
  } else {
    addToList(title, genre, match, img);
    btn.textContent = '✓ In My List';
    btn.style.background  = '#2ecc71';
    btn.style.borderColor = '#2ecc71';
    btn.style.color       = '#fff';
    if (typeof showToast === 'function') showToast('"' + title + '" added to My List!', 'success');
  }
}

// Reads data-* attributes from each button, restores saved state, wires click
function initListButtons() {
  var btns = document.querySelectorAll('.add-list-btn');
  btns.forEach(function(btn) {
    var title = btn.getAttribute('data-title');
    var genre = btn.getAttribute('data-genre');
    var match = btn.getAttribute('data-match');
    var img   = btn.getAttribute('data-img');

    if (isInList(title)) {
      btn.textContent = '✓ In My List';
      btn.style.background  = '#2ecc71';
      btn.style.borderColor = '#2ecc71';
      btn.style.color       = '#fff';
    }

    btn.addEventListener('click', function() {
      toggleList(btn, title, genre, match, img);
    });
  });
}

// ── Play / More Info buttons (hero slide 1) ────────────────────────────────────
var playBtn = document.getElementById('playBtn');
var infoBtn = document.getElementById('infoBtn');

if (playBtn) {
  playBtn.addEventListener('click', function() {
    alert('▶ Now Playing: Mobile Suit Gundam SEED Freedom\nEnjoy the show on SCASFLIX!');
  });
}

if (infoBtn) {
  infoBtn.addEventListener('click', function() {
    alert('ℹ️ More Info — Mobile Suit Gundam SEED Freedom\n\n📅 Year: 2024\n📺 Seasons: 2\n🎯 Match: 98%\n🎬 Genre: Mecha / Action / Sci-Fi\n\nIn the Cosmic Era, coordinators and naturals fight for the future of humanity.');
  });
}

// ── Search bar: fires on Enter key or button click ────────────────────────────
var searchInput = document.getElementById('navSearchInput');
var searchBtn   = document.getElementById('navSearchBtn');

function runSearch() {
  var query = searchInput ? searchInput.value.trim() : '';
  if (!query) {
    alert('Please enter a movie or show title to search.');
    return;
  }
  alert('Searching for "' + query + '" in SCASFLIX Database...');
  searchInput.value = '';
}

if (searchInput) {
  searchInput.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') runSearch();
  });
}

if (searchBtn) {
  searchBtn.addEventListener('click', runSearch);
}

document.addEventListener('DOMContentLoaded', initListButtons);
