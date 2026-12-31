export interface SocialLinkConfig {
  label: string;
  href: string;
}

export interface StudioConfiguration {
  name: string;
  tagline: string;
  contactEmail: string | null;
  location: string | null;
  socialLinks: SocialLinkConfig[];
  contactEndpoint: string;
}

export const STUDIO_CONFIG: StudioConfiguration = {
  name: 'Metrivox Studios',
  tagline: 'Software, games, digital experiences, and creative ventures.',
  contactEmail: null,
  location: null,
  socialLinks: [],
  contactEndpoint: import.meta.env.VITE_CONTACT_ENDPOINT ?? '',
};
