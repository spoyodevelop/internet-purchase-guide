'use strict';

// ── 연습용 상품과 쇼핑몰 (이름·주소는 본인 것을 직접 넣는다) ──────
const PRICE = '29,900원';
const MEMOS = ['문 앞에 놓아주세요', '경비실에 맡겨주세요', '배송 전에 전화해주세요'];
const BANKS = ['하나은행', 'KB국민은행', '신한은행', '우리은행', 'NH농협은행', 'IBK기업은행', '카카오뱅크', '토스뱅크', '케이뱅크', '우체국',
  '새마을금고', '신협', '수협은행', 'SC제일은행', '한국씨티은행', 'KDB산업은행', 'iM뱅크', '부산은행', '경남은행', '광주은행', '전북은행', '제주은행'];
const ROUNDS = {
  1: { shop: '첫걸음 홈쇼핑', holder: '첫걸음 홈쇼핑', wait: '입금 대기중', paid: '결제 완료', desc: '여기서 시작해요' },
  2: { shop: '나란히 쇼핑', holder: '나란히 쇼핑', wait: '입금 대기중', paid: '결제 완료', desc: '칸이 조금 많아졌어요. 그래도 순서는 같아요' },
  3: { shop: '온마음 라이브', holder: '온마음커머스', wait: '주문접수', paid: '결제완료', desc: '진짜 앱처럼 할인 광고가 함께 나와요' },
};

