export type DocumentScope = 'POLICY' | 'PROCEDURE' | 'NODE' | 'FORM' | 'TASK';
export type DocumentStatus = 'ACTIVE' | 'REPLACED' | 'OBSERVED' | 'APPROVED' | 'ARCHIVED' | 'DELETED';
export type VersionType = 'ORIGINAL' | 'EDITABLE' | 'SIGNED';

export interface DocumentComment {
    id: string;
    userId: string;
    userDisplayName: string;
    text: string;
    createdAt: string;
}

export interface DocumentPermission {
    userId: string;
    permission: string;
}

export interface DocumentModel {
    id: string;
    organizationId: string;
    scope: DocumentScope;
    scopeReferenceId: string;
    title: string;
    description?: string;
    status: DocumentStatus;
    currentVersionId?: string;
    allowedRoles: string[];
    permissions: DocumentPermission[];
    comments: DocumentComment[];
    tags: string[];
    createdBy: string;
    createdAt: string;
    updatedAt: string;
}

export interface DocumentVersionModel {
    id: string;
    documentId: string;
    versionNumber: number;
    versionType: VersionType;
    storageKey: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    uploadedBy: string;
    uploadedAt: string;
    changeReason?: string;
    status: string;
    checksum?: string;
    derivedFromStorageKey?: string;
    downloadUrl?: string;
}

export interface CreateDocumentRequest {
    organizationId: string;
    scope: DocumentScope;
    scopeReferenceId: string;
    title: string;
    description?: string;
    allowedRoles?: string[];
    tags?: string[];
}

export interface OnlyOfficeTokenResponse {
    token: string;
    onlyofficeUrl: string;
    documentId: string;
    versionId: string;
    title: string;
    documentType: string;
    document: {
        fileType: string;
        key: string;
        title: string;
        url: string;
    };
    editorConfig: {
        callbackUrl: string;
        user?: { id: string; name: string };
        customization?: {
            forcesave?: boolean;
            autosave?: boolean;
        };
    };
}
