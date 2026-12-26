// 첫 화면의 큰 탭(shelf)과 그 안의 GenRank 소분류. 좋아하는 브랜드는 각 소분류 순위 위쪽에서 자동으로 고른다.
// product: 과자·라면처럼 제품 이름이 곧 브랜드인 분야 (제품도 좋아하는 브랜드·소개 상대가 될 수 있다)
export const SHELVES = [
  { shelf: '패션', cats: ['products-fashion-casual', 'products-fashion-shoes', 'products-fashion-activewear', 'products-fashion-outerwear', 'products-fashion-bags'] },
  { shelf: '뷰티', cats: ['products-beauty-skincare', 'products-beauty-cleansing', 'products-beauty-makeup', 'products-beauty-fragrance', 'products-beauty-bath'] },
  { shelf: '먹거리', cats: ['products-food-snacks', 'products-food-instant', 'products-food-chocolate', 'products-food-softdrinks'], product: true },
  { shelf: '커피', cats: ['products-food-coffee', 'places-cafes'] },
  { shelf: '리빙', cats: ['products-home-storage', 'products-home-decor', 'products-home-furniture', 'products-home-bedding', 'products-home-appliances-small'] },
  { shelf: '아웃도어', cats: ['products-sports-camping', 'products-sports-running'] },
];
export const PER_CAT = 6; // 소분류마다 좋아하는 브랜드 후보 수
export const CAT_SHELF = Object.fromEntries(SHELVES.flatMap((s) => s.cats.map((c) => [c, s.shelf])));
export const PRODUCT_CATS = new Set(SHELVES.filter((s) => s.product).flatMap((s) => s.cats));
// 순위 위쪽에 없어도 꼭 넣고 싶은 브랜드 (검색으로 찾는다)
export const EXTRA = ['헬리녹스', '이솝', '탬버린즈', '마뗑킴', '블루보틀', '무인양품', '포카칩', '새우깡'];
