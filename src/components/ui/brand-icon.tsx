import { Paper, PaperUpload, ShieldDone, Category, Search, Chart, Swap, User, Home, Notification, Setting, Wallet, Chat, Folder, ArrowLeft, Download, Show, Edit, Delete, Danger, Message, TwoUsers, TickSquare, TimeCircle, Plus, Send, Call, Location, ArrowRight, Upload, Logout, Calendar, Filter, Lock, Hide, type IconProps } from 'react-iconly';
import { cn } from '@/lib/utils';

const icons = { document: Paper, upload: PaperUpload, protection: ShieldDone, fleet: Category, search: Search, chart: Chart, endorsement: Swap, user: User, home: Home, notification: Notification, settings: Setting, wallet: Wallet, chat: Chat, folder: Folder, back: ArrowLeft, download: Download, show: Show, edit: Edit, delete: Delete, category: Category, danger: Danger, message: Message, users: TwoUsers, tick: TickSquare, time: TimeCircle, plus: Plus, send: Send, call: Call, location: Location, arrowRight: ArrowRight, uploadSimple: Upload, logout: Logout, calendar: Calendar, filter: Filter, lock: Lock, hide: Hide };
export type BrandIconName = keyof typeof icons;
export function BrandIcon({ name, className, filled = false }: { name: BrandIconName; className?: string; filled?: boolean }) {
  const Icon: React.ComponentType<IconProps> = icons[name];
  return <span aria-hidden="true" className={cn('inline-flex size-5 shrink-0 items-center justify-center [&_svg]:h-full [&_svg]:w-full', className)}><Icon set={filled ? 'bold' : 'light'} primaryColor="currentColor" size={20} /></span>;
}