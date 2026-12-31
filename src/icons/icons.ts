export type Tint = 'red' | 'orange' | 'yellow' | 'green' | 'sky' | 'blue' | 'violet' | 'pink' | 'neutral';
export type IconInfo = {
  name: string;
  /** 동그란 바탕색 */
  tint: Tint;
  /** 이 아이콘을 쓰는 다른 이름들(Figma 아이콘 설명) */
  words?: string[];
  /** 추가 아이콘이 속한 묶음 */
  group?: string;
};

/** Figma `소비 아이콘` 페이지의 101개. 순서는 `아이콘 모음` 과 같고, 그림은 svg/000.svg 부터 이 순서다. 새 아이콘은 맨 뒤에 더한다 */
export const ICONS: IconInfo[] = [
  { name: '식비', tint: 'orange', words: ['점심 · 저녁', '생선구이', '전골', '고기구이', '꼬치구이'] },
  { name: '분식', tint: 'red', words: ['라면', '햄버거', '토스트', '빵', '떡볶이', '튀김'] },
  { name: '배달', tint: 'green' },
  { name: '편의점 · 마트', tint: 'green', words: ['편의점', '마트'] },
  { name: '간식', tint: 'orange', words: ['음료', '아이스크림', '탕후루', '붕어빵', '샌드위치', '케이크'] },
  { name: '물 · 얼음', tint: 'sky', words: ['물', '얼음'] },
  { name: '점심 · 저녁', tint: 'orange', group: '식비' },
  { name: '마트', tint: 'green', group: '편의점 · 마트' },
  { name: '음료', tint: 'orange', group: '간식' },
  { name: '얼음', tint: 'sky', group: '물 · 얼음' },
  { name: '라면', tint: 'red', group: '분식' },
  { name: '햄버거', tint: 'red', group: '분식' },
  { name: '토스트', tint: 'red', group: '분식' },
  { name: '빵', tint: 'red', group: '분식' },
  { name: '튀김', tint: 'red', group: '분식' },
  { name: '생선구이', tint: 'orange', group: '식비' },
  { name: '전골', tint: 'orange', group: '식비' },
  { name: '고기구이', tint: 'orange', group: '식비' },
  { name: '꼬치구이', tint: 'orange', group: '식비' },
  { name: '아이스크림', tint: 'orange', group: '간식' },
  { name: '붕어빵', tint: 'orange', group: '간식' },
  { name: '샌드위치', tint: 'orange', group: '간식' },
  { name: '케이크', tint: 'orange', group: '간식' },
  { name: '술값', tint: 'green', words: ['맥주', '와인', '회식'] },
  { name: '커피', tint: 'yellow', words: ['카페'] },
  { name: '맥주', tint: 'yellow', group: '술값' },
  { name: '와인', tint: 'red', group: '술값' },
  { name: '회식', tint: 'yellow', group: '술값' },
  { name: '카페', tint: 'red', group: '커피' },
  { name: '교통', tint: 'blue', words: ['교통카드', '기후동행카드', '버스', '택시', '따릉이'] },
  { name: '기차비', tint: 'blue', words: ['기차', '명절 기차'] },
  { name: '여행', tint: 'blue', words: ['비행기', '숙박', '제주도', '유심', '여권', '물품보관'] },
  { name: '교통카드', tint: 'blue', group: '교통' },
  { name: '택시', tint: 'orange', group: '교통' },
  { name: '비행기', tint: 'blue', group: '여행' },
  { name: '따릉이', tint: 'green', group: '교통' },
  { name: '숙박', tint: 'violet', group: '여행' },
  { name: '월세', tint: 'red' },
  { name: '공과금', tint: 'sky', words: ['가스', '수도', '전기'] },
  { name: '자동이체', tint: 'sky' },
  { name: '휴대폰', tint: 'blue' },
  { name: '가스', tint: 'sky', group: '공과금' },
  { name: '수도', tint: 'sky', group: '공과금' },
  { name: '전기', tint: 'yellow', group: '공과금' },
  { name: '보험', tint: 'blue' },
  { name: '적금', tint: 'pink', words: ['굴비적금', '저금', '주택청약'] },
  { name: '주식', tint: 'blue' },
  { name: '비상금', tint: 'sky' },
  { name: '용돈', tint: 'green', words: ['빌려준 돈'] },
  { name: '주택청약', tint: 'blue', group: '적금' },
  { name: '굴비적금', tint: 'yellow', group: '적금' },
  { name: '저금', tint: 'yellow', group: '적금' },
  { name: '빌려준 돈', tint: 'yellow', group: '용돈' },
  { name: '보증금', tint: 'yellow', group: '자기계발' },
  { name: '세금 환급', tint: 'neutral', group: '기타' },
  { name: '생필품', tint: 'yellow', words: ['생리대', '휴지', '치약 · 칫솔', '샴푸', '세제', '빨래방', '청소', '주방용품', '욕실', '목욕탕', '종량제 봉투', '문구', '눈썹칼', '여드름패치'] },
  { name: '휴지', tint: 'neutral', group: '생필품' },
  { name: '치약 · 칫솔', tint: 'yellow', group: '생필품' },
  { name: '샴푸', tint: 'violet', group: '생필품' },
  { name: '세제', tint: 'yellow', group: '생필품' },
  { name: '빨래방', tint: 'neutral', group: '생필품' },
  { name: '청소', tint: 'yellow', group: '생필품' },
  { name: '주방용품', tint: 'yellow', group: '생필품' },
  { name: '욕실', tint: 'yellow', group: '생필품' },
  { name: '종량제 봉투', tint: 'green', group: '생필품' },
  { name: '문구', tint: 'yellow', group: '생필품' },
  { name: '쇼핑', tint: 'red', words: ['옷', '자켓', '패딩', '가방', '화장품', '립 · 틴트', '아이라이너', '인테리어', '침대', '이불 · 베개', '러그', '화병', '텀블러', '책', '다이어리', '스티커', '그립톡', '보조 배터리', '장난감', '배송비', '소품 · 기념품', '엽서', '굿즈'] },
  { name: '화장품', tint: 'red', group: '쇼핑' },
  { name: '인테리어', tint: 'yellow', group: '쇼핑' },
  { name: '침대', tint: 'blue', group: '쇼핑' },
  { name: '책', tint: 'blue', group: '쇼핑' },
  { name: '놀기', tint: 'violet', words: ['영화', '전시회', '티켓', '웹툰', '보드게임', '볼링', '방탈출', '인형뽑기', '인생네컷', '사주 · 신점', '대관람차', '동아리'] },
  { name: '데이트', tint: 'red' },
  { name: '영화', tint: 'violet', group: '놀기' },
  { name: '전시회', tint: 'yellow', group: '놀기' },
  { name: '티켓', tint: 'pink', group: '놀기' },
  { name: '보드게임', tint: 'violet', group: '놀기' },
  { name: '볼링', tint: 'violet', group: '놀기' },
  { name: '방탈출', tint: 'violet', group: '놀기' },
  { name: '인생네컷', tint: 'violet', group: '놀기' },
  { name: '대관람차', tint: 'violet', group: '놀기' },
  { name: '선물', tint: 'red', words: ['생일', '꽃', '어버이날', '기프티콘', '선풍기'] },
  { name: '경조사비', tint: 'orange', words: ['결혼식', '돌잔치', '조의금'] },
  { name: '생일', tint: 'red', group: '선물' },
  { name: '꽃', tint: 'violet', group: '선물' },
  { name: '어버이날', tint: 'red', group: '선물' },
  { name: '결혼식', tint: 'yellow', group: '경조사비' },
  { name: '병원', tint: 'sky', words: ['안과', '치과', '피부과', '약국', '검사'] },
  { name: '미용실', tint: 'red' },
  { name: '운동', tint: 'blue', words: ['헬스장'] },
  { name: '안과', tint: 'sky', group: '병원' },
  { name: '치과', tint: 'sky', group: '병원' },
  { name: '약국', tint: 'red', group: '병원' },
  { name: '자기계발', tint: 'blue', words: ['스터디', '강의', '면접', '구독료', 'AI 구독', '디자인 툴', '서버', '도메인', 'SNS 멤버십', '해커톤', '보증금'] },
  { name: '서류', tint: 'neutral', words: ['프린트', '등기우편', '운전면허증', '사원증'] },
  { name: '디자인 툴', tint: 'blue', group: '자기계발' },
  { name: '강의', tint: 'blue', group: '자기계발' },
  { name: '회사', tint: 'orange', group: '기타' },
  { name: '프린트', tint: 'neutral', group: '서류' },
  { name: '구독료', tint: 'blue', group: '자기계발' },
  { name: '기타', tint: 'neutral', words: ['세금 환급', '회사'] },
];

