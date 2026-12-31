// @vitest-environment jsdom
import 'fake-indexeddb/auto';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { makeBackup } from './domain/backup';
import { november, put, spend } from './domain/sample';
import { emptyBook, type Book } from './domain/types';
import type { BookStore } from './store/BookStore';
import { openIdbStore } from './store/idbStore';

let n = 0;
let store: BookStore;
beforeEach(() => {
  window.history.replaceState(null, '');
});

async function start(book: Book = emptyBook(), today = '2026-11-18') {
  store = await openIdbStore(`app-test-${n++}`);
  await store.restore(book);
  const user = userEvent.setup();
  const openStore = async () => store;
  render(<App openStore={openStore} today={today} />);
  await screen.findByRole('button', { name: /돈 나누기/ });
  return user;
}
const press = (user: ReturnType<typeof userEvent.setup>, name: string | RegExp) => user.click(screen.getByRole('button', { name }));
const sheet = () => screen.findByRole('dialog');
const type = async (user: ReturnType<typeof userEvent.setup>, label: string, text: string) => {
  const input = within(await sheet()).getByLabelText(label);
  await user.clear(input);
  await user.type(input, text);
};
const saveSheet = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(within(await sheet()).getByRole('button', { name: '저장하기' }));
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
};

describe('첫 달 돈 나누기', () => {
  it('수입과 카테고리를 적고 저장하면 홈에 나머지가 생활비로 보이고, 저장된다', async () => {
    const user = await start();
    expect(screen.getByText('이번 달 돈을 나눠 볼까요?')).toBeInTheDocument();
    await press(user, '11월 돈 나누기');
    expect(screen.getByRole('button', { name: '저장하기' })).toBeDisabled();

    await press(user, '수입 추가');
    await type(user, '이름', '월급');
    await type(user, '금액', '2500000');
    expect(screen.getByLabelText('금액')).toHaveValue('2,500,000원');
    await saveSheet(user);

    await press(user, '카테고리 추가');
    expect(within(await sheet()).getByRole('button', { name: '불러오기' })).toBeDisabled();
    await type(user, '이름', '기차비');
    expect(screen.getByRole('button', { name: '아이콘 고르기, 지금은 기차비' })).toBeInTheDocument();
    await type(user, '넣을 돈', '100000');
    await type(user, '지난달 남은 돈', '15000');
    await saveSheet(user);
    expect(screen.getByRole('button', { name: /나머지는 생활비 ?2,400,000원/ })).toBeInTheDocument();
    expect(screen.getByText('지난달 남은 돈 15,000원')).toBeInTheDocument();

    await press(user, '카테고리 추가');
    await type(user, '이름', '비상금');
    await type(user, '지난달 남은 돈', '170000');
    await saveSheet(user);
    expect(screen.getByText('채울 돈 30,000원')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /나머지는 생활비 ?2,400,000원/ })).toBeInTheDocument();

    await press(user, '저장하기');
    expect(await screen.findByText('13일 동안 하루 184,600원씩')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /기차비.*115,000원 남음/ })).toBeInTheDocument();
    expect((await store.read()).categories.map((c) => c.kind)).toEqual(['normal', 'fund']);
  });
});

