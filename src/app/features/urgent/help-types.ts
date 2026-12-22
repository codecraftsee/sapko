import { BloodGroup, Species, UrgentType } from '../../core/models/api.models';
import { IconName } from '../../shared/icon.component';

/** The urgent types that are calls for help (lost/found reports have their own pages). */
export type HelpType = Extract<UrgentType, 'blood' | 'medical_fundraising' | 'food_donation' | 'other'>;

export interface HelpTypeInfo {
  type: HelpType;
  label: string;
  hint: string;
  icon: IconName;
  /** Example title, shown as the field's placeholder. */
  titleExample: string;
}

export const HELP_TYPE_INFO: readonly HelpTypeInfo[] = [
  { type: 'blood', label: 'Krv', hint: 'Potreban je donor krvi', icon: 'drop', titleExample: 'npr. Hitno potreban donor krvi za psa' },
  { type: 'medical_fundraising', label: 'Lečenje', hint: 'Operacija, terapija, veterinar', icon: 'medical', titleExample: 'npr. Pomoć za operaciju šape' },
  { type: 'food_donation', label: 'Hrana', hint: 'Hrana za ljubimce ili prihvatilište', icon: 'bowl', titleExample: 'npr. Potrebna hrana za 15 pasa' },
  { type: 'other', label: 'Ostalo', hint: 'Smeštaj, prevoz i drugo', icon: 'alert', titleExample: 'npr. Hitno potreban privremeni smeštaj' },
];

export const isHelpType = (type: UrgentType): type is HelpType => {
  return HELP_TYPE_INFO.some((info) => info.type === type);
};

export const helpTypeInfo = (type: HelpType): HelpTypeInfo => {
  return HELP_TYPE_INFO.find((info) => info.type === type) ?? HELP_TYPE_INFO[HELP_TYPE_INFO.length - 1];
};

/** Blood groups a donor match can use, per species; `unknown` means the poster doesn't know. */
export const BLOOD_GROUPS: Record<Species, readonly { value: BloodGroup; label: string }[]> = {
  dog: [
    { value: 'unknown', label: 'Ne znam' },
    { value: 'DEA_1_1+', label: 'DEA 1.1 pozitivna' },
    { value: 'DEA_1_1-', label: 'DEA 1.1 negativna' },
  ],
  cat: [
    { value: 'unknown', label: 'Ne znam' },
    { value: 'A', label: 'A' },
    { value: 'B', label: 'B' },
    { value: 'AB', label: 'AB' },
  ],
};

export const bloodGroupLabel = (group: unknown): string | null => {
  for (const groups of Object.values(BLOOD_GROUPS)) {
    const found = groups.find((g) => g.value === group);
    if (found && found.value !== 'unknown') return found.label;
  }
  return null;
};

/** Today as `yyyy-mm-dd` in the user's time zone, the format of `<input type="date">`. */
export const todayIso = (now: Date = new Date()): string => {
  const pad = (n: number): string => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};
