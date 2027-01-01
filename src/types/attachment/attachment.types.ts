export interface AttachmentLink {
  id: string;
  kind: string;
}

export interface AttachmentView extends AttachmentLink {
  name: string;
  type: string;
}

export interface AttachmentKindProps {
  attachment: AttachmentView;
  onChange: (kind: string) => void;
}

export interface AttachmentInputProps {
  attachments: AttachmentView[];
  onChange: (attachments: AttachmentView[]) => void;
}

export interface AttachmentRouteContext {
  params: Promise<{ attachmentId: string }>;
}
