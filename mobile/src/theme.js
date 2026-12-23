// FleetBook design tokens — "midnight + lime" palette.
// Dark hero surfaces carry the brand; content sits on a warm light canvas.
export const colors = {
  ink: '#0C0D12',
  inkSoft: '#23252F',
  inkRaised: '#171922',
  muted: '#667085',
  mutedSoft: '#98A2B3',
  border: '#E6E7EB',
  borderStrong: '#CFD2DA',
  surface: '#FFFFFF',
  canvas: '#F5F5F2',
  canvasDeep: '#ECECE7',

  lime: '#C8F560',
  limeSoft: '#EEFBC9',
  accent: '#1C7A52',
  accentDeep: '#14573A',
  accentSoft: '#DDF3E6',
  accentWash: '#F0F9F3',

  danger: '#D1364A',
  dangerSoft: '#FDE9EC',
  warning: '#B8680F',
  warningSoft: '#FFF1DC',
  info: '#2F5BD0',
  infoSoft: '#E6EDFF',
  success: '#1C7A52',
  successSoft: '#DDF3E6',
  white: '#FFFFFF',

  onDark: '#FFFFFF',
  onDarkMuted: 'rgba(255,255,255,0.62)',
  onDarkFaint: 'rgba(255,255,255,0.12)',
};

export const spacing = { xs: 4, sm: 8, md: 16, lg: 24, xl: 32, xxl: 48 };

export const radii = { sm: 10, md: 14, lg: 20, xl: 28, pill: 999 };

export const fonts = {
  display: 'Outfit_700Bold',
  displaySemi: 'Outfit_600SemiBold',
  body: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodySemi: 'DMSans_600SemiBold',
  bodyBold: 'DMSans_700Bold',
};

export const shadows = {
  soft: {
    shadowColor: '#0C0D12',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 14,
    elevation: 2,
  },
  lift: {
    shadowColor: '#0C0D12',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 0.16,
    shadowRadius: 24,
    elevation: 8,
  },
};

// Status → colours + icon, shared by chips, steppers and timelines.
export const statusTone = {
  REQUESTED: { bg: colors.infoSoft, fg: colors.info, icon: 'time-outline', label: 'Requested' },
  ACCEPTED: { bg: colors.accentSoft, fg: colors.accentDeep, icon: 'checkmark-circle-outline', label: 'Accepted' },
  DRIVER_ARRIVING: { bg: colors.warningSoft, fg: colors.warning, icon: 'car-outline', label: 'Arriving' },
  STARTED: { bg: colors.limeSoft, fg: '#4B6A0A', icon: 'navigate-outline', label: 'In progress' },
  COMPLETED: { bg: colors.successSoft, fg: colors.success, icon: 'flag-outline', label: 'Completed' },
  CANCELLED: { bg: colors.dangerSoft, fg: colors.danger, icon: 'close-circle-outline', label: 'Cancelled' },
};
