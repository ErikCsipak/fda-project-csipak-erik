export interface Test {
  id: number;
  createdAt: string;
  createdBy: string;
  values: Record<string, number>;
}

export interface Recommendation {
  component: string;
  minimum: number;
  maximum: number;
  unit: string;
  description: string;
}

export interface TestRow {
  component: string;
  value: string;
}

export interface AuthResponse {
  token: string;
}


