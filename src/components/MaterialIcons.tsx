import type { ComponentType, HTMLAttributes } from 'react';

type MaterialIconProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children'> & {
  size?: number | string;
};

export type MaterialIconComponent = ComponentType<MaterialIconProps>;

function createMaterialIcon(glyph: string): MaterialIconComponent {
  const Icon: MaterialIconComponent = ({ size = 24, className, style, ...spanProps }) => (
    <span
      {...spanProps}
      aria-hidden={spanProps['aria-label'] ? undefined : true}
      className={`material-icons-round ${className || ''}`}
      style={{ fontSize: size, lineHeight: 1, ...style }}
    >
      {glyph}
    </span>
  );

  return Icon;
}

export const Activity = createMaterialIcon('analytics');
export const AlertTriangle = createMaterialIcon('warning');
export const ArrowLeft = createMaterialIcon('arrow_back');
export const ArrowRight = createMaterialIcon('arrow_forward');
export const BadgeCheck = createMaterialIcon('verified');
export const Bell = createMaterialIcon('notifications');
export const Bookmark = createMaterialIcon('bookmark');
export const Brain = createMaterialIcon('psychology');
export const Building2 = createMaterialIcon('apartment');
export const Check = createMaterialIcon('check');
export const CheckCircle2 = createMaterialIcon('check_circle');
export const ClipboardCheck = createMaterialIcon('assignment_turned_in');
export const Clock3 = createMaterialIcon('schedule');
export const Copy = createMaterialIcon('content_copy');
export const Eye = createMaterialIcon('visibility');
export const EyeOff = createMaterialIcon('visibility_off');
export const FileText = createMaterialIcon('description');
export const Gauge = createMaterialIcon('speed');
export const HeartPulse = createMaterialIcon('monitor_heart');
export const Home = createMaterialIcon('home');
export const Inbox = createMaterialIcon('inbox');
export const Info = createMaterialIcon('info');
export const LayoutDashboard = createMaterialIcon('dashboard');
export const LogOut = createMaterialIcon('logout');
export const MapPin = createMaterialIcon('location_on');
export const Menu = createMaterialIcon('menu');
export const Pencil = createMaterialIcon('edit');
export const Phone = createMaterialIcon('call');
export const PlusCircle = createMaterialIcon('add_circle');
export const Power = createMaterialIcon('power_settings_new');
export const RotateCw = createMaterialIcon('refresh');
export const Save = createMaterialIcon('save');
export const Search = createMaterialIcon('search');
export const Settings2 = createMaterialIcon('settings');
export const ShieldAlert = createMaterialIcon('gpp_maybe');
export const ShieldCheck = createMaterialIcon('verified_user');
export const Stethoscope = createMaterialIcon('medical_services');
export const Trash2 = createMaterialIcon('delete');
export const Upload = createMaterialIcon('upload_file');
export const User = createMaterialIcon('person');
export const UserRound = createMaterialIcon('account_circle');
export const UserRoundX = createMaterialIcon('person_off');
export const Users = createMaterialIcon('group');
export const X = createMaterialIcon('close');
export const Zap = createMaterialIcon('bolt');
