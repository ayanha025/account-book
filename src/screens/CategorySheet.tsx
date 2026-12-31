import { useState } from 'react';
import { BottomSheet, Button, TextField } from 'white-ds';
import type { Category } from '../domain/types';
import { iconFor } from '../icons/icons';
import { CarryField } from '../ui/CarryField';
import { IconGrid, IconPickButton } from '../ui/IconPicker';
import { WonField } from '../ui/WonField';

export type CategoryInput = { name: string; icon: string; amount: number; carry: number };

type Props = {
  open: boolean;
  /** null 이면 새로 추가 */
  category: Category | null;
  share: { amount: number; carry: number };
  /** 지난달 남은 돈. 기록이 없으면 null */
  left: number | null;
  /** '11월까지만 써요…' */
  ending?: string;
  /** 쓸 수 없는 이름이면 까닭 */
  nameError: (name: string) => string | undefined;
  onClose: () => void;
  onSave: (input: CategoryInput) => void;
  onRemove: () => void;
  onKeep: () => void;
};

export function CategorySheet({ open, category, share, left, ending, nameError, onClose, onSave, onRemove, onKeep }: Props) {
  const [name, setName] = useState(category?.name ?? '');
  const [picked, setPicked] = useState<string | null>(category?.icon ?? null);
  const [amount, setAmount] = useState(share.amount);
  const [carry, setCarry] = useState(share.carry);
  const [picking, setPicking] = useState(false);

  const trimmed = name.trim();
  const icon = picked ?? (trimmed ? iconFor(trimmed) : null);
  const error = trimmed ? nameError(trimmed) : undefined;
  // 고칠 때 바뀐 게 없으면 저장하기는 닫기만 한다. 새로 추가할 때는 돈을 적어야 누를 수 있다
  const changed = category ? trimmed !== category.name || icon !== category.icon || amount !== share.amount || carry !== share.carry : amount > 0 || carry > 0;
  const closePicker = () => setPicking(false);

  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={category ? category.name : '카테고리 추가'}
      description={ending}
      className={picking ? 'sheet-picking' : undefined}
      footer={
        <>
          <div className="sheet-buttons">
            {category && (
              <Button size="lg" variant="tertiary" onClick={ending ? onKeep : onRemove}>
                {ending ? '계속 쓰기' : '지우기'}
              </Button>
            )}
            <Button size="lg" disabled={!trimmed || !!error || (!category && !changed)} onClick={() => (changed ? onSave({ name: trimmed, icon: icon ?? '기타', amount, carry }) : onClose())}>
              저장하기
            </Button>
          </div>
          {picking && <IconGrid name={trimmed} value={icon} onPick={setPicked} />}
        </>
      }
    >
      <div className="fields" onFocus={(e) => e.target instanceof HTMLInputElement && closePicker()}>
        <div className="name-row">
          <TextField label="이름" placeholder="예: 여행" maxLength={20} autoComplete="off" value={name} errorText={error} onChange={(e) => setName(e.target.value)} />
          <IconPickButton icon={icon} open={picking} onClick={() => setPicking((p) => !p)} />
        </div>
        <WonField label="넣을 돈" value={amount} onValue={setAmount} />
        <CarryField value={carry} onValue={setCarry} left={left} hint={category ? undefined : '처음이라 불러올 기록이 없어요'} />
      </div>
    </BottomSheet>
  );
}
