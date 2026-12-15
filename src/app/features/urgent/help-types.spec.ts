import { bloodGroupLabel, helpTypeInfo, isHelpType, todayIso } from './help-types';

describe('help types', () => {
  it('tells calls for help apart from lost/found reports', () => {
    expect(isHelpType('blood')).toBe(true);
    expect(isHelpType('food_donation')).toBe(true);
    expect(isHelpType('lost_pet')).toBe(false);
    expect(isHelpType('injured_stray')).toBe(false);
  });

  it('has a label for every help type', () => {
    expect(helpTypeInfo('blood').label).toBe('Krv');
    expect(helpTypeInfo('medical_fundraising').label).toBe('Lečenje');
  });

  it('labels known blood groups and hides unknown ones', () => {
    expect(bloodGroupLabel('DEA_1_1+')).toBe('DEA 1.1 pozitivna');
    expect(bloodGroupLabel('AB')).toBe('AB');
    expect(bloodGroupLabel('unknown')).toBeNull();
    expect(bloodGroupLabel(undefined)).toBeNull();
    expect(bloodGroupLabel(42)).toBeNull();
  });

  it('formats today as a local yyyy-mm-dd date', () => {
    expect(todayIso(new Date(2026, 0, 5, 23, 30))).toBe('2026-01-05');
    expect(todayIso(new Date(2026, 11, 31, 0, 5))).toBe('2026-12-31');
  });
});
