import { useState } from 'react';
import { BottomSheet, Button } from 'white-ds';
import { CarryField } from '../ui/CarryField';

export function LivingSheet({ open, carry, left, onClose, onSave }: { open: boolean; carry: number; left: number | null; onClose: () => void; onSave: (carry: number) => void }) {
  const [value, setValue] = useState(carry);
  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="생활비"
      footer={
        <Button size="lg" fullWidth onClick={() => (value === carry ? onClose() : onSave(value))}>
          저장하기
        </Button>
      }
    >
      <CarryField value={value} onValue={setValue} left={left} hint="처음이라 불러올 기록이 없어요" />
    </BottomSheet>
  );
}