const NONE = '기타';
/** 'A · B' 는 A 와 B 둘 다의 이름이다 */
const namesOf = (i: IconInfo) => [i.name, ...i.name.split(' · '), ...(i.words ?? []).flatMap((w) => [w, ...w.split(' · ')])];
/** 묶음 아이콘(32개)을 추가 아이콘보다 먼저 본다 */
const SEARCH = [...ICONS.filter((i) => !i.group), ...ICONS.filter((i) => i.group)];

/** 시안에서 묶음 아이콘을 쓰기로 한 이름: 카페 = 종이컵, 저금 = 돼지 저금통 */
const PREFER: Record<string, string> = { 카페: '커피', 저금: '적금' };

/** 아이콘 모음에서 이름 뒤에 이어 보여 줄 것 5개. 여행 · 커피 · 기차비는 시안에 그려진 순서다 */
const NEAR: Record<string, string[]> = {
  식비: ['점심 · 저녁', '분식', '배달', '고기구이', '전골'],
  분식: ['라면', '튀김', '토스트', '햄버거', '빵'],
  배달: ['식비', '분식', '햄버거', '튀김', '라면'],
  '편의점 · 마트': ['마트', '간식', '음료', '물 · 얼음', '라면'],
  간식: ['음료', '아이스크림', '케이크', '빵', '붕어빵'],
  '물 · 얼음': ['얼음', '음료', '커피', '편의점 · 마트', '간식'],
  술값: ['맥주', '와인', '회식', '고기구이', '꼬치구이'],
  커피: ['카페', '간식', '케이크', '음료', '빵'],
  교통: ['교통카드', '택시', '따릉이', '기차비', '여행'],
  기차비: ['교통', '교통카드', '여행', '비행기', '택시'],
  여행: ['비행기', '숙박', '기차비', '교통', '택시'],
  월세: ['공과금', '보증금', '자동이체', '전기', '가스'],
  공과금: ['전기', '가스', '수도', '월세', '휴대폰'],
  자동이체: ['공과금', '휴대폰', '월세', '보험', '구독료'],
  휴대폰: ['자동이체', '공과금', '구독료', '보험', '전기'],
  보험: ['자동이체', '병원', '적금', '휴대폰', '공과금'],
  적금: ['저금', '굴비적금', '주택청약', '비상금', '주식'],
  주식: ['적금', '비상금', '저금', '용돈', '주택청약'],
  비상금: ['적금', '저금', '용돈', '주식', '보험'],
  용돈: ['빌려준 돈', '비상금', '저금', '선물', '경조사비'],
  생필품: ['휴지', '세제', '샴푸', '치약 · 칫솔', '청소'],
  쇼핑: ['화장품', '인테리어', '책', '침대', '선물'],
  놀기: ['영화', '보드게임', '전시회', '티켓', '데이트'],
  데이트: ['영화', '전시회', '인생네컷', '식비', '커피'],
  선물: ['생일', '꽃', '어버이날', '케이크', '경조사비'],
  경조사비: ['결혼식', '선물', '꽃', '생일', '용돈'],
  병원: ['약국', '치과', '안과', '보험', '운동'],
  미용실: ['화장품', '샴푸', '쇼핑', '운동', '병원'],
  운동: ['볼링', '따릉이', '병원', '물 · 얼음', '자기계발'],
  자기계발: ['강의', '책', '디자인 툴', '구독료', '문구'],
  서류: ['프린트', '회사', '세금 환급', '문구', '보증금'],
  기타: ['세금 환급', '회사', '서류', '용돈', '쇼핑'],
};
/** 묶음보다 더 가까운 것이 있는 추가 아이콘 */
const NEAR_LIKE: Record<string, string> = { 빵: '간식', 보증금: '월세', 문구: '자기계발', 책: '자기계발', 인생네컷: '데이트', '세금 환급': '서류', 회사: '서류' };

