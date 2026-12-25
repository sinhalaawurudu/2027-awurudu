const WHATSAPP = "94772937772";
const PRIZES = [40000, 50000, 40000, 50000];
const KEY = "avurudu2027";
const $ = id => document.getElementById(id);

let state = {phone:"", done:0, prize:null, page:1};
try { Object.assign(state, JSON.parse(localStorage.getItem(KEY))); } catch(e){}
if (state.prize && ![40000, 50000].includes(state.prize)) { state.prize = null; if (state.page > 3) state.page = 3; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch(e){} };

const fmt = n => n.toLocaleString("en-US") + " " + PRIZE_WORD;

function show(n){
  state.page = n; save();
  for (let i=1;i<=5;i++) $("s"+i).hidden = i !== n;
  document.querySelectorAll(".prize").forEach(e => e.textContent = state.prize ? fmt(state.prize) : "");
  $("myphone").textContent = state.phone;
  if (n === 2) renderSteps();
  if (n === 4) confetti();
  scrollTo(0,0);
}

$("go1").onclick = () => {
  const p = $("phone").value.replace(/[\s-]/g,"");
  if (!/^(?:0|\+?94)7[0-8]\d{7}$/.test(p)) {
    $("err").textContent = "වලංගු ජංගම අංකයක් ඇතුළත් කරන්න. උදා: 0771234567";
    return;
  }
  $("err").textContent = "";
  state.phone = p; show(2);
};

const link = () => location.origin + location.pathname;
const thumbs = [], seen = [];
const pick = a => a[Math.floor(Math.random() * a.length)];
let photo = null, caption = pick(CAPTIONS), used = [];
// photos folder එකේ ඇති ඕනෑම නමක photo සොයාගනී (GitHub API)
const owner = location.hostname.split(".")[0], repo = location.pathname.split("/")[1];
const photos = fetch(`https://api.github.com/repos/${owner}/${repo}/contents/photos`)
  .then(r => r.ok ? r.json() : Promise.reject())
  .then(list => {
    const found = list.filter(f => /\.(jpe?g|png|webp)$/i.test(f.name)).map(f => "photos/" + encodeURIComponent(f.name));
    try { localStorage.setItem(KEY + "photos", JSON.stringify(found)); } catch(e){}
    return found;
  })
  .catch(() => { try { return JSON.parse(localStorage.getItem(KEY + "photos")) || []; } catch(e){ return []; } });
// Button එක එබීමට පෙර ඊළඟ photo එක සූදානම් කරයි
async function prepare(){
  caption = pick(CAPTIONS);
  const all = await photos;
  if (!all.length) return;
  const fresh = all.filter(u => !used.includes(u));
  const url = pick(fresh.length ? fresh : all);
  try {
    const r = await fetch(url);
    if (!r.ok) return;
    const blob = await r.blob();
    const ext = blob.type.split("/")[1] || "jpeg";
    photo = new File([blob], "avurudu." + ext.replace("jpeg","jpg"), {type: blob.type || "image/jpeg"});
    used.push(url);
  } catch(e){}
}
prepare();
function renderSteps(){
  const names = ["පළමු","දෙවන","තෙවන"];
  const up = state.up || 0;
  const list = $("steps");
  list.innerHTML = "";
  names.forEach((name,i) => {
    const li = list.appendChild(document.createElement("li"));
    li.className = "step" + (i < up ? " ok" : i > up ? " lock" : "");
    const b = li.appendChild(document.createElement("button"));
    b.className = "wa";
    b.textContent = name + " Group එකට Share කරන්න";
    b.disabled = i !== up;
    b.onclick = () => {
      const text = caption + "\n" + link();
      const done = () => { state.opened = i; save(); renderSteps(); prepare(); };
      const fallback = () => { done(); location.href = "whatsapp://send?text=" + encodeURIComponent(text); };
      if (photo && navigator.canShare && navigator.canShare({files:[photo]})) {
        navigator.clipboard?.writeText(text).catch(() => {});
        navigator.share({files:[photo], text}).then(done).catch(e => { if (e.name !== "AbortError") fallback(); });
      } else fallback();
    };
    if (i < up) {
      const d = li.appendChild(document.createElement("div"));
      d.className = "drop done";
      if (thumbs[i]) d.appendChild(document.createElement("img")).src = thumbs[i];
      d.append("✅ " + name + " Screenshot එක එක් කළා");
    } else if (i === up && state.opened === i) {
      const d = li.appendChild(document.createElement("label"));
      d.className = "drop";
      d.innerHTML = "<span>📷</span>Screenshot එක තෝරන්න<input type='file' accept='image/*'>";
      const input = d.querySelector("input");
      input.onchange = () => {
        const f = input.files[0];
        if (!f) return;
        if (seen.includes(f.name + f.size)) { alert("වෙනස් Screenshot එකක් තෝරන්න."); input.value = ""; return; }
        seen.push(f.name + f.size);
        thumbs[i] = URL.createObjectURL(f);
        state.up = i + 1; state.opened = null; save(); renderSteps();
      };
    }
  });
  $("bar").value = up;
  $("go2").disabled = up < 3;
}
$("go2").onclick = () => show(state.prize ? 4 : 3);

