// 테스트용 가짜 카카오맵 SDK: 진짜 키 없이 지도 흐름(위치, 매장 찾기, 못 찾음)을 확인한다
window.kakao = { maps: {
  load: (f) => setTimeout(f, 10),
  LatLng: function (a, b) { this.a = a; this.b = b; },
  LatLngBounds: function () { this.extend = () => {}; },
  Map: function (el) { el.style.background = '#cfe3cf'; el.innerHTML = '<p style="padding:8px">[지도]</p>'; this.setBounds = () => {}; },
  Marker: function (o) { const m = document.createElement('i'); m.className = 'fake-marker'; m.title = o.title; document.querySelector('.kmap').append(m); },
  CustomOverlay: function () {},
  services: { Status: { OK: 'OK' }, SortBy: { DISTANCE: 'd' }, Places: function () { this.keywordSearch = (q, cb) => setTimeout(() => cb(q === '빽다방' ? [] : [{ place_name: q + ' 광화문점', distance: q.length * 230, road_address_name: '서울 종로구 세종대로 1', address_name: '', x: '126.97', y: '37.57', place_url: 'http://place.map.kakao.com/1' }], q === '빽다방' ? 'ZERO' : 'OK'), 20); } },
} };
