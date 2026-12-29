import { useState } from 'react';
import { BottomSheet, Button, TextField } from 'white-ds';
import type { Income } from '../domain/types';
import { WonField } from '../ui/WonField';

type Props = { open: boolean; income: Income | null; onClose: () => void; onSave: (input: { name: string; amount: number }) => void; onRemove: () => void };

export function IncomeSheet({ open, income, onClose, onSave, onRemove }: Props) {
  const [name, setName] = useState(income?.name ?? '');
  const [amount, setAmount] = useState(income?.amount ?? 0);
  const ready = name.trim() !== '' && amount > 0;
  const save = (
    <Button size="lg" fullWidth disabled={!ready} onClick={() => onSave({ name: name.trim(), amount })}>
      저장하기
    </Button>
  );
  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title={income ? income.name : '수입 추가'}
      footer={
        income ? (
          <>
            <Button size="lg" variant="tertiary" onClick={onRemove}>
              지우기
            </Button>
            {save}
          </>
        ) : (
          save
        )
      }
    >
      <div className="fields">
        <TextField label="이름" placeholder="예: 용돈" maxLength={20} autoComplete="off" value={name} onChange={(e) => setName(e.target.value)} />
        <WonField label="금액" value={amount} onValue={setAmount} />
      </div>
    </BottomSheet>
  );
}
