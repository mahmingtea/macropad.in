export type BuildGuidePartTab = 'bom' | 'assembly' | 'firmware';
export type FirmwarePathTab = 'custom' | 'prebuilt';

export interface LightboxPhoto {
  src: string;
  title: string;
  subtitle: string;
  details: string[];
}