PRIZES.forEach((v,i) => {
  const s = $("wheel").appendChild(document.createElement("span"));
  s.textContent = v.toLocaleString("en-US");
  s.style.transform = `rotate(${i*90+45}deg)`;
});

let audio;
function beep(freq, when){
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + when;
  o.frequency.value = freq;
  g.gain.setValueAtTime(.12, t);
  g.gain.exponentialRampToValueAtTime(.001, t + .08);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + .09);
}

$("spin").onclick = () => {
  if (state.prize) return show(4);
  $("spin").disabled = true;
  try { audio = new (window.AudioContext || window.webkitAudioContext)(); } catch(e){}
  const r = new Uint32Array(1);
  crypto.getRandomValues(r);
  const i = r[0] % 4;            // 2^32, 4 න් බෙදේ: පක්ෂග්‍රාහී නොවේ
  state.prize = PRIZES[i]; save();
  $("wheel").style.transform = `rotate(${360*7 - (i*90+45)}deg)`;
  for (let k=0;k<30;k++) beep(700, 4.6 * (k/30) ** 2);
  setTimeout(() => { [523,659,784].forEach((f,k) => beep(f,k*.12)); setTimeout(() => show(4), 700); }, 5100);
};

$("go4").onclick = () => show(5);

$("claim").onclick = () => {
  const msg = `අවුරුදු ${PRIZE_WORD} ඉල්ලීම\nඅංකය: ${state.phone}\nප්‍රතිඵලය: ${fmt(state.prize)}`;
  open(`https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`, "_blank", "noopener");
};

function piece(cls){
  const e = $("fx").appendChild(document.createElement("i"));
  e.className = cls;
  e.style.left = Math.random()*100 + "vw";
  return e;
}
["🌺","🌼","🪘","🌸","✨","🌺","🌼","🪘"].forEach(c => {
  const e = piece("");
  e.textContent = c;
  e.style.animationDuration = 9 + Math.random()*8 + "s";
  e.style.animationDelay = -Math.random()*12 + "s";
});
function confetti(){
  for (let k=0;k<70;k++){
    const e = piece("c");
    e.style.background = ["#ffc93c","#f47b20","#12704a","#fff","#d81b60"][k%5];
    e.style.animationDuration = 2 + Math.random()*3 + "s";
    setTimeout(() => e.remove(), 5000);
  }
}

// නැවත පැමිණෙන විට නතර වූ තැනින් ආරම්භ කරන්න
let start = state.phone ? state.page : 1;
if (state.prize && start === 3) start = 4;
if (state.prize) $("wheel").style.transform = `rotate(${-(PRIZES.indexOf(state.prize)*90+45)}deg)`;
show(start);

// පිටුවේ ඇති "ටෝකන්" වචන settings.js හි වචනයට මාරු කරයි
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
while (walker.nextNode()) {
  const n = walker.currentNode;
  if (n.parentNode.tagName !== "SCRIPT") n.nodeValue = n.nodeValue.replaceAll("ටෝකන්", PRIZE_WORD);
}
document.title = document.title.replaceAll("ටෝකන්", PRIZE_WORD);
