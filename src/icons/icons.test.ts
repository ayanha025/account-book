import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ICONS, iconFor, sortedIcons } from './icons';

describe('아이콘 자동 추천', () => {
  it('모두 101개이고 이름이 겹치지 않으며 그림 파일이 있다', () => {
    expect(new Set(ICONS.map((i) => i.name)).size).toBe(101);
    ICONS.forEach((_, i) => expect(existsSync(new URL(`./svg/${String(i).padStart(3, '0')}.svg`, import.meta.url))).toBe(true));
  });
  it('이름이 똑같은 것을 먼저, 그다음 이름에 들어 있는 것을 고른다', () => {
    expect(iconFor('기차비')).toBe('기차비');
    expect(iconFor(' 제주도 여행 ')).toBe('여행');
    expect(iconFor('치과')).toBe('치과');
  });
  it('시안처럼 묶음 설명에서도 찾는다: 카페는 커피, 저금은 돼지 저금통', () => {
    expect(iconFor('카페')).toBe('커피');
    expect(iconFor('저금')).toBe('적금');
  });
  it('맞는 것이 없거나 비어 있으면 기타', () => {
    expect(iconFor('ㅋㅋㅋ')).toBe('기타');
    expect(iconFor('')).toBe('기타');
  });
});

describe('아이콘 모음의 순서', () => {
  it('어울리는 것을 6개까지 앞에 두고, 같은 아이콘은 한 번만 나온다', () => {
    const list = sortedIcons('여행');
    expect(list.slice(0, 3)).toEqual(['여행', '비행기', '숙박']);
    expect(list).toHaveLength(101);
    expect(new Set(list).size).toBe(101);
  });
  it('맞는 것이 없으면 원래 순서', () => {
    expect(sortedIcons('ㅋㅋㅋ')).toEqual(ICONS.map((i) => i.name));
  });
});