// 실제 계좌처럼 보이지만, 누군가의 진짜 계좌와 겹치지 않도록 일부러 17자리로 길게 만들었다.
// 줄이거나 실제 자릿수에 맞추지 말 것.
const ACCOUNTS = { 1: '620-910284-7315-6042', 2: '27403851690274183', 3: '85160472933085716' };
const two = n => String(n).padStart(2, '0');
const orderNo = () => {
  const d = S.at || new Date(), p = [d.getFullYear(), two(d.getMonth() + 1), two(d.getDate())];
  return S.round === 3 ? `${p.join('-')}-072534` : `${p.join('')}-${{ 1: '0048217', 2: '0361905' }[S.round]}`;
};
// 실제 앱처럼 주문한 때부터 사흘 뒤까지
const deadline = () => {
  const d = new Date(S.at); d.setDate(d.getDate() + 3);
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}(${'일월화수목금토'[d.getDay()]}) ${two(d.getHours())}:${two(d.getMinutes())}`;
};

// ── 상태 ───────────────────────────────────────────
const app = document.getElementById('app');
const dlg = document.getElementById('dlg');
let S = { screen: 'home', round: 0, d: {}, pos: {}, bad: {} };
let run = null;
let member = ''; // 실제 앱은 주문자 이름이 미리 채워져 있다. 화면을 닫으면 사라진다.

const esc = (v = '') => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const filled = k => !!(S.d[k] || '').trim();

// ── 기록: 입력한 내용은 남기지 않고, 막힌 곳과 횟수만 이 기기에 저장 ──
function readRuns() {
  try { return JSON.parse(localStorage.getItem('runs')) || []; } catch { return []; }
}
function saveRun() {
  if (!run) return;
  try {
    localStorage.setItem('runs', JSON.stringify([...readRuns().filter(r => r.start !== run.start), run].slice(-30)));
  } catch { /* 저장이 막혀 있어도 연습은 계속된다 */ }
}
function count(kind, key) {
  if (!run) return;
  run[kind][key] = (run[kind][key] || 0) + 1;
  saveRun();
}

// ── 단계: 안내, 오류, 힌트가 모두 이 목록 하나를 쓴다 ──────────
const STEPS = {
  saved: { name: '배송지', ok: () => S.d.saved, msg: () => `받을 주소가 아직 없어요. ‘${S.round === 1 ? '배송지 변경' : '변경'}’을 누르면 주소를 넣을 수 있어요.` },
  orderer: { name: '주문자', ok: () => filled('orderer'), msg: () => '주문자 이름이 비어 있어요. 본인 이름을 적어주세요.' },
  name: { name: '받는 분', ok: () => filled('name'), msg: () => '받는 분 이름이 비어 있어요. 본인 이름을 적어주세요.' },
  phone: { name: '휴대폰 번호', ok: () => filled('phone'), msg: () => '휴대폰 번호가 비어 있어요. 본인 번호를 적어주세요.' },
  road: { name: '주소 찾기', ok: () => filled('road'), msg: () => '‘우편번호’를 눌러 우리 집 주소를 찾아주세요.' },
  detail: { name: '상세주소', ok: () => filled('detail'), msg: () => '상세주소가 비어 있어요. 몇 동 몇 호인지 적어주세요. 단독주택이면 ‘1층’처럼 적어도 돼요.' },
  memo: { name: '배송 메시지', ok: () => filled('memo'), msg: () => '배송 메시지를 눌러 하나만 골라주세요. 아무거나 괜찮아요.' },
  pay: { name: '결제수단', ok: () => S.d.pay === 'bank', msg: () => S.d.pay ? '지금은 다른 결제 방법이 선택돼 있어요. ‘무통장입금’을 눌러주세요.' : '결제수단에서 ‘무통장입금’을 눌러주세요.' },
  bank: { name: '입금은행', ok: () => filled('bank'), msg: () => '입금할 은행이 비어 있어요. 평소 쓰시는 은행을 골라주세요.' },
  sender: { name: '입금자명', ok: () => filled('sender'), msg: () => '입금자명이 비어 있어요. 돈을 보내는 사람 이름, 본인 이름을 적어주세요.' },
  agree: { name: '구매 동의', ok: () => S.d.agree, msg: () => '맨 아래 주문 동의 네모 칸을 눌러주세요.' },
};
const FLOW = {
  1: { order: ['saved', 'memo', 'pay', 'bank', 'sender', 'agree'], addr: ['name', 'phone', 'road', 'detail'] },
  2: { order: ['orderer', 'name', 'road', 'detail', 'phone', 'memo', 'pay', 'bank', 'sender', 'agree'] },
  3: { order: ['saved', 'pay', 'bank', 'sender'], addr: ['name', 'phone', 'road', 'detail', 'memo'] },
};
// 결제하기나 저장을 눌렀을 때 비어 있던 칸만 표시한다. 채우면 바로 사라진다.
const isBad = k => !!S.bad[S.screen]?.includes(k) && !STEPS[k].ok();
const nextStep = () => (FLOW[S.round]?.[S.screen] || []).find(k => !STEPS[k].ok());

// ── 화면 조각 ─────────────────────────────────────────
const field = (k, label, inner, tag = 'label') => `
  <div class="field ${isBad(k) ? 'bad' : ''}" data-field="${k}">
    ${label ? (tag === 'label' ? `<label for="${k}">${label}</label>` : `<span class="lab">${label}</span>`) : ''}
    ${inner}<p class="err" role="alert">${isBad(k) ? STEPS[k].msg() : ''}</p>
  </div>`;
const text = (k, ph, type = 'text') => `<input id="${k}" data-f="${k}" type="${type}" value="${esc(S.d[k])}" placeholder="${ph}" autocomplete="off">`;
const pick = (k, ph) => `<button type="button" class="pick" id="${k}" data-act="open" data-k="${k}">${esc(S.d[k] || ph)}</button>`;
const radio = (v, label, extra = '') => `<label class="radio" ${v === 'bank' ? 'data-step="pay"' : ''}><input type="radio" id="pay-${v}" name="pay" value="${v}" ${S.d.pay === v ? 'checked' : ''}><span>${label} ${extra}</span></label>`;
const opt = (k, label, type = 'checkbox', v = '') => `<label class="opt"><input type="${type}" data-o="${k}" ${type === 'radio' ? `name="${k}" value="${v}" ${S.d[k] === v ? 'checked' : ''}` : S.d[k] ? 'checked' : ''}><span>${label}</span></label>`;
const line = (a, b) => `<div class="row"><span>${a}</span><span>${b}</span></div>`;
const req = '<i class="req">*</i>';
const THUMB = '<svg class="thumb" viewBox="0 0 72 72" aria-hidden="true"><rect width="72" height="72" fill="#efe9dc"/><path d="M12 20l40-6 8 40-40 7z" fill="#0f2119"/><path d="M15 24l38-5M17 32l38-5M18 40l38-5M20 48l38-5" stroke="#2c4a3a" stroke-width="2"/><rect x="24" y="27" width="24" height="17" rx="2" fill="#c8352b"/><text x="36" y="40" font-size="13" font-weight="700" fill="#fff" text-anchor="middle">김</text></svg>';
const product = (price, tag = '') => `<div class="product">${THUMB}<div><p>${tag}지주식 곱창돌김 100매(10매X10봉)</p>${price}</div></div>`;
const bankFields = () => S.d.pay === 'bank'
  ? field('bank', '입금은행', pick('bank', '은행을 선택하세요'), 'span') + field('sender', '입금자명', text('sender', '돈을 보내는 사람 이름')) : '';
const agree = label => field('agree', '', `<label class="opt"><input type="checkbox" id="agree" ${S.d.agree ? 'checked' : ''}><span>${label}</span></label>`);
const head = t => `<header class="shop-head"><button data-act="back" aria-label="뒤로 가기">←</button><h1 tabindex="-1">${t}</h1></header>`;
const X = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M4 4l16 16M20 4L4 20" stroke="currentColor" stroke-width="2"/></svg>';
// 실제 앱처럼 주문서 위로 올라오는 창. 뒤의 주문서는 누를 수 없다.
const sheet = (title, body, foot) => `${bar()}<div inert>${ORDER[S.round]()}</div>
  <div class="shade"><section class="sheet" role="dialog" aria-label="${title}">
    <header><h1 tabindex="-1">${title}</h1><button data-act="back" aria-label="닫기">${X}</button></header>
    <div class="sheet-body">${body}</div><footer>${foot}</footer></section></div>`;
const root = () => app.querySelector('.sheet') || app;
const cta = (act, label, before = '') => `<div class="cta">${before}<button class="primary" data-act="${act}">${label}</button></div>`;
const addrFields = () =>
  field('name', `받으시는 분 ${req}`, text('name', '받으시는 분 이름을 적어주세요.')) +
  field('phone', `휴대폰번호 ${req}`, text('phone', '[-] 없이 숫자만 입력', 'tel')) +
  field('road', `주소 ${req}`, `<div class="split"><button type="button" class="box" id="road" data-act="search">${esc(S.d.road || '주소를 검색해주세요.')}</button><button type="button" data-act="search">우편번호</button></div>`, 'span') +
  field('detail', '', text('detail', '상세 주소를 입력하세요.').replace('<input', '<input aria-label="상세 주소"'));
const addrCard = () => `<span><b>${esc(S.d.name)}</b> ${S.d.base ? `<span class="badge">${S.round === 1 ? '기본 배송지' : '기본배송지'}</span>` : ''}${S.round === 3 && S.screen !== 'list' ? '<span class="fast"><img src="icons/tomorrow.png" width="54" alt="내일도착">' + INFO + '</span>' : ''}</span>${S.round === 1
  ? `<span>${esc(S.d.phone)}</span><span>${esc(S.d.road)} ${esc(S.d.detail)}</span>`
  : `<span>${esc(S.d.road)} ${esc(S.d.detail)}${S.d.zip && S.d.zip !== S.d.road ? ` (${esc(S.d.zip)})` : ''}</span><span class="sub">${esc(S.d.phone)}</span>`}`;

const bar = () => `<aside class="bar" aria-label="연습 안내"><b>연습 ${S.round} / 3</b><span class="bar-note">${ROUNDS[S.round].shop}</span></aside>`;

// ── 주문서 3종 ────────────────────────────────────────
const CHEV = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
// 실제 주문서 화면 캡처에서 로고만 잘라 쓴다 (icons/). [이름, 파일, 화면에 보일 너비]
const QUICK = [['원클릭결제'], ['카카오페이', 'kakaopay', 44], ['토스페이', 'tosspay', 66], ['네이버페이', 'naverpay', 38], ['삼성페이', 'samsungpay', 74], ['스마일페이', 'smilepay', 60]];
const icon = (file, w) => `<img src="icons/${file}.png" width="${w}" alt="">`;
const INFO = '<svg class="q" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7"/><path d="M8 7v4.5M8 4.3v1"/></svg>';
const TALK = '<svg class="talk" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5c3.7 0 6.5 2.5 6.5 5.8S11.700 13 8.800 13L8 14.500 7.200 13C4.300 13 1.500 10.600 1.500 7.300S4.300 1.500 8 1.500z"/><path d="M5 7.300h.1M8 7.300h.1M11 7.300h.1" stroke-width="1.700" stroke-linecap="round"/></svg>';
const CARD = '<svg class="cardicon" viewBox="0 0 18 15" aria-hidden="true"><path d="M1 1h16v13H1zM1 5h16M4 10.500h5"/></svg>';
const ORDER = {
  // NS홈쇼핑 주문서 구조
  1: () => `${head('주문·결제')}<main class="shop">
    <section class="sec">${field('saved', '', `<div class="row"><h2>배송지</h2><button class="small" data-act="list" data-step="saved">배송지 변경</button></div>
      ${S.d.saved ? `<div class="addr-text">${addrCard()}</div>` : '<p class="sub">등록된 배송지가 없습니다.</p>'}`)}
      ${field('memo', '', pick('memo', '배송 요청사항 선택'))}</section>
    <section class="sec"><h2>주문 상품<span class="thin">(1건)</span></h2>${product(`<p><b>${PRICE}</b> <span class="sub">1개</span></p>`)}</section>
    <section class="sec"><div class="row"><h2>할인</h2><b class="red">0원</b></div></section>
    <section class="sec"><div class="row"><h2>적립금·상품권</h2><button class="small" data-act="none" data-k="상품권이 없으면 안 눌러도 돼요. 아래로 내려가세요.">상품권 등록</button></div></section>
    <section class="sec"><h2>결제 수단</h2>${field('pay', '', `<div class="pays">${radio('naver', '네이버페이')}${radio('kakao', '카카오페이')}${radio('card', '신용카드')}${radio('bank', '무통장입금')}</div>`)}${bankFields()}
      ${opt('keep', '선택한 결제 수단을 다음에도 사용')}${opt('receipt', '현금영수증 신청')}</section>
    <section class="sec"><div class="row"><h2>최종 결제 금액</h2><span class="total">${PRICE}</span></div></section>
    ${cta('order', `${PRICE} 결제하기`, agree('(필수) 주문내역 확인 및 동의'))}</main>`,

  // 공영쇼핑 주문서 구조
  2: () => `${head('주문서')}<main class="shop">
    <section class="sec"><h2>주문상품</h2>${product(`<p><b>${PRICE}</b> <span class="sub">/1개</span></p>`)}</section>
    <section class="sec"><h2>배송정보</h2>
      ${field('orderer', `주문자 ${req}`, text('orderer', '주문자 이름을 적어주세요.'))}
      <div class="tabs"><button data-act="none" data-k="등록된 기본배송지가 없습니다.">기본배송지</button><button aria-pressed="true">신규배송지</button><button data-act="none" data-k="등록된 배송지가 없습니다.">배송지목록</button></div>
      <div><span class="lab">배송지 구분</span><div class="opts-row">${opt('kind', '자택', 'radio', 'home')}${opt('kind', '직장', 'radio', 'work')}${opt('kind', '기타', 'radio', 'etc')}</div></div>
      ${field('name', `받으시는 분 ${req}`, text('name', '받으시는 분 이름을 적어주세요.'))}
      ${field('road', `주소 ${req}`, `<div class="split"><button type="button" class="box" id="road" data-act="search">${esc(S.d.zip || '주소를 검색해주세요.')}</button><button type="button" data-act="search">우편번호</button></div>
        <button type="button" class="box" data-act="search">${esc(S.d.road || '우편번호 찾기를 이용하세요.')}</button>`, 'span')}
      ${field('detail', '', text('detail', '상세 주소를 입력하세요.').replace('<input', '<input aria-label="상세 주소"'))}
      <div class="right">${opt('base', '기본 배송지로 설정')}</div>
      ${field('phone', `휴대폰번호 ${req}`, `<div class="tel"><span class="box">010</span>${text('phone', '[-] 없이 숫자만 입력', 'tel')}</div>`)}
      <div class="field"><label for="tel2">연락처</label><div class="tel"><span class="box">02</span>${text('tel2', '[-] 없이 숫자만 입력', 'tel')}</div></div>
      ${field('memo', '', pick('memo', '배송 메세지를 선택해주세요.'))}
      <ul class="notes"><li>택배사/택배기사님에게 노출되는 메세지입니다.</li><li>도서/제주지역은 상품에 따라 <span class="red">추가 배송비, 배송불가 안내</span>가 있을 수 있습니다.</li></ul></section>
    <section class="sec"><div class="row"><h2>할인정보</h2><b>0원</b></div>${line('즉시할인', '0원')}${line('온라인 할인', '0원')}
      <div class="row"><span>쿠폰할인 <button class="small" data-act="none" data-k="사용할 수 있는 쿠폰이 없습니다.">조회하기</button></span><span>0원</span></div></section>
    <section class="sec"><div class="row"><h2>적립금/포인트 사용</h2><b>0원</b></div>${line('적립금 (0원)', '0 원')}${line('예치금 (0원)', '0 원')}</section>
    <section class="sec"><h2>결제수단</h2>${opt('keep', '이 결제수단을 다음에도 사용')}
      ${field('pay', '', `<div class="pays">${radio('card', '카드결제')}${radio('bank', '무통장입금')}${radio('phone', '휴대폰결제')}${radio('naver', '네이버페이')}${radio('kakao', '카카오페이')}</div>`)}${bankFields()}</section>
    <section class="sec"><h2>결제금액</h2>${line('상품금액', PRICE)}${line('배송비', '0원')}${line('할인금액', '<span class="red">0원</span>')}${line('적립금/포인트 사용', '<span class="red">0원</span>')}
      <div class="row"><h2>최종결제가</h2><span class="total">${PRICE}</span></div></section>
    <p class="foot">이용약관 · 개인정보처리방침 · <button data-act="none" data-k="현금으로 낸 돈을 은행이 보증한다는 안내예요. 따로 할 일은 없어요.">채무지급보증 안내</button></p>
    ${cta('order', `${PRICE} 결제`, agree('주문내역 및 구매에 동의(전자상거래법 제8조 2항)'))}</main>`,

  // CJ온스타일 주문서 구조 (실제 화면 캡처 기준)
  3: () => `<header class="shop-head"><button data-act="back" aria-label="뒤로 가기">${CHEV}</button><h1 tabindex="-1">주문서</h1></header><main class="shop">
    <section class="sec">${field('saved', '', `<div class="row top"><div class="addr-text">${S.d.saved ? addrCard() : '<b>등록된 배송지가 없습니다.</b>'}</div><button class="small" data-act="list" data-step="saved">변경</button></div>`)}
      <p class="rule ${S.d.saved ? '' : 'must'}">${S.d.saved ? esc(S.d.memo) : '배송지 변경에서 배송메시지를 선택해주세요.(필수)'}</p></section>
    <section class="sec"><button class="fold" data-act="none" data-k="그대로 둬도 택배로 와요. 아래로 내려가세요.">배송 방법 변경</button></section>
    <section class="sec"><h2 class="fold up">배송일자 선택</h2>${opt('day', '지정 희망일 선택')}</section>
    <section class="sec"><div class="row"><h2>주문 상품</h2><button class="maxoff" data-act="promo" data-k="coupon"><span>최대 할인 적용중</span><i></i></button></div>
      ${product('<p class="sub">10매X10봉 <span class="bar-gap">|</span> 수량1 (배송비 무료)</p>', '[최초가 39,900원]')}<div class="rule"></div>
      ${line('총 상품 금액', '<b>39,900원</b>')}
      <div class="row"><span>할인/쿠폰 금액 <button class="pill" data-act="promo" data-k="coupon">변경</button></span><b class="red">10,000원</b></div>${line('배송비', '0원')}</section>
    <section class="sec"><h2>포인트</h2>
      <p><b>적립금</b> 0원</p><div class="point"><span></span><button data-act="promo" data-k="point">전액사용</button></div>
      <p><b>마음 ONE 포인트</b> 292P</p><div class="point"><span>1,000P 이상 사용 가능</span><button data-act="promo" data-k="point">전액사용</button></div></section>
    <section class="sec"><button class="fold" data-act="promo" data-k="gift">예치금·기프트카드</button></section>
    <section class="sec last"><h2>카드 할인</h2><div class="promos">
      <button class="promo" data-act="promo" data-k="card"><b>즉시할인 5% <i class="tick">✓</i></b><span>토스페이 X 삼성카드</span><span class="sub">2만원 이상</span><span class="off">-1,490원</span></button>
      <button class="promo" data-act="promo" data-k="card"><b>청구할인 5%</b><span>CJ카드</span><span class="sub more">자세히보기 ›</span></button>
      <button class="promo" data-act="promo" data-k="card"><b>청구할인 7%</b><span>CJ삼성iD카드</span><span class="sub more">자세히보기 ›</span></button></div>
      <p class="sub tiny">프로모션은 예산 소진 시 조기 종료될 수 있습니다</p><div class="rule"></div>
      <p class="notice"><b class="tag">${TALK}공지</b><span>KB국민 무이자할부는 KB국민카드만 적용됩니다.(전북,카카오뱅크등 제외)</span></p></section>
    <section class="sec"><h2>결제 수단 ${INFO}</h2>${field('pay', '', `<div class="pays">${radio('card', '신용카드')}${radio('easy', '간편결제', '<span class="tag tiny">최대즉시할인 5%</span>')}
      ${S.d.pay === 'easy' ? `<div class="quick">${QUICK.map(([name, file, w], i) => `<button data-act="promo" data-k="easy" aria-label="${name}" aria-pressed="${i === 1}">${i === 2 ? '<small>즉시할인 5%</small>' : ''}${file ? icon(file, w) : name}</button>`).join('')}
        <button class="span" data-act="promo" data-k="easy">${icon('hyundaicard', 28)}현대카드</button></div>` : ''}
      ${radio('bank', '무통장입금', INFO)}${radio('etc', '기타결제')}</div>`)}${bankFields()}
      <button class="free" data-act="promo" data-k="card">${CARD}<span>신용카드 <b class="tag">무이자</b> 할부 안내</span><span class="sub">›</span></button></section>
    <section class="sec"><h2>결제 금액</h2>${line('총 상품 금액', '39,900원')}${line('할인 금액', '<span class="red">-10,000원</span>')}<div class="rule"></div>
      <div class="row"><b>총 결제 금액</b><span class="total"><span class="red">25%</span> ${PRICE}</span></div><p class="saved-tip">이번 주문으로 <b>10,000원</b> 아꼈어요!</p></section>
    <section class="sec"><button class="fold" data-act="none" data-k="주문에 필요한 정보를 어떻게 쓰는지 알려주는 안내예요. 지나가도 괜찮아요.">주문 및 개인정보 수집·이용에 관한 안내</button></section>
    ${cta('order', `${PRICE} 결제하기`)}</main>`,
};

// ── 2·3회차 주문 뒤 화면: CJ온스타일 주문완료, 주문상세내역 구조 (실제 화면 캡처 기준) ──
const LENS = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.500"/><path d="M15.500 15.500L21 21"/></svg>';
const CART = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 4h3l2.500 11h11L21 7H6"/><circle cx="9" cy="19.500" r="1.300"/><circle cx="17" cy="19.500" r="1.300"/></svg>';
const COPY = '<button class="small" data-act="copy">계좌번호복사</button>';
const KAKAO = () => S.round === 3 ? `<button class="small kakao" data-act="promo" data-k="send">${icon('kakaopay', 44)}간편송금</button>` : '';
const DONE = () => `<header class="shop-head"><button data-act="back" aria-label="뒤로 가기">${CHEV}</button><h1 tabindex="-1">주문완료</h1></header><main class="shop after">
    <section class="sec"><div class="done"><h2>주문이 완료되었습니다</h2><p class="sub">입금 완료 시 배송이 시작됩니다</p></div>
      <div class="row rule"><h3>주문번호</h3><span class="row">${orderNo()}<button class="small" data-act="none" data-k="주문번호가 복사되었습니다.">복사</button></span></div>
      <h3>주문상세</h3>
      <dl class="detail"><dt>주문상품</dt><dd>지주식 곱창돌김 100매(10매X10봉)</dd>
        <dt>결제금액</dt><dd><b>${PRICE}</b><span class="until">${deadline()}까지</span>${S.round === 3 ? '<span class="saved-tip left">이번 주문으로 <b>10,000원</b> 아꼈어요!</span>' : ''}</dd></dl>
      <button class="wide" data-act="go" data-k="history" data-target>주문 상세 보기</button></section>
    ${S.round === 3 ? `<section class="sec"><h3>지급 예정 혜택</h3><p class="sub">적립금 신청 후 다음 주문에 사용 가능해요</p>
      <button class="event" data-act="promo" data-k="event"><b>연말 선물</b> 특별한 경품 응모 ›</button><button class="more-goods" data-act="promo" data-k="event">추천 상품 보기 ⌄</button></section>` : ''}</main>`;
const DETAIL = () => {
  const r = ROUNDS[S.round], sale = S.round === 3, no = (label, msg, cls = 'small') => `<button class="${cls}" data-act="none" data-k="${msg}">${label}</button>`;
  return `<header class="shop-head"><button data-act="back" aria-label="뒤로 가기">${CHEV}</button><h1 tabindex="-1">주문상세내역</h1><span class="tools" aria-hidden="true">${LENS}${CART}</span></header><main class="shop after">
    <div class="tabs3"><b>주문/배송</b>${no('취소/교환/반품', '취소하거나 바꾼 주문이 없습니다.', '')}${no('받은 선물', '받은 선물이 없습니다.', '')}</div>
    <p class="to"><span class="badge">배송지1</span><b>${esc(S.d.name)}</b><span>${esc(S.d.road)} ${esc(S.d.detail)}</span></p>
    <section class="sec"><div class="product top">${THUMB}<div><b class="state" role="status">${S.paid ? r.paid : r.wait}</b><p>${sale ? '[최초가 39,900원]' : ''}지주식 곱창돌김 100매(10매X10봉)</p><p class="sub">수량 1 <span class="bar-gap">|</span> 10매X10봉</p><b>${sale ? '39,900원' : PRICE}</b></div></div>
      <div class="row end">${no('주문취소', '연습에서는 주문을 취소하지 않아도 돼요.')}${no('옵션변경 ⌄', '바꿀 수 있는 옵션이 없습니다.')}</div></section>
    <section class="sec">${line('상품 금액', `<b>${sale ? '39,900원' : PRICE}</b>`)}${line('배송비 및 기타 금액', '<b>0원</b>')}${line('할인금액', `<b>${sale ? '-10,000원' : '0원'}</b>`)}
      <div class="row rule"><b class="red">총 결제금액</b><b class="red sum">${PRICE}</b></div></section>
    <section class="sec"><div class="row"><h3>결제정보</h3>${no('결제수단변경', '무통장입금 그대로 두면 돼요.')}</div><div class="rule"></div>${line('무통장입금', PRICE)}
      <div class="account"><p class="row"><b>${esc(S.d.bank)} ${ACCOUNTS[S.round]}</b>${COPY}<button class="small pay-done" data-act="finish" data-target>입금하기 (완료하기)</button></p><p>예금주: ${r.holder}</p><p class="until">${deadline()} 까지 입금</p></div>${KAKAO()}</section>
    ${sale ? '<nav class="tabbar" aria-hidden="true"><span>⌂<small>홈</small></span><span>☰<small>카테고리</small></span><i></i><span>☺<small>마이</small></span></nav>' : ''}</main>`;
};

const PROMO = {
  send: ['카카오페이를 쓰는 분을 위한 버튼이에요', '우리는 은행에서 계좌로 보낼 거예요. 그냥 지나가도 괜찮아요.'],
  event: ['광고예요', '주문과 상관없으니 지나가도 괜찮아요.'],
  card: ['카드가 있어야 받는 할인이에요', '무통장입금으로 주문할 때는 지나가도 괜찮아요. 결제 수단은 더 아래에 있어요.'],
  easy: ['간편결제를 쓰는 분을 위한 버튼이에요', '우리는 무통장입금으로 할 거예요. 조금 더 아래에서 ‘무통장입금’을 찾아보세요.'],
  point: ['지금은 쓸 수 있는 포인트가 없어요', '안 누르고 아래로 내려가세요.'],
  coupon: ['할인은 이미 들어가 있어요', '바꾸지 않아도 가장 싼 값으로 계산돼요. 아래로 내려가세요.'],
  gift: ['상품권이 있을 때만 쓰는 곳이에요', '비워두고 아래로 내려가세요.'],
};

// ── 나머지 화면 ───────────────────────────────────────
const SCREENS = {
  home() {
    const done = new Set(readRuns().filter(r => r.end).map(r => r.round));
    const allDone = [1, 2, 3].every(n => done.has(n));
    return `<main class="pad"><div><p class="mission">오늘 해볼 연습</p><h1 tabindex="-1">김 하나 주문해 보기</h1></div>
      <div class="goal">${product(`<p><b>${PRICE}</b></p>`)}</div>
      <p>홈쇼핑을 보다가 이 김이 마음에 들었어요. 카드 없이 <b>무통장입금</b>(계좌로 돈 보내기)으로 주문해 볼게요.</p>
      <p class="warn">${allDone ? '세 곳 모두 주문해 봤어요! 원하시면 아무 단계나 다시 연습해 볼 수 있어요.' : '진짜로 산다고 생각하고, 마음 놓고 눌러보세요. 연습이라 돈도 안 나가고, 김도 안 와요.'}</p>
      <p>이름과 주소는 본인 것으로 적어보세요. 쇼핑몰에 보내지 않고, 화면을 닫으면 사라져요.</p>
      <h2>쇼핑몰 세 곳에서 차례대로 주문해 보세요</h2>
      <ol class="rounds">${[1, 2, 3].map(n => `<li><button data-act="start" data-k="${n}" class="${done.has(n) ? 'done-round' : ''}"><span class="round-head"><b>${n}단계. ${ROUNDS[n].shop}</b>${done.has(n) ? '<span class="done-badge">완료</span>' : ''}</span><span class="sub">${done.has(n) ? '주문해 봤어요. 또 해도 좋아요' : ROUNDS[n].desc}</span></button></li>`).join('')}</ol>
      <button class="link" data-act="log">내가 해본 연습 보기</button></main>`;
  },
  order: () => bar() + ORDER[S.round](),
  addr: () => sheet(S.round === 3 ? '신규 배송지 추가' : '배송지 추가',
    `<div class="sheet-pad">${addrFields()}<div class="right">${opt('base', '기본 배송지로 설정')}</div>${S.round === 3 ? field('memo', '', pick('memo', '배송메시지를 선택해주세요.')) : ''}</div>`,
    '<button class="primary" data-act="save">저장</button>'),
  list: () => S.round === 1
    ? sheet('배송지 선택', `<p class="sheet-info">배송지는 최대 30개까지 등록 가능합니다.</p><div class="sheet-pad">
        <button class="wide add" data-act="addr" ${S.d.saved0 ? '' : 'data-target'}>+ 배송지 추가</button>
        ${S.d.saved0 ? `<button class="addr card ${S.d.picked ? 'on' : ''}" data-act="mark" aria-pressed="${!!S.d.picked}" ${S.d.picked ? '' : 'data-target'}><span class="dot"></span><span class="addr-text">${addrCard()}</span></button>` : ''}</div>`,
      '<button class="primary" data-act="choose">선택 완료</button>')
    : sheet('배송지목록', `<div class="sheet-pad">${S.d.saved0 ? `<div class="addr listed"><button data-act="choose" data-target>${addrCard()}</button><button class="small end" data-act="addr">수정</button></div>` : '<p class="sub">등록된 배송지가 없습니다.</p>'}</div>`,
      `<button class="wide add" data-act="addr" ${S.d.saved0 ? '' : 'data-target'}>신규 배송지 추가</button>`),
  search: () => `${bar()}${head('주소 찾기')}<main><div id="post"><p class="pad">주소 찾기를 여는 중이에요.</p></div></main>`,
  complete() {
    if (S.round > 1) return bar() + DONE();
    const r = ROUNDS[S.round];
    return `${bar()}<main class="pad"><div><p class="sub">${r.shop}</p><h1 tabindex="-1">주문이 접수됐어요</h1></div>
      <p class="warn">아직 돈은 내지 않았어요. 아래 계좌로 보내야 주문이 끝나요.</p>
      <dl class="info"><dt>입금할 금액</dt><dd>${PRICE}</dd><dt>은행</dt><dd>${esc(S.d.bank)}</dd><dt>계좌번호</dt><dd class="acct-dd"><span class="acct">${ACCOUNTS[S.round]}</span><button class="small pay-done" data-act="finish" data-target>입금하기 (완료하기)</button></dd><dt>예금주</dt><dd>${r.holder}</dd><dt>입금기한</dt><dd>내일 밤 11시 59분</dd><dt>주문번호</dt><dd>${orderNo()}</dd></dl>
      <p class="sub">연습용 계좌예요. 진짜 은행 앱에서는 보내지 마세요.</p></main>`;
  },
  history: () => bar() + DETAIL(),
  finish() {
    const done = new Set(readRuns().filter(r => r.end).map(r => r.round));
    done.add(S.round);
    const allDone = [1, 2, 3].every(n => done.has(n));
    const next = S.round < 3 ? S.round + 1 : [1, 2, 3].find(n => !done.has(n));
    const tracker = `<ol class="progress" aria-label="전체 연습 진행">${[1, 2, 3].map(n => {
      const state = done.has(n) ? 'done' : n === next ? 'next' : '';
      const label = done.has(n) ? '완료' : n === next ? '다음 단계' : '남음';
      return `<li class="${state}"><span class="step-num">${done.has(n) ? '✓' : n}</span><b>${n}단계</b><small>${label}</small></li>`;
    }).join('')}</ol>`;
    return `<main class="pad"><div><p class="mission">${allDone ? '3단계 모두 완료!' : `${S.round}단계 완료 · ${done.size} / 3`}</p><h1 tabindex="-1">${allDone ? '모든 연습을 끝냈어요!' : `${S.round}단계에서 김을 샀어요!`}</h1></div>
      ${tracker}
      ${allDone
        ? '<p class="warn">쇼핑몰 세 곳에서 모두 주문해 봤어요. 이제 진짜 앱에서도 이 순서를 찾아보세요.</p>'
        : `<p class="warn">${S.round}단계가 끝났어요. 아직 <b>${next}단계(${ROUNDS[next].shop})</b>가 남아 있어요.</p>`}
      <p>어느 앱이든 순서는 같아요.</p>
      <ol><li>받을 주소 넣기</li><li>무통장입금 고르기</li><li>결제하기 누르기</li><li>주문내역에서 입금 계좌 확인하기</li></ol>
      ${next ? `<button class="primary" data-act="start" data-k="${next}">${next}단계 시작하기 · ${ROUNDS[next].shop}</button>` : ''}
      <button class="wide" data-act="start" data-k="${S.round}">${S.round}단계 한 번 더 하기</button><button class="link" data-act="home">처음으로</button></main>`;
  },
  log() {
    const list = o => Object.entries(o).map(([k, n]) => `${STEPS[k]?.name || { card: '카드 할인', easy: '간편결제', point: '포인트', gift: '기프트카드', coupon: '할인/쿠폰', send: '간편송금', account: '계좌 확인 전에 은행 앱', event: '이벤트 광고', list: '배송지목록', complete: '주문 완료', bank: '입금 화면', history: '주문내역', order: '결제하기 버튼', addr: '저장 버튼' }[k] || k} ${n}번`).join(', ') || '없음';
    const names = { order: '주문서', addr: '배송지 입력', list: '배송지목록', search: '주소 찾기', complete: '주문 완료', bank: '입금 화면', history: '주문내역' };
    const rows = readRuns().reverse();
    return `<main class="pad"><div><h1 tabindex="-1">내가 해본 연습</h1><p class="sub">이 기기에만 저장돼요. 적으신 이름과 주소는 남기지 않아요.</p></div>
      ${rows.map(r => `<section class="log"><b>${Number(r.round)}단계 연습 · ${r.end ? `${Math.max(1, Math.round((r.end - r.start) / 60000))}분 걸림` : `${names[r.last] || '시작'}에서 멈춤`}</b>
        <span class="sub">${new Date(r.start).toLocaleString('ko-KR')}</span><span>빠뜨리거나 틀린 곳: ${list(r.errors)}</span><span>잠시 멈춰 안내 뜬 곳: ${list(r.hints)}</span>${r.round === 3 ? `<span>누른 광고·할인: ${list(r.promos)}</span>` : ''}</section>`).join('') || '<p>아직 해본 연습이 없어요.</p>'}
      <button class="primary" data-act="home">처음으로</button></main>`;
  },
};

// ── 그리기와 이동, 진전 없음 기반 링 보조 ───────────────────
const STALL_MS = 10000;
const STALL_SCREENS = new Set(['order', 'addr', 'list', 'complete', 'history']);
let stallTimer = null;

const target = () => {
  const k = nextStep();
  return k ? (root().querySelector(`[data-step="${k}"]`) || root().querySelector(`[data-field="${k}"]`))
    : root().querySelector('[data-target]') || root().querySelector('.cta button, .primary');
};
function clearRing() {
  clearTimeout(stallTimer);
  stallTimer = null;
  app.querySelectorAll('.hl').forEach(el => el.classList.remove('hl'));
  app.querySelector('.nudge')?.remove();
}
function isVisible(el) {
  const r = el.getBoundingClientRect();
  const sheetBody = app.querySelector('.sheet-body');
  if (sheetBody && sheetBody.contains(el)) {
    const sb = sheetBody.getBoundingClientRect();
    return r.bottom > sb.top + 8 && r.top < sb.bottom - 8;
  }
  return r.bottom > 56 && r.top < innerHeight - 56;
}
function showNudge(el) {
  app.querySelector('.nudge')?.remove();
  if (isVisible(el)) return;
  const dir = el.getBoundingClientRect().top < 56 ? '위로 올려서 확인해 보세요 ↑' : '아래에 다음 버튼이 있어요 ↓';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'nudge';
  btn.dataset.act = 'locate';
  btn.textContent = dir;
  app.append(btn);
}
function armStall() {
  clearRing();
  if (!STALL_SCREENS.has(S.screen) || dlg.open) return;
  stallTimer = setTimeout(() => {
    if (dlg.open || !STALL_SCREENS.has(S.screen)) return;
    const t = target();
    if (!t) return;
    count('hints', nextStep() || S.screen);
    t.classList.add('hl');
    showNudge(t);
  }, STALL_MS);
}
function render(keep = true) {
  const y = scrollY, id = document.activeElement?.id, top = app.querySelector('.sheet-body')?.scrollTop;
  document.body.dataset.round = ['home', 'log'].includes(S.screen) ? 0 : S.round;
  app.innerHTML = SCREENS[S.screen]();
  document.body.classList.toggle('locked', !!app.querySelector('.sheet'));
  if (keep) {
    scrollTo(0, y);
    if (top) app.querySelector('.sheet-body').scrollTop = top;
    if (id) document.getElementById(id)?.focus({ preventScroll: true });
  }
  armStall();
}
function show(s) {
  // 뒤로 가기로 이미 끝낸 단계에 돌아가 두 번 주문하는 일을 막는다
  if (!S.round && !['home', 'log'].includes(s)) s = 'home';
  if (S.done && !['home', 'log', 'finish'].includes(s)) s = 'finish';
  else if (S.ordered && ['order', 'addr', 'list', 'search'].includes(s)) s = 'complete';
  S.pos[S.screen] = scrollY;
  S.screen = s;
  if (run && !run.end) { run.last = s; saveRun(); }
  render(false);
  scrollTo(0, S.pos[app.querySelector('.sheet') ? 'order' : s] || 0);
  root().querySelector('h1')?.focus({ preventScroll: true });
}
// 지나온 화면은 앱이 직접 기억한다. 카카오 주소 검색창이 브라우저 방문 기록을
// 추가로 쌓기 때문에 history.back()으로는 앞 화면에 정확히 돌아갈 수 없다.
let trail = [];
function go(s) {
  S.pos[s] = 0;
  trail.push(S.screen);
  history.pushState(null, '');
  show(s);
}
// 주문한 뒤에는 뒤로 가기를 눌러도 연습 밖으로 나가지 않는다
const back = () => show(trail.pop() || (S.ordered && S.screen !== 'finish' ? S.screen : 'home'));
function submit() {
  const missing = FLOW[S.round][S.screen].filter(k => !STEPS[k].ok());
  if (!missing.length) return true;
  S.bad[S.screen] = missing;
  missing.forEach(k => count('errors', k));
  render();
  root().querySelector('.field.bad')?.scrollIntoView({ block: 'center' });
  return false;
}
function openPicker(title, list, k) {
  clearRing();
  dlg.className = 'picker';
  dlg.innerHTML = `<header><h2 id="dlg-title">${title}</h2><button data-act="close" aria-label="닫기">${X}</button></header>
    <div class="opts">${list.map(v => `<button data-act="pick" data-k="${k}" data-v="${v}" aria-pressed="${S.d[k] === v}"><span class="dot"></span>${v}</button>`).join('')}</div>`;
  dlg.showModal();
}
function openDialog(title, body, close = '돌아가기') {
  clearRing();
  dlg.className = '';
  dlg.innerHTML = `<h2 id="dlg-title">${title}</h2>${body}<button class="wide" data-act="close">${close}</button>`;
  dlg.showModal();
}

// ── 주소 찾기: 실제 쇼핑몰에서 널리 쓰는 카카오 우편번호 서비스 ─────
let postcode;
const loadPostcode = () => postcode ||= new Promise((ok, no) => {
  const el = document.createElement('script');
  el.src = 'https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js';
  el.onload = () => (window.kakao?.Postcode || window.daum?.Postcode) ? ok(window.kakao?.Postcode || window.daum.Postcode) : no();
  el.onerror = no;
  document.head.append(el);
});
function setRoad(v, zip = '') {
  S.d.road = v;
  S.d.zip = zip || v;
  back();
}
async function openPostcode() {
  try {
    const Postcode = await loadPostcode();
    const box = document.getElementById('post');
    if (!box) return;
    box.innerHTML = '';
    new Postcode({
      width: '100%', height: '100%',
      oncomplete: a => setRoad(a.userSelectedType === 'J' ? a.jibunAddress : a.roadAddress, a.zonecode),
    }).embed(box, { autoClose: false });
  } catch {
    postcode = null;
    const box = document.getElementById('post');
    if (box) box.innerHTML = '<form class="sec field"><label for="q">주소 찾기가 안 열려요. 주소를 직접 적어주세요.</label><input type="text" id="q" autocomplete="off"><p class="err" role="alert"></p><button class="primary">이 주소로 하기</button></form>';
  }
}

const ACT = {
  home() { S = { screen: S.screen, round: 0, d: {}, pos: {}, bad: {} }; run = null; trail = []; show('home'); },
  log() { go('log'); },
  start(n) {
    const round = Number(n);
    S = { screen: S.screen, round, d: { 1: {}, 2: { orderer: member, kind: 'home' }, 3: { pay: 'easy' } }[round], pos: {}, bad: {} };
    run = { round, start: Date.now(), end: null, last: 'order', errors: {}, hints: {}, promos: {} };
    go('order');
    trail = ['home'];
  },
  go(k) { go(k); },
  back() { back(); },
  locate() {
    const t = target();
    if (!t) return;
    t.scrollIntoView({ behavior: 'smooth', block: 'center' });
    t.classList.add('hl');
    app.querySelector('.nudge')?.remove();
  },
  close() { dlg.close(); },
  open(k) {
    if (k === 'memo') openPicker('배송 요청사항 선택', MEMOS, k);
    else openPicker('입금은행 선택', BANKS, k);
  },
  pick(k, el) { S.d[k] = el.dataset.v; dlg.close(); render(); },
  promo(k) { count('promos', k); openDialog(PROMO[k][0], `<p>${PROMO[k][1]}</p>`); },
  // 가짜 번호가 진짜 은행 앱에 붙여넣어지지 않도록 실제로 복사하지는 않는다
  copy() { openDialog('계좌번호가 복사되었습니다.', '<p class="sub">연습용 번호입니다.</p>', '확인'); },
  none(k) { openDialog(k, ''); },
  addr() { go('addr'); },
  list() { go('list'); },
  search() { go('search'); openPostcode(); },
  save() {
    if (!submit()) return;
    S.d.saved0 = true;
    back();
  },
  mark() { S.d.picked = true; render(); },
  choose() {
    if (!S.d.saved0) return openDialog('배송지를 먼저 추가해주세요.', '', '확인');
    if (S.round === 1 && !S.d.picked) return openDialog('배송지를 선택해주세요.', '<p>방금 넣은 주소를 눌러주세요.</p>', '확인');
    S.d.saved = true;
    back();
  },
  order() {
    if (!submit()) return;
    S.ordered = true;
    S.at = new Date();
    go('complete');
    trail = [];
  },
  finish() { S.done = true; run.end = Date.now(); saveRun(); go('finish'); trail = []; },
};

dlg.addEventListener('close', () => armStall());
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]');
  if (b) ACT[b.dataset.act](b.dataset.k, b);
});
app.addEventListener('input', e => {
  const k = e.target.dataset.f;
  if (!k) return;
  S.d[k] = e.target.value;
  if (k === 'name') member = e.target.value;
  if (STEPS[k]?.ok()) {
    const box = e.target.closest('.field');
    box.classList.remove('bad');
    box.querySelector('.err').textContent = '';
  }
  armStall();
});
app.addEventListener('change', e => {
  if (e.target.name === 'pay') S.d.pay = e.target.value;
  else if (e.target.id === 'agree') S.d.agree = e.target.checked;
  else {
    const o = e.target.dataset.o;
    if (o) S.d[o] = e.target.type === 'radio' ? e.target.value : e.target.checked;
    return;
  }
  render();
});
app.addEventListener('submit', e => {
  e.preventDefault();
  const v = document.getElementById('q').value.trim();
  if (v) setRoad(v);
  else app.querySelector('.err').textContent = '주소가 비어 있어요. 우리 집 주소를 적어주세요.';
});
addEventListener('scroll', () => {
  const hl = app.querySelector('.hl');
  if (hl && isVisible(hl)) app.querySelector('.nudge')?.remove();
}, { passive: true });
addEventListener('popstate', () => {
  if (dlg.open) { dlg.close(); history.pushState(null, ''); return; }
  if (trail.length) back();
});

history.scrollRestoration = 'manual';
render(false);
