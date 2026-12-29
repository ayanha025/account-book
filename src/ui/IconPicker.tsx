import { Plus } from 'lucide-react';
import { useEffect, useMemo, useRef } from 'react';
import { sortedIcons } from '../icons/icons';
import { SpendPicture } from './SpendIcon';
import './icon-picker.css';

/** 이름 칸 오른쪽의 동그란 버튼 */
export const IconPickButton = ({ icon, open, fixed, onClick }: { icon: string | null; open: boolean; /** 이미 있는 항목이라 보여 주기만 한다 */ fixed?: boolean; onClick: () => void }) => fixed ? (
  <span className="icon-pick">{icon && <SpendPicture name={icon} size={28} />}</span>
) : (
  <button type="button" className="icon-pick" aria-label={icon ? `아이콘 고르기, 지금은 ${icon}` : '아이콘 고르기'} aria-expanded={open} onClick={onClick}>
    {icon && <SpendPicture name={icon} size={28} />}
    <span className="icon-pick__plus" aria-hidden="true">
      <Plus />
    </span>
  </button>
);

/** 글자판 자리에 열리는 아이콘 모음 */
export function IconGrid({ name, value, onPick }: { name: string; value: string | null; onPick: (icon: string) => void }) {
  const icons = useMemo(() => sortedIcons(name), [name]);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.scrollTo?.({ top: 0 });
  }, [name]);
  return (
    <div className="icon-grid" ref={box} role="radiogroup" aria-label="아이콘 모음">
      {icons.map((icon) => (
        <button key={icon} type="button" role="radio" aria-checked={icon === value} aria-label={icon} className="icon-grid__cell" onClick={() => onPick(icon)}>
          <SpendPicture name={icon} size={32} />
        </button>
      ))}
    </div>
  );
}