function find(name: string): IconInfo | undefined {
  const text = name.trim();
  if (!text) return undefined;
  const exact = ICONS.find((i) => i.name === (PREFER[text] ?? text)) ?? SEARCH.find((i) => namesOf(i).includes(text));
  if (exact) return exact;
  // 이름에 들어 있는 말 중 가장 긴 것, 길이가 같으면 앞에 적은 것(카페 간식 = 커피). 기타는 다른 것이 없을 때만.
  // 한 글자는 엉뚱하게 맞는 일이 많아 뺀다(예: 책상의 '책')
  let best: { icon: IconInfo; score: number[] } | undefined;
  for (const icon of SEARCH) {
    for (const word of namesOf(icon)) {
      const at = text.indexOf(word);
      if (word.length < 2 || at < 0) continue;
      const score = [icon.name === NONE || icon.group === NONE ? 0 : 1, word.length, -at];
      const gap = best ? score.map((v, i) => v - best!.score[i]!).find((v) => v !== 0) ?? 0 : 1;
      if (gap > 0) best = { icon, score };
    }
  }
  return best?.icon;
}

/** 이름을 적으면 저절로 들어갈 아이콘 */
export const iconFor = (name: string): string => find(name)?.name ?? NONE;

/** 아이콘 모음의 순서. 이름과 어울리는 것을 6개까지 앞에 둔다 */
export function sortedIcons(name: string): string[] {
  const all = ICONS.map((i) => i.name);
  const found = find(name);
  if (!found) return all;
  const near = NEAR[found.name] ?? NEAR[NEAR_LIKE[found.name] ?? found.group!]!;
  const like = NEAR[found.name] ? [] : [NEAR_LIKE[found.name] ?? found.group!];
  const first = [...new Set([found.name, ...like, ...near])].slice(0, 6);
  return [...first, ...all.filter((n) => !first.includes(n))];
}
