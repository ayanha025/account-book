import { ICONS } from '../icons/icons';
import './spend-icon.css';

const files = import.meta.glob<string>('../icons/svg/*.svg', { eager: true, query: '?url', import: 'default' });
const byName = new Map(ICONS.map((info, i) => [info.name, { tint: info.tint, url: files[`../icons/svg/${String(i).padStart(3, '0')}.svg`] }]));
const lookup = (name: string) => byName.get(name) ?? byName.get('기타')!;

/** 이름이 옆에 있으니 그림은 읽지 않는다 */
export const SpendPicture = ({ name, size }: { name: string; size: number }) => <img src={lookup(name).url} alt="" width={size} height={size} draggable={false} />;

/** 동그란 바탕 위의 아이콘. md 32 · lg 36 */
export const SpendIcon = ({ name, size = 'md' }: { name: string; size?: 'md' | 'lg' }) => (
  <span className="spend-icon" data-size={size} data-tint={lookup(name).tint}>
    <SpendPicture name={name} size={size === 'lg' ? 20 : 18} />
  </span>
);