describe('돈 나누기 고치기', () => {
  it('수입보다 많이 나누면 알려 주고 저장을 막는다', async () => {
    const user = await start(november());
    await press(user, '11월 돈 나누기');
    await press(user, /저금/);
    await type(user, '넣을 돈', '1750000');
    await saveSheet(user);
    expect(screen.getByText('100,000원 많아요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '저장하기' })).toBeDisabled();
  });

  it('이미 있는 이름은 저장할 수 없다', async () => {
    const user = await start(november());
    await press(user, '11월 돈 나누기');
    await press(user, '카테고리 추가');
    await type(user, '이름', '기차비');
    await type(user, '넣을 돈', '1000');
    expect(screen.getByText('이미 있는 이름이에요. 다른 이름을 적어 주세요')).toBeInTheDocument();
    expect(within(await sheet()).getByRole('button', { name: '저장하기' })).toBeDisabled();
  });

  it('고치다가 뒤로 가면 묻고, 나가면 저장하지 않는다', async () => {
    const user = await start(november());
    await press(user, '11월 돈 나누기');
    await press(user, /월급/);
    await type(user, '금액', '3000000');
    await saveSheet(user);
    await press(user, '뒤로');
    const ask = await screen.findByRole('alertdialog', { name: '저장하지 않고 나갈까요?' });
    await user.click(within(ask).getByRole('button', { name: '나가기' }));
    expect(await screen.findByText('800,000원')).toBeInTheDocument();
    expect((await store.read()).plans[0]!.incomes[0]!.amount).toBe(2_500_000);
  });

  it('안 고쳤으면 묻지 않고 나간다', async () => {
    const user = await start(november());
    await press(user, '11월 돈 나누기');
    await press(user, '뒤로');
    expect(await screen.findByRole('button', { name: '쓴 돈 적기' })).toBeInTheDocument();
  });

  it('쓴 기록이 있는 카테고리는 다음 달부터 지우고, 계속 쓰기로 되돌린다', async () => {
    const user = await start(november([spend('category', 'train', 64_000)]));
    await press(user, '11월 돈 나누기');
    await press(user, /기차비/);
    await user.click(within(await sheet()).getByRole('button', { name: '지우기' }));
    const ask = await screen.findByRole('alertdialog', { name: '기차비를 12월부터 지울까요?' });
    expect(ask).toHaveTextContent('11월에 쓴 64,000원은 그대로 남아요');
    expect(ask).toHaveTextContent('남은 51,000원은 12월 생활비에 더해요');
    await user.click(within(ask).getByRole('button', { name: '지우기' }));
    expect(await screen.findByText('11월까지만 써요')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
    await press(user, /기차비.*11월까지만/);
    await user.click(within(await sheet()).getByRole('button', { name: '계속 쓰기' }));
    await waitFor(() => expect(screen.queryByText('11월까지만 써요')).toBeNull());
  });
});

describe('새 달', () => {
  it('지난달 남은 돈을 불러오면 생활비에 더해진다', async () => {
    const user = await start(november([spend('item', 'food', 770_000)]), '2026-12-01');
    await press(user, '12월 돈 나누기');
    await press(user, '수입 추가');
    await type(user, '이름', '월급');
    await type(user, '금액', '1000000');
    await saveSheet(user);
    await press(user, /나머지는 생활비/);
    await user.click(within(await sheet()).getByRole('button', { name: '불러오기' }));
    await saveSheet(user);
    expect(screen.getByRole('button', { name: /1,030,000원 ?지난달 남은 돈 30,000원을 더했어요/ })).toBeInTheDocument();
  });

  it('지난달을 골라 볼 수 있다', async () => {
    const user = await start(november([spend('item', 'food', 770_000)]), '2026-12-01');
    await press(user, '12월, 다른 달 보기');
    await user.click(within(await sheet()).getByRole('button', { name: /2026년 11월/ }));
    expect(await screen.findByText('하루 25,600원씩 썼어요')).toBeInTheDocument();
  });
});

describe('비상금', () => {
  it('넘게 쓴 뒤 30,000원을 빼면 7,000원이 남는다', async () => {
    const user = await start(november([spend('item', 'food', 823_000)]));
    expect(screen.getByText('비상금에서 금액을 빼 주세요')).toBeInTheDocument();
    await press(user, /비상금.*남음/);
    await type(user, '빼서 쓸 돈', '30000');
    expect(screen.getByText('모자란 23,000원을 먼저 채워요')).toBeInTheDocument();
    await saveSheet(user);
    expect(screen.getByText('비상금에서 30,000원을 더했어요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /남은 생활비 ?7,000원/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /채울 돈 30,000원.*170,000원 남음/ })).toBeInTheDocument();
  });

  it('가지고 있는 돈보다 많이 뺄 수 없다', async () => {
    const user = await start(november([], { fundMoves: [put(50_000)] }));
    await press(user, /비상금.*남음/);
    await type(user, '빼서 쓸 돈', '60000');
    expect(screen.getByText('50,000원까지 뺄 수 있어요')).toBeInTheDocument();
    expect(within(await sheet()).getByRole('button', { name: '저장하기' })).toBeDisabled();
  });

  it('저장하지 못하면 알려 주고 적은 금액을 남긴다', async () => {
    const user = await start(november());
    store.commit = () => Promise.reject(new Error('quota'));
    await press(user, /비상금.*남음/);
    await type(user, '빼서 쓸 돈', '30000');
    await user.click(within(await sheet()).getByRole('button', { name: '저장하기' }));
    expect(await screen.findByText('저장하지 못했어요. 적은 내용은 그대로 있어요')).toBeInTheDocument();
    expect(screen.getByLabelText('빼서 쓸 돈')).toHaveValue('30,000원');
  });
});

it('불러오지 못하면 다시 시도할 수 있다', async () => {
  const good = await openIdbStore(`app-test-${n++}`);
  await good.restore(november());
  let tries = 0;
  const openStore = async () => {
    if (tries++ === 0) throw new Error('blocked');
    return good;
  };
  const user = userEvent.setup();
  render(<App openStore={openStore} today="2026-11-18" />);
  await user.click(await screen.findByRole('button', { name: '다시 시도하기' }));
  expect(await screen.findByText('남은 생활비')).toBeInTheDocument();
});

it('금액 칸에서 지우면 마지막 숫자가 지워진다', async () => {
  const user = await start(november());
  await press(user, /비상금.*남음/);
  await type(user, '넣을 돈', '5900');
  await user.type(screen.getByLabelText('넣을 돈'), '{Backspace}');
  expect(screen.getByLabelText('넣을 돈')).toHaveValue('590원');
});

describe('쓴 돈 적기', () => {
  const amount = async (user: ReturnType<typeof userEvent.setup>, keys: string[]) => {
    for (const key of keys) await user.click(within(await sheet()).getByRole('button', { name: key }));
  };
  const chip = async (user: ReturnType<typeof userEvent.setup>, group: string, name: string) => user.click(within(within(await sheet()).getByRole('group', { name: group })).getByRole('button', { name }));
  const chips = async (group: string) => within(within(await sheet()).getByRole('group', { name: group })).getAllByRole('button').map((b) => b.textContent);
  const button = async (name: string | RegExp) => within(await sheet()).getByRole('button', { name });
  const write = async (user: ReturnType<typeof userEvent.setup>, group: string, label: string, text: string) => {
    await chip(user, group, '직접 적기');
    await type(user, label, text);
    await user.click(await button('확인'));
  };

  it('처음에는 직접 적기만 보이고, 항목 · 메모 · 금액을 모두 적으면 저장된다', async () => {
    const user = await start(november([], { items: [] }));
    await press(user, '쓴 돈 적기');
    expect(await chips('항목')).toEqual(['직접 적기']);
    expect(await chips('메모')).toEqual(['직접 적기']);

    await write(user, '항목', '항목 이름', '카페');
    expect(await chips('항목')).toEqual(['카페', '직접 적기']);
    await amount(user, ['5', '9', '00', '0', '지우기']);
    expect(await sheet()).toHaveTextContent('5,900원');
    expect(await button('저장하기')).toBeDisabled();
    expect(await button('저장하고 더 적기')).toBeDisabled();

    await write(user, '메모', '메모', '라떼');
    await saveSheet(user);
    expect(await screen.findByText('카페 5,900원을 적었어요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /남은 생활비 ?794,100원/ })).toBeInTheDocument();
    const saved = await store.read();
    expect(saved.items[0]).toMatchObject({ name: '카페', icon: '커피' });
    expect(saved.expenses[0]).toMatchObject({ date: '2026-11-18', memo: '라떼', amount: 5_900 });
  });

  it('이미 있는 이름을 적으면 아이콘은 못 바꾸고 그 항목이 골라진다', async () => {
    const user = await start(november([spend('item', 'food', 1000)]));
    await press(user, '쓴 돈 적기');
    await chip(user, '항목', '직접 적기');
    await type(user, '항목 이름', '카페');
    expect(within(await sheet()).queryByRole('button', { name: /아이콘 고르기/ })).toBeNull();
    await user.click(await button('확인'));
    expect(await button('카페')).toHaveAttribute('aria-pressed', 'true');
    expect((await chips('항목')).filter((c) => c === '카페')).toHaveLength(1);
  });

  it('비상금은 여기서 적을 수 없다', async () => {
    const user = await start(november());
    await press(user, '쓴 돈 적기');
    await chip(user, '항목', '직접 적기');
    await type(user, '항목 이름', '비상금');
    expect(screen.getByText('비상금은 홈의 비상금에서 빼 주세요')).toBeInTheDocument();
    expect(await button('확인')).toBeDisabled();
  });

  it('저장하고 더 적기를 누르면 저장하고, 날짜만 남기고 비운다', async () => {
    const user = await start(november([spend('item', 'cafe', 1000, '2026-11-01', '라떼')]));
    await press(user, '쓴 돈 적기');
    await user.click(await button(/오늘/));
    await user.click(await button(/11월 17일/));
    await screen.findByRole('button', { name: '11월 17일' });
    await chip(user, '항목', '카페');
    await chip(user, '메모', '라떼');
    await amount(user, ['7', '00']);
    await user.click(await button('저장하고 더 적기'));
    expect(await screen.findByText('카페 700원을 적었어요')).toBeInTheDocument();
    expect(await button('카페')).toHaveAttribute('aria-pressed', 'false');
    expect(await sheet()).toHaveTextContent('0원');
    expect(await button(/11월 17일/)).toBeInTheDocument();
    expect((await store.read()).expenses.at(-1)!.date).toBe('2026-11-17');
  });

  it('항목을 바꾸면 그 항목에 없던 메모는 풀린다', async () => {
    const user = await start(november([spend('item', 'cafe', 1, '2026-11-01', '라떼'), spend('item', 'food', 1, '2026-11-01', '저녁')]));
    await press(user, '쓴 돈 적기');
    await chip(user, '항목', '카페');
    await chip(user, '메모', '라떼');
    await chip(user, '항목', '식비');
    expect(await chips('메모')).toEqual(['저녁', '직접 적기']);
  });

  it('카테고리를 펼친 채 누르면 그 카테고리가 맨 앞에 골라져 있다', async () => {
    const user = await start(november([spend('item', 'cafe', 1)]));
    await press(user, /저금.*남음/);
    await press(user, '쓴 돈 적기');
    expect((await chips('항목'))[0]).toBe('저금');
    expect(await button('저금')).toHaveAttribute('aria-pressed', 'true');
  });

  it('적다가 닫고 다시 열면 처음부터 시작한다', async () => {
    const user = await start(november());
    await press(user, '쓴 돈 적기');
    await amount(user, ['5']);
    await user.click(await button('닫기'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await press(user, '쓴 돈 적기');
    expect(await sheet()).not.toHaveTextContent('5원');
  });

  it('지난달을 보면서 적으면 그 달의 마지막 날로 시작하고, 내일은 고를 수 없다', async () => {
    const user = await start(november([spend('item', 'cafe', 1, '2026-11-01', '라떼')]), '2026-12-02');
    await press(user, '12월, 다른 달 보기');
    await user.click(within(await sheet()).getByRole('button', { name: /2026년 11월/ }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await press(user, '쓴 돈 적기');
    await user.click(await button(/11월 30일/));
    await user.click(await button('다음 달'));
    expect(await button(/12월 3일/)).toHaveAttribute('aria-disabled', 'true');
    await user.click(await button('닫기'));
    expect(await button(/11월 30일/)).toBeInTheDocument();
  });

  it('저장하지 못하면 적은 내용을 남긴다', async () => {
    const user = await start(november([spend('item', 'cafe', 1, '2026-11-01', '라떼')]));
    store.commit = () => Promise.reject(new Error('quota'));
    await press(user, '쓴 돈 적기');
    await chip(user, '항목', '카페');
    await chip(user, '메모', '라떼');
    await amount(user, ['5', '00']);
    await user.click(await button('저장하기'));
    expect(await screen.findByText('저장하지 못했어요. 적은 내용은 그대로 있어요')).toBeInTheDocument();
    expect(await sheet()).toHaveTextContent('500원');
  });
});

describe('내역', () => {
  const book = () => november([spend('item', 'food', 96_000, '2026-11-02', '저녁'), spend('item', 'cafe', 34_000, '2026-11-18', '라떼'), spend('category', 'auto', 400_000, '2026-11-01', '월세')]);
  const confirm = async (user: ReturnType<typeof userEvent.setup>, name: string, button: string) => {
    const ask = await screen.findByRole('alertdialog', { name });
    await user.click(within(ask).getByRole('button', { name: button }));
    await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull());
  };

  it('이번 달 쓴 생활비를 누르면 항목 블록이 보이고, 블록을 누르면 그 항목의 내역이 열린다', async () => {
    const user = await start(book());
    await press(user, /이번 달 쓴 생활비/);
    expect(await screen.findByRole('heading', { name: '생활비 내역' })).toBeInTheDocument();
    expect(screen.getByText('670,000원 남았어요')).toBeInTheDocument();
    await press(user, '식비 96,000원, 12%');
    expect(await screen.findByText('한 달 생활비의 12%를 썼어요')).toBeInTheDocument();
    await press(user, '뒤로');
    await press(user, '카페 34,000원, 4%');
    await press(user, '뒤로');
    await screen.findByRole('heading', { name: '생활비 내역' });
    await press(user, '뒤로');
    expect(await screen.findByText('남은 생활비')).toBeInTheDocument();
  });

  it('아직 쓴 돈이 없으면 안내를 보여 준다', async () => {
    const user = await start(november());
    await press(user, /이번 달 쓴 생활비/);
    expect(await screen.findByText('쓴 돈을 적으면 항목별로 쌓여요')).toBeInTheDocument();
  });

  it('넘게 썼으면 얼마나 넘었는지 알려 준다', async () => {
    const user = await start(november([spend('item', 'food', 832_000)]));
    await press(user, /이번 달 쓴 생활비/);
    expect(await screen.findByText('11월에 쓴 생활비 · 32,000원 넘게 썼어요')).toBeInTheDocument();
  });

  it('적은 내용의 메모 · 금액 · 날짜를 고친다', async () => {
    const user = await start(book());
    await press(user, /^식비/);
    await press(user, /저녁.*11월 2일.*96,000원/);
    await type(user, '메모', '회식');
    await type(user, '금액', '50000');
    await user.click(within(await sheet()).getByRole('button', { name: /^날짜/ }));
    await user.click(within(await sheet()).getByRole('button', { name: /11월 3일/ }));
    await within(await sheet()).findByRole('button', { name: /^날짜 ?11월 3일/ });
    await saveSheet(user);
    expect(screen.getByText('적은 내용을 고쳤어요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /회식.*11월 3일.*50,000원/ })).toBeInTheDocument();
    expect((await store.read()).expenses.find((e) => e.memo === '회식')).toMatchObject({ amount: 50_000, date: '2026-11-03' });
  });

  it('적은 기록을 확인하고 지운다', async () => {
    const user = await start(book());
    await press(user, /^식비/);
    await press(user, /저녁.*96,000원/);
    await user.click(within(await sheet()).getByRole('button', { name: '지우기' }));
    await confirm(user, '저녁 96,000원을 지울까요?', '지우기');
    expect(await screen.findByText('저녁 96,000원을 지웠어요')).toBeInTheDocument();
    expect(screen.getByText('아직 쓴 돈이 없어요')).toBeInTheDocument();
    expect((await store.read()).expenses).toHaveLength(2);
  });

  it('지우지 못하면 알려 주고 기록을 남긴다', async () => {
    const user = await start(book());
    store.commit = () => Promise.reject(new Error('quota'));
    await press(user, /^식비/);
    await press(user, /저녁.*96,000원/);
    await user.click(within(await sheet()).getByRole('button', { name: '지우기' }));
    await confirm(user, '저녁 96,000원을 지울까요?', '지우기');
    expect(await screen.findByText('지우지 못했어요. 다시 시도해 주세요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /저녁.*96,000원/ })).toBeInTheDocument();
  });

  it('옆으로 밀면 버튼이 나오고 고치기 창은 열리지 않으며, 다시 누르면 닫힌다', async () => {
    const user = await start(book());
    await press(user, /^식비/);
    const row = screen.getByRole('button', { name: /저녁.*96,000원/ });
    // jsdom 의 PointerEvent 에는 좌표가 없어 MouseEvent 로 보낸다
    const point = (name: string, clientX: number, clientY: number) => fireEvent(row, new MouseEvent(name, { bubbles: true, clientX, clientY }));
    const drag = (from: number, to: number) => {
      point('pointerdown', from, 10);
      point('pointermove', (from + to) / 2, 10);
      point('pointermove', to, 12);
      point('pointerup', to, 12);
      fireEvent.click(row);
    };
    const actions = () => screen.getByLabelText('저녁 지우기').parentElement!;
    expect(actions()).toHaveAttribute('inert');
    drag(300, 180);
    expect(actions()).not.toHaveAttribute('inert');
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(row);
    expect(actions()).toHaveAttribute('inert');
    expect(screen.queryByRole('dialog')).toBeNull();
    drag(300, 180);
    await user.click(screen.getByLabelText('저녁 지우기'));
    expect(await screen.findByRole('alertdialog', { name: '저녁 96,000원을 지울까요?' })).toBeInTheDocument();
  });

  it('바뀐 게 없어도 저장하기를 누를 수 있고, 고쳤다고 알리지 않고 닫힌다', async () => {
    const user = await start(book());
    const before = await store.read();
    const saveAsIs = async () => {
      await saveSheet(user);
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
      expect(screen.queryByText(/고쳤어요/)).toBeNull();
    };
    await press(user, '11월 돈 나누기');
    await press(user, /저금/);
    await saveAsIs();
    await press(user, /나머지는 생활비/);
    await saveAsIs();
    await press(user, '뒤로');
    await press(user, /^식비/);
    await press(user, /저녁.*11월 2일.*96,000원/);
    await saveAsIs();
    await press(user, '항목 고치기');
    await saveAsIs();
    expect(await store.read()).toEqual(before);
  });

  it('항목 이름을 고치고, 겹치는 이름은 막는다', async () => {
    const user = await start(book());
    await press(user, /^카페/);
    await press(user, '항목 고치기');
    await type(user, '이름', '식비');
    expect(screen.getByText('이미 있는 이름이에요. 다른 이름을 적어 주세요')).toBeInTheDocument();
    await type(user, '이름', '카페 간식');
    await saveSheet(user);
    expect(screen.getByRole('heading', { name: '카페 간식' })).toBeInTheDocument();
    expect(screen.getByText('항목을 고쳤어요')).toBeInTheDocument();
  });

  it('항목을 지우면 기록은 남고 연필과 쓰레기통이 사라진다', async () => {
    const user = await start(book());
    await press(user, /^카페/);
    await press(user, '항목 지우기');
    await confirm(user, '카페를 지울까요?', '지우기');
    expect(await screen.findByText('카페를 지웠어요')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '항목 고치기' })).toBeNull();
    expect(screen.getByRole('button', { name: /라떼.*34,000원/ })).toBeInTheDocument();
  });

  it('펼친 카테고리의 줄을 누르면 그 메모의 내역이 열리고, 돌아오면 펼친 채로 있다', async () => {
    const user = await start(book());
    await press(user, /자동이체.*남음/);
    await press(user, /^월세/);
    expect(await screen.findByText('자동이체의 53%를 썼어요')).toBeInTheDocument();
    await press(user, '쓴 돈 적기');
    expect(within(await sheet()).getByRole('button', { name: '자동이체' })).toHaveAttribute('aria-pressed', 'true');
    expect(within(await sheet()).getByRole('button', { name: '월세' })).toHaveAttribute('aria-pressed', 'true');
    await user.click(within(await sheet()).getByRole('button', { name: '닫기' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await press(user, '뒤로');
    expect(await screen.findByRole('region', { name: '자동이체' })).toBeInTheDocument();
  });
});

describe('백업', () => {
  const share = vi.fn<(data: { files: File[] }) => Promise<void>>();
  beforeEach(() => {
    localStorage.clear();
    share.mockReset().mockResolvedValue();
    Object.assign(navigator, { share, canShare: () => true });
  });
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'share');
    Reflect.deleteProperty(navigator, 'canShare');
  });
  const choose = async (user: ReturnType<typeof userEvent.setup>, text: string) => {
    await press(user, '백업');
    await sheet();
    await user.upload(screen.getByLabelText('백업 파일 고르기'), new File([text], '가계부-백업.json', { type: 'application/json' }));
  };
  const october = () => makeBackup(november([spend('item', 'cafe', 5_000)]), '2026-11-01');

  it('백업 파일을 저장하면 마지막 백업 날짜가 남는다', async () => {
    const user = await start(november());
    await press(user, '백업');
    await user.click(within(await sheet()).getByRole('button', { name: /백업 파일 저장하기.*아직 백업하지 않았어요/ }));
    expect(await screen.findByText('백업 파일을 저장했어요')).toBeInTheDocument();
    expect(share.mock.calls[0]![0].files[0]!.name).toBe('가계부-백업-2026-11-18.json');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await press(user, '백업');
    expect(within(await sheet()).getByText('마지막 백업 11월 18일')).toBeInTheDocument();
  });

  it('저장하다 닫으면 백업한 것으로 치지 않는다', async () => {
    share.mockRejectedValue(new DOMException('', 'AbortError'));
    const user = await start(november());
    await press(user, '백업');
    await user.click(within(await sheet()).getByRole('button', { name: /백업 파일 저장하기/ }));
    expect(within(await sheet()).getByText('아직 백업하지 않았어요')).toBeInTheDocument();
    expect(screen.queryByText('백업 파일을 저장했어요')).toBeNull();
  });

  it('불러오기 전에 묻고, 불러오면 기록이 통째로 바뀐다', async () => {
    const user = await start(november([spend('item', 'food', 96_000)]));
    await choose(user, october());
    const ask = await screen.findByRole('alertdialog', { name: '이 백업을 불러올까요?' });
    expect(within(ask).getByText('지금 기록은 사라지고 11월 1일 백업으로 바뀌어요')).toBeInTheDocument();
    expect((await store.read()).expenses[0]!.amount).toBe(96_000);
    await user.click(within(ask).getByRole('button', { name: '불러오기' }));
    expect(await screen.findByText('백업을 불러왔어요')).toBeInTheDocument();
    expect((await store.read()).expenses.map((e) => e.amount)).toEqual([5_000]);
    expect(screen.getByRole('button', { name: /^카페/ })).toBeInTheDocument();
  });

  it('기록이 없는 새 휴대폰에서는 묻지 않고 바로 불러온다', async () => {
    const user = await start();
    await press(user, '백업');
    expect(within(await sheet()).getByRole('button', { name: /백업 파일 저장하기/ })).toBeDisabled();
    await user.click(within(await sheet()).getByRole('button', { name: '닫기' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    await choose(user, october());
    expect(await screen.findByText('백업을 불러왔어요')).toBeInTheDocument();
    expect(screen.getByText('남은 생활비')).toBeInTheDocument();
  });

  it('다른 파일이면 알려 주고 기록을 그대로 둔다', async () => {
    const user = await start(november([spend('item', 'food', 96_000)]));
    await choose(user, '{"hello":1}');
    expect(await screen.findByText('가계부 백업 파일을 골라 주세요')).toBeInTheDocument();
    expect((await store.read()).expenses).toHaveLength(1);
  });

  it('불러오지 못하면 지금 기록이 그대로 있다고 알려 준다', async () => {
    const user = await start(november([spend('item', 'food', 96_000)]));
    store.restore = () => Promise.reject(new Error('quota'));
    await choose(user, october());
    await user.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: '불러오기' }));
    expect(await screen.findByText('불러오지 못했어요. 지금 기록은 그대로 있어요')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^식비/ })).toBeInTheDocument();
  });
});
