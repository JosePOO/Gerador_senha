export interface Client {
  id: string;
  name: string;
}

export interface Credential {
  id: string;
  name: string;
  link: string;
  user: string;
  pass: string;
  clientId?: string; // Opt in para manter old records
  createdAt: string;
}

export interface VaultData {
  clients: Client[];
  credentials: Credential[];
}
