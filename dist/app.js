"use strict";
document.addEventListener("contextmenu", (event) => event.preventDefault());
for (const image of document.images) image.draggable = false;
document.addEventListener("dragstart", (event) => {
  if (event.target instanceof HTMLImageElement) event.preventDefault();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "F12") event.preventDefault();
});
const config = window.WEDDING;
const $ = (s) => document.querySelector(s);
const bottomNav = $(".bottom-nav");
let heroViewportWidth = window.innerWidth;
let heroViewportHeight = parseFloat(document.documentElement.style.getPropertyValue("--hero-viewport-height")) || null;
let heroPhotoHeight = null;
function syncBottomNavHeight() {
  document.documentElement.style.setProperty(
    "--bottom-nav-height",
    `${bottomNav.getBoundingClientRect().height}px`,
  );
  syncHeroPhotoHeight();
}
new ResizeObserver(syncBottomNavHeight).observe(bottomNav, { box: "border-box" });
syncBottomNavHeight();
function syncHeroPhotoHeight() {
  const viewport = window.visualViewport;
  const viewportHeight = viewport?.height || window.innerHeight;
  if (heroViewportHeight === null || window.innerWidth !== heroViewportWidth) {
    heroViewportWidth = window.innerWidth;
    heroViewportHeight = viewportHeight;
  } else if (!viewport || viewport.scale === 1) {
    // Browser controls may appear after initial layout. Never grow the intro
    // when those controls retract as the reader starts scrolling.
    heroViewportHeight = Math.min(heroViewportHeight, viewportHeight);
  }
  const nextHeight = Math.max(0, heroViewportHeight - bottomNav.getBoundingClientRect().height);
  if (nextHeight !== heroPhotoHeight) {
    heroPhotoHeight = nextHeight;
    document.documentElement.style.setProperty("--hero-photo-height", `${nextHeight}px`);
  }
  const lightbox = $("#lightbox");
  if (lightbox.open) {
    const lockedHeight = Math.min(Number(lightbox.dataset.viewportHeight) || viewportHeight, viewportHeight);
    lightbox.dataset.viewportHeight = lockedHeight;
    document.documentElement.style.setProperty("--lightbox-height", `${lockedHeight}px`);
    document.documentElement.style.setProperty("--lightbox-top", `${(viewport?.offsetTop || 0) + (viewportHeight - lockedHeight) / 2}px`);
  }
}
window.addEventListener("resize", syncHeroPhotoHeight);
window.addEventListener("pageshow", syncHeroPhotoHeight);
window.visualViewport?.addEventListener("resize", syncHeroPhotoHeight);
window.visualViewport?.addEventListener("scroll", syncHeroPhotoHeight);
let toastTimer;
function toast(message) {
  $("#toast").textContent = message;
  $("#toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 3000);
}
async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast("복사되었습니다.");
  } catch {
    const field = document.createElement("textarea");
    field.value = text;
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.append(field);
    field.select();
    const ok = document.execCommand("copy");
    field.remove();
    toast(
      ok ? "복사되었습니다." : "복사하지 못했습니다. 길게 눌러 복사해 주세요.",
    );
  }
}
const desktop = matchMedia("(min-width:768px)");
function restrict() {
  if (desktop.matches) {
    document.querySelectorAll("dialog[open]").forEach((d) => d.close());
    $("#desktop-dialog").showModal();
  } else if ($("#desktop-dialog").open) $("#desktop-dialog").close();
}
restrict();
desktop.addEventListener("change", restrict);
$("#desktop-confirm").onclick = () => $("#desktop-dialog").close();
$("#desktop-dialog").addEventListener("cancel", (e) => e.preventDefault());
// February 2027 begins on Monday, with 28 days.
$("#calendar-days").append(document.createElement("span"));
for (let day = 1; day <= 28; day++) {
  const cell = document.createElement("span");
  cell.textContent = day;
  if (day % 7 === 0) cell.classList.add("sunday");
  if (day === 13) {
    cell.classList.add("wedding");
    cell.setAttribute("aria-label", "2월 13일 토요일, 결혼식 오후 5:00");
    const time = document.createElement("small");
    time.className = "wedding-time";
    time.textContent = "오후 5:00";
    cell.append(time);
  }
  $("#calendar-days").append(cell);
}
const weddingTime = new Date("2027-02-13T17:00:00+09:00").getTime();
function countdown() {
  const diff = weddingTime - Date.now();
  const t = Math.max(0, Math.floor(diff / 1000));
  const values = [
    Math.floor(t / 86400),
    Math.floor(t / 3600) % 24,
    Math.floor(t / 60) % 60,
    t % 60,
  ];
  $("#dday").textContent =
    diff > 0 ? `${Math.ceil(diff / 86400000)}일` : "오늘부터 함께";
  $("#countdown").innerHTML = values
    .map(
      (n, i) =>
        `${i ? "<i>:</i>" : ""}<div><strong>${String(n).padStart(2, "0")}</strong><small>${["DAYS", "HOURS", "MIN", "SEC"][i]}</small></div>`,
    )
    .join("");
  if (diff <= 0)
    $("#countdown").setAttribute("aria-label", "예식이 시작되었습니다");
}
countdown();
setInterval(countdown, 1000);
$("#calendar-save").onclick = () => {
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Yunseok Joeun//Wedding//KO",
    "BEGIN:VEVENT",
    "UID:yunseok-joeun-20270213@wedding",
    "DTSTAMP:20261028T000000Z",
    "DTSTART:20270213T080000Z",
    "DTEND:20270213T100000Z",
    "SUMMARY:최윤석 ♥ 김조은 결혼식",
    "LOCATION:더채플앳 대치 1F 서울특별시 강남구 영동대로 318",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(
    new Blob([ics], { type: "text/calendar;charset=utf-8" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "윤석과조은-결혼식.ics";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const music = $("#wedding-music");
const musicToggle = $("#music-toggle");
const musicTrack = $(".music-track-scroll");
const musicTrackObserver = new IntersectionObserver((entries) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  musicTrack.classList.add("is-started");
  musicTrackObserver.disconnect();
});
musicTrackObserver.observe($(".music-track"));
function updateMusicButton() {
  const playing = !music.paused && !music.ended;
  musicToggle.setAttribute("aria-pressed", String(playing));
  musicToggle.setAttribute("aria-label", playing ? "배경 음악 일시정지" : "배경 음악 재생");
}
function playMusic() {
  music.play().catch(() => {
    updateMusicButton();
    toast("음악을 재생하지 못했어요. 재생 버튼을 다시 눌러 주세요.");
  });
}
musicToggle.onclick = () => {
  if (music.paused) playMusic();
  else music.pause();
};
for (const event of ["play", "playing", "pause", "ended", "error"]) {
  music.addEventListener(event, updateMusicButton);
}
const galleryPhotos = config.photos.slice(0, 20);
const photoCache = new Map();
let activePhoto = 0,
  displayedPhoto = null,
  photoRequest = 0,
  galleryOpening = false,
  swipeStart = null;
function preparePhoto(source) {
  const url = new URL(source, document.baseURI).href;
  if (photoCache.has(url)) {
    const cached = photoCache.get(url);
    photoCache.delete(url);
    photoCache.set(url, cached);
    return cached;
  }
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  const ready = image.decode().then(() => image).catch((error) => {
    if (photoCache.get(url) === ready) photoCache.delete(url);
    throw error;
  });
  photoCache.set(url, ready);
  while (photoCache.size > 6) photoCache.delete(photoCache.keys().next().value);
  return ready;
}
function prefetchPhotos(index) {
  for (const offset of [1, 2, -1]) {
    const next = (index + offset + galleryPhotos.length) % galleryPhotos.length;
    preparePhoto(galleryPhotos[next]).catch(() => {});
  }
}
function setPhotoSurface(element, source, label) {
  const url = new URL(source, document.baseURI).href;
  element.style.backgroundImage = `url(${JSON.stringify(url)})`;
  if (label) element.setAttribute("aria-label", label);
}
async function renderPhoto() {
  const request = ++photoRequest;
  const index = activePhoto;
  const wasOpen = $("#lightbox").open;
  $(".lightbox-stage").setAttribute("aria-busy", "true");
  try {
    const image = await preparePhoto(galleryPhotos[index]);
    if (request !== photoRequest || (wasOpen && !$("#lightbox").open)) return false;
    setPhotoSurface($("#large-photo"), image.src, `웨딩앨범 사진 ${index + 1}`);
    displayedPhoto = index;
    $("#photo-index span").textContent = `${index + 1} / ${galleryPhotos.length}`;
    prefetchPhotos(index);
    return true;
  } catch {
    if (request === photoRequest && (!wasOpen || $("#lightbox").open)) {
      if (displayedPhoto !== null) activePhoto = displayedPhoto;
      toast("사진을 불러오지 못했어요. 다시 넘겨 주세요.");
    }
    return false;
  } finally {
    if (request === photoRequest) $(".lightbox-stage").removeAttribute("aria-busy");
  }
}
function move(delta) {
  activePhoto =
    (activePhoto + delta + galleryPhotos.length) % galleryPhotos.length;
  renderPhoto();
}
setPhotoSurface($("#gallery-cover-image"), galleryPhotos[11]);
setPhotoSurface($("#gallery-record-image"), galleryPhotos[11]);
const galleryPreloadObserver = new IntersectionObserver((entries) => {
  if (!entries.some((entry) => entry.isIntersecting)) return;
  preparePhoto(galleryPhotos[0]).catch(() => {});
  galleryPreloadObserver.disconnect();
}, { rootMargin: "300px" });
galleryPreloadObserver.observe($("#gallery-cover"));
$("#gallery-cover").onclick = async () => {
  if (galleryOpening || $("#lightbox").open) return;
  galleryOpening = true;
  $("#gallery-cover").setAttribute("aria-busy", "true");
  if (music.paused) playMusic();
  try {
    activePhoto = 0;
    if (!(await renderPhoto()) || desktop.matches) return;
    $("#lightbox").showModal();
    $("#lightbox").dataset.viewportHeight = window.visualViewport?.height || window.innerHeight;
    syncHeroPhotoHeight();
  } finally {
    galleryOpening = false;
    $("#gallery-cover").removeAttribute("aria-busy");
  }
};
$(".lightbox-stage").addEventListener(
  "touchstart",
  (e) => {
    swipeStart = {
      x: e.changedTouches[0].clientX,
      y: e.changedTouches[0].clientY,
    };
  },
  { passive: true },
);
$(".lightbox-stage").addEventListener(
  "touchend",
  (e) => {
    if (!swipeStart) return;
    const dx = e.changedTouches[0].clientX - swipeStart.x,
      dy = e.changedTouches[0].clientY - swipeStart.y;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? -1 : 1);
    swipeStart = null;
  },
  { passive: true },
);
for (const dialog of document.querySelectorAll("dialog")) {
  dialog
    .querySelector(".close")
    ?.addEventListener("click", () => dialog.close());
  dialog.addEventListener("close", () => {
    if (dialog.id === "lightbox") {
      delete dialog.dataset.viewportHeight;
      photoRequest++;
      swipeStart = null;
      $(".lightbox-stage").removeAttribute("aria-busy");
    }
    document.body.style.overflow = document.querySelector("dialog[open]")
      ? "hidden"
      : "";
  });
}
const observer = new MutationObserver(
  () =>
    (document.body.style.overflow = document.querySelector("dialog[open]")
      ? "hidden"
      : ""),
);
document
  .querySelectorAll("dialog")
  .forEach((d) =>
    observer.observe(d, { attributes: true, attributeFilter: ["open"] }),
  );
for (const side of ["groom", "bride"]) {
  const detail = document.createElement("details");
  const summary = document.createElement("summary");
  summary.textContent =
    side === "groom" ? "신랑측 계좌번호" : "신부측 계좌번호";
  detail.append(summary);
  for (const person of config.people.filter((p) => p.side === side)) {
    const row = document.createElement("div");
    row.className = "account-row";
    const label = document.createElement("div");
    label.append(`${person.role} ${person.name}`);
    row.append(label);
    if (person.bank && person.account) {
      const small = document.createElement("small");
      small.textContent = `${person.bank} ${person.account}`;
      label.append(small);
      const button = document.createElement("button");
      button.textContent = "복사";
      button.setAttribute("aria-label", `${person.name} 계좌번호 복사`);
      button.onclick = () =>
        copy(`${person.bank} ${person.account} ${person.name}`);
      row.append(button);
    }
    detail.append(row);
  }
  $("#accounts").append(detail);
}
function createContactRow(p) {
  const row = document.createElement("div");
  row.className = "contact-row";
  const label = document.createElement("span");
  const role = document.createElement("small");
  role.textContent = p.role.includes("신")
    ? p.role
    : `${p.side === "groom" ? "신랑" : "신부"} ${p.role}`;
  label.append(role, ` ${p.name}`);
  row.append(label);
  if (p.role !== "신부" || !p.phone) return row;

  const actions = document.createElement("div");
  actions.className = "contact-actions";
  const phoneIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 2 .7 2.9a2 2 0 0 1-.5 2.1L8 10a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.9.6 2.9.7a2 2 0 0 1 1.7 2z" /></svg>';
  const messageIcon = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></svg>';
  for (const [scheme, actionLabel, icon] of [
    ["tel", "전화하기", phoneIcon],
    ["sms", "문자 보내기", messageIcon],
  ]) {
    const link = document.createElement("a");
    link.href = `${scheme}:${p.phone}`;
    link.setAttribute("aria-label", `${p.name}에게 ${actionLabel}`);
    link.title = actionLabel;
    link.innerHTML = icon;
    actions.append(link);
  }
  row.append(actions);
  return row;
}
for (const [side, title, role] of [
  ["groom", "신랑 혼주", "신랑"],
  ["bride", "신부 혼주", "신부"],
]) {
  if (side === "bride") {
    const divider = document.createElement("div");
    divider.className = "contact-divider";
    divider.setAttribute("aria-hidden", "true");
    divider.textContent = "♡";
    $("#contacts").append(divider);
  }
  const people = config.people.filter((person) => person.side === side);
  const couple = people.find((person) => person.role === role);
  if (couple) $("#contacts").append(createContactRow(couple));
  const parents = people.filter((person) => person.role === "아버지" || person.role === "어머니");
  if (parents.length) {
    const group = document.createElement("details");
    group.className = "contact-group";
    const summary = document.createElement("summary");
    summary.textContent = title;
    group.append(summary, ...parents.map(createContactRow));
    $("#contacts").append(group);
  }
}
$("#contact-open").onclick = () => $("#contact-dialog").showModal();
$("#copy-address").onclick = () => copy(config.venue.address);
function kakaoReady() {
  if (!config.kakaoKey || config.kakaoKey.startsWith("YOUR_")) return false;
  if (!window.Kakao) return false;
  if (!Kakao.isInitialized()) Kakao.init(config.kakaoKey);
  return true;
}
if (config.kakaoKey && !config.kakaoKey.startsWith("YOUR_")) {
  const script = document.createElement("script");
  script.src = "https://t1.kakaocdn.net/kakao_js_sdk/2.8.4/kakao.min.js";
  document.head.append(script);
}
$("#kakao-share").onclick = async () => {
  const url = "https://invitation-joeun.vercel.app/";
  if (kakaoReady()) {
    try {
      Kakao.Share.sendDefault({
        objectType: "feed",
        content: {
          title: "최윤석 ♥ 김조은 결혼합니다",
          description: "2027년 2월 13일 토요일 오후 5시 · 더채플앳 대치 1F",
          imageUrl: new URL(config.photos[19], url).href,
          imageWidth: 1054,
          imageHeight: 1600,
          link: { mobileWebUrl: url, webUrl: url },
        },
        buttons: [
          { title: "청첩장 보기", link: { mobileWebUrl: url, webUrl: url } },
          { title: "위치 보기", link: { mobileWebUrl: `${url}naver-map`, webUrl: `${url}naver-map` } },
        ],
      });
      return;
    } catch {
      toast("카카오 공유 설정을 확인해 주세요.");
    }
  }
  if (navigator.share) {
    try {
      await navigator.share({
        title: "윤석과 조은의 결혼식",
        text: "2027. 02. 13. 오후 5시 · 더채플앳 대치 1F",
        url,
      });
    } catch (e) {
      if (e.name !== "AbortError") copy(url);
    }
  } else {
    await copy(url);
    toast("링크를 복사했어요. 카카오톡에 붙여넣어 주세요.");
  }
};
$("#naver").onclick = () => {
  const { lat, lng, name, address } = config.venue;
  location.href =
    lat && lng
      ? `nmap://navigation?dlat=${lat}&dlng=${lng}&dname=${encodeURIComponent(name)}&appname=${encodeURIComponent(location.origin)}`
      : `nmap://search?query=${encodeURIComponent(address + " " + name)}&appname=${encodeURIComponent(location.origin)}`;
  toast("앱이 열리지 않으면 위 약도의 지도 링크를 이용해 주세요.");
};
$("#kakao-navi").onclick = () => {
  const { lat, lng, name, address } = config.venue;
  if (kakaoReady() && lat && lng) {
    Kakao.Navi.start({ name, x: lng, y: lat, coordType: "wgs84" });
  } else {
    window.open(
      "https://map.kakao.com/link/search/" +
        encodeURIComponent(address + " " + name),
      "_blank",
      "noopener",
    );
  }
};
