export type FormVersionStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export type FormFieldType =
  | 'TEXT' | 'TEXTAREA' | 'NUMBER' | 'DATE' | 'DATETIME'
  | 'SELECT' | 'RADIO' | 'CHECKBOX' | 'CHECKLIST' | 'GRID';

export type GridColumnType = 'TEXT' | 'NUMBER' | 'DATE' | 'SELECT' | 'CHECKBOX';

export interface FormTemplate {
  id: string;
  code: string;
  name: string;
  description?: string;
  active: boolean;
  organizationId: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface FormVersion {
  id: string;
  formTemplateId: string;
  versionNumber: number;
  status: FormVersionStatus;
  fields: FormFieldDefinition[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface FormFieldDefinition {
  id: string;
  key: string;
  type: FormFieldType;
  label: string;
  description?: string;
  placeholder?: string;
  required: boolean;
  readOnly: boolean;
  defaultValue?: unknown;
  validation: FieldValidation;
  options: FormOption[];
  columns: GridColumnDefinition[];
}

export interface FieldValidation {
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  regex?: string;
  minItems?: number;
  maxItems?: number;
  minRows?: number;
  maxRows?: number;
  customMessage?: string;
}

export interface FormOption {
  value: string;
  label: string;
}

export interface GridColumnDefinition {
  id: string;
  key: string;
  label: string;
  type: GridColumnType;
  required: boolean;
  options: FormOption[];
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export interface CreateFormTemplateRequest {
  code: string;
  name: string;
  description?: string;
}

export interface UpdateFormTemplateRequest {
  name: string;
  description?: string;
  active: boolean;
}
