import { CircleCheck, CircleX } from 'lucide-react';
import { toast } from 'white-ds';

export const notify = (message: string) => toast({ message, icon: <CircleCheck /> });
export const notifyFailed = (message: string) => toast({ message, icon: <CircleX /> });
export const notifyRemoveFailed = () => notifyFailed('지우지 못했어요. 다시 시도해 주세요');
export const notifySaveFailed = () => notifyFailed('저장하지 못했어요. 적은 내용은 그대로 있어요');
