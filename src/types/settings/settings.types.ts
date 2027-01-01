export interface SettingsProps {
  name: string;
  email: string;
  googleEnabled: boolean;
  googleConnected: boolean;
  hasPassword: boolean;
}

export interface PasswordFormProps {
  email: string;
  hasPassword: boolean;
  onDone: () => void;
}

export interface DeleteAccountFormProps {
  email: string;
  hasPassword: boolean;
}
