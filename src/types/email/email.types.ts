export interface EmailInput {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export interface CloudflareEmailResponse {
  success?: boolean;
  errors?: { code: number; message: string }[];
  result?: {
    permanent_bounces?: string[];
    suppressed_recipients?: string[];
  } | null;
}
