import { Settings } from 'lucide-react';
import { useRef, useState } from 'react';
import { BottomSheet, Dialog, IconButton } from 'white-ds';
import { backupFileName, makeBackup, readBackup } from '../domain/backup';
import type { Book, Day } from '../domain/types';
import { useBook } from '../state/BookProvider';
import { notify, notifyFailed } from '../ui/notify';
import { saveFile } from '../ui/saveFile';
import { dayName } from '../ui/text';
import { useSheet } from '../ui/useSheet';

/** 마지막으로 백업한 날. 가계부 기록이 아니라 이 휴대폰의 일이라 따로 둔다 */
const KEY = 'account-book-backup-day';
const readDay = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
const writeDay = (day: Day) => {
  try {
    localStorage.setItem(KEY, day);
  } catch {
    // 날짜를 못 남겨도 백업 파일은 이미 저장됐다
  }
};

/** 홈 오른쪽 위 톱니바퀴: 백업 파일 저장하기 · 불러오기 */
export function Backup({ onRestored }: { onRestored: () => void }) {
  const { book, today, restore } = useBook();
  const sheet = useSheet<true>();
  const ask = useSheet<{ day: Day; book: Book }>();
  const picker = useRef<HTMLInputElement>(null);
  const [last, setLast] = useState(readDay);
  const empty = [book.categories, book.items, book.expenses, book.plans, book.fundMoves].every((list) => list.length === 0);
  const nameOf = (day: Day) => (day.slice(0, 4) === today.slice(0, 4) ? dayName(day) : `${day.slice(0, 4)}년 ${dayName(day)}`);
  const remember = (day: Day) => {
    writeDay(day);
    setLast(day);
  };

  const save = async () => {
    try {
      if ((await saveFile(backupFileName(today), makeBackup(book, today))) === 'cancelled') return;
    } catch {
      notifyFailed('백업 파일을 저장하지 못했어요. 다시 시도해 주세요');
      return;
    }
    remember(today);
    sheet.close();
    notify('백업 파일을 저장했어요');
  };

  const load = async (backup: { day: Day; book: Book }) => {
    try {
      await restore(backup.book);
    } catch {
      notifyFailed('불러오지 못했어요. 지금 기록은 그대로 있어요');
      return;
    }
    remember(backup.day);
    onRestored();
    notify('백업을 불러왔어요');
  };

  const pick = async (file: File) => {
    const backup = readBackup(await file.text().catch(() => ''));
    sheet.close();
    if (!backup) notifyFailed('가계부 백업 파일을 골라 주세요');
    else if (empty) await load(backup);
    else ask.show(backup);
  };

  return (
    <>
      <IconButton icon={<Settings />} aria-label="백업" onClick={() => sheet.show(true)} />
      <BottomSheet open={sheet.open} onOpenChange={(o) => !o && sheet.close()} title="백업">
        <ul className="months">
          <li>
            <button type="button" className="months__row" disabled={empty} onClick={() => void save()}>
              <span className="months__name">백업 파일 저장하기</span>
              <span className="months__spent">{empty ? '아직 기록이 없어요' : last ? `마지막 백업 ${nameOf(last)}` : '아직 백업하지 않았어요'}</span>
            </button>
          </li>
          <li>
            <button type="button" className="months__row" onClick={() => picker.current?.click()}>
              <span className="months__name">백업 파일 불러오기</span>
            </button>
          </li>
        </ul>
        <input
          ref={picker}
          type="file"
          hidden
          aria-label="백업 파일 고르기"
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = ''; // 같은 파일을 다시 골라도 알 수 있게
            if (file) void pick(file);
          }}
        />
      </BottomSheet>
      {ask.value && (
        <Dialog
          key={ask.key}
          className="ask"
          tone="danger"
          open={ask.open}
          onOpenChange={(o) => !o && ask.close()}
          cancelLabel="닫기"
          confirmLabel="불러오기"
          title="이 백업을 불러올까요?"
          description={`지금 기록은 사라지고 ${nameOf(ask.value.day)} 백업으로 바뀌어요`}
          onConfirm={() => void load(ask.value!)}
        />
      )}
    </>
  );
}
