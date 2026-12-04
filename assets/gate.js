/*
  공압 슬리브 충전 계산기
  제작자 : 닥터서플라이 연구소 김준래 팀장
  Copyright (c) 2026 닥터서플라이 연구소 김준래 팀장. All rights reserved.
  이 파일과 계산 방식의 저작권은 제작자에게 있습니다.
  제작자의 허락 없이 복제, 수정, 배포, 상업적 이용을 할 수 없습니다.
*/
(() => {
  const LOCK = '10843104c08380ef359a2fca.dat', SK = 'sleeve_k';
  const f = document.getElementById('gate'), inp = document.getElementById('pw'), err = document.getElementById('err'), btn = f.querySelector('button.pri'), eye = document.getElementById('eye');
  eye.addEventListener('click', () => {
    const show = inp.type === 'password';
    inp.type = show ? 'text' : 'password';
    eye.classList.toggle('on', show);
    eye.setAttribute('aria-pressed', String(show));
    eye.setAttribute('aria-label', show ? '패스워드 숨기기' : '패스워드 표시');
    inp.focus();
  });
  const ub = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const bu = b => btoa(String.fromCharCode(...new Uint8Array(b)));
  let lock;
  const getLock = async () => lock || (lock = await (await fetch(LOCK, { cache: 'no-store' })).json());
  const open = async key => {
    const L = await getLock();
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub(L.iv) }, key, ub(L.ct));
    const { body, js } = JSON.parse(new TextDecoder().decode(pt));
    f.parentNode.remove();
    document.body.insertAdjacentHTML('beforeend', body);
    const sc = document.createElement('script'); sc.textContent = js; document.body.appendChild(sc);
  };
  const derive = async pw => {
    const L = await getLock();
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: ub(L.salt), iterations: L.iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, true, ['decrypt']);
  };
  const saved = sessionStorage.getItem(SK);
  if (saved) crypto.subtle.importKey('raw', ub(saved), 'AES-GCM', false, ['decrypt']).then(open).catch(() => { sessionStorage.removeItem(SK); f.hidden = false; inp.focus(); });
  else { f.hidden = false; inp.focus(); }
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (!inp.value) return;
    btn.disabled = true; err.textContent = '';
    try {
      const key = await derive(inp.value);
      await open(key);
      sessionStorage.setItem(SK, bu(await crypto.subtle.exportKey('raw', key)));
    } catch (x) {
      err.textContent = '패스워드가 올바르지 않습니다.';
      btn.disabled = false; inp.select();
    }
  });
})();
