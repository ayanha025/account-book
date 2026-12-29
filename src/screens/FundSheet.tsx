import { useState } from 'react';
import { BottomSheet, Button } from 'white-ds';
import { formatWon } from '../domain/money';
import { WonField } from '../ui/WonField';

type Props = {
  open: boolean;
  balance: number;
  /** 뺄 수 있는 가장 큰 금액 */
  max: number;
  toFill: number;
  /** 넘게 써서 아직 메우지 못한 돈 */
  short: number;
  onClose: () => void;
  onSave: (input: { pull: number; put: number }) => Promise<boolean>;
};

export function FundSheet({ open, balance, max, toFill, short, onClose, onSave }: Props) {
  const [pull, setPull] = useState(0);
  const [put, setPut] = useState(0);
  const [saving, setSaving] = useState(false);
  const tooMuch = pull > max;
  const save = async () => {
    setSaving(true);
    if (!(await onSave({ pull, put }))) setSaving(false);
  };
  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="비상금"
      footer={
        <Button size="lg" fullWidth loading={saving} disabled={tooMuch || (pull === 0 && put === 0)} onClick={save}>
          저장하기
        </Button>
      }
    >
      <div className="fields">
        <WonField label="가지고 있는 돈" value={balance} disabled />
        <WonField
          label="빼서 쓸 돈"
          value={pull}
          onValue={setPull}
          errorText={tooMuch ? `${formatWon(max)}까지 뺄 수 있어요` : undefined}
          helperText={pull > 0 && short > 0 ? `모자란 ${formatWon(short)}을 먼저 채워요` : undefined}
        />
        <WonField label="넣을 돈" value={put} onValue={setPut} placeholder={formatWon(toFill)} />
      </div>
    </BottomSheet>
  );
}
