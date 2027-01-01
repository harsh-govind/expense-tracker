export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
}

export interface AppIconArtProps {
  size: number;
}

export interface AppIconProps {
  id: Promise<string>;
}
