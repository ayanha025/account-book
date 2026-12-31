import { useState } from 'react';
import { BottomSheet, Button, TextField } from 'white-ds';
import type { Item } from '../domain/types';
import { IconGrid, IconPickButton } from '../ui/IconPicker';

type Props = { open: boolean; item: Item; nameError: (name: string) => string | undefined; onClose: () => void; onSave: (input: { name: string; icon: string }) => Promise<void> };

/** 항목 고치기. 아이콘은 이미 골라 둔 것이라 이름을 바꿔도 저절로 바뀌지 않는다 */
export function ItemSheet({ open, item, nameError, onClose, onSave }: Props) {
  const [name, setName] = useState(item.name);
  const [icon, setIcon] = useState(item.icon);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);
  const trimmed = name.trim();
  const error = trimmed ? nameError(trimmed) : undefined;
  return (
    <BottomSheet
      open={open}
      onOpenChange={(o) => !o && onClose()}
      title="항목 고치기"
      className={picking ? 'sheet-picking' : undefined}
      footer={
        <>
          <Button
            size="lg"
            fullWidth
            loading={saving}
            disabled={!trimmed || !!error}
            onClick={async () => {
              if (trimmed === item.name && icon === item.icon) return onClose(); // 바뀐 게 없으면 고쳤다고 알리지 않고 닫기만 한다
              setSaving(true);
              await onSave({ name: trimmed, icon });
              setSaving(false);
            }}
          >
            저장하기
          </Button>
          {picking && <IconGrid name={trimmed} value={icon} onPick={setIcon} />}
        </>
      }
    >
      <div className="name-row">
        <TextField label="이름" placeholder="예: 카페" maxLength={20} autoComplete="off" value={name} errorText={error} onFocus={() => setPicking(false)} onChange={(e) => setName(e.target.value)} />
        <IconPickButton icon={icon} open={picking} onClick={() => setPicking((p) => !p)} />
      </div>
    </BottomSheet>
  );
}
