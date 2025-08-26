export interface Link {
  _id: string;
  title: string;
  url: string;
  description?: string;
  isActive: boolean;
  clickCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLinkData {
  title: string;
  url: string;
  description?: string;
}

export interface UpdateLinkData extends CreateLinkData {
  isActive: boolean;
}