import { openDB, DBSchema, IDBPDatabase } from 'idb';

interface FaceVaultDB extends DBSchema {
  faceTemplates: {
    key: string;
    value: {
      id: string;
      userId: string;
      descriptors: Float32Array[];
      createdAt: Date;
    };
    indexes: { 'userId': string };
  };
  encryptionKeys: {
    key: string;
    value: {
      id: string;
      userId: string;
      wrappedPrivateKey: string;
      iv: Uint8Array;
      createdAt: Date;
    };
    indexes: { 'userId': string };
  };
}

export class IndexedDBManager {
  private static instance: IndexedDBManager;
  private db: IDBPDatabase<FaceVaultDB> | null = null;
  private initializing: Promise<void> | null = null;
  
  static getInstance(): IndexedDBManager {
    if (!IndexedDBManager.instance) {
      IndexedDBManager.instance = new IndexedDBManager();
    }
    return IndexedDBManager.instance;
  }

  async initialize(): Promise<void> {
    // If already initialized, return
    if (this.db) return;

    // If initialization is already in progress, wait for it
    if (this.initializing) {
      return this.initializing;
    }

    // Start initialization
    this.initializing = this._initialize();
    try {
      await this.initializing;
    } finally {
      this.initializing = null;
    }
  }

  private async _initialize(): Promise<void> {
    if (this.db) return;

    this.db = await openDB<FaceVaultDB>('FaceVaultDB', 1, {
      upgrade(db) {
        // Face templates store
        if (!db.objectStoreNames.contains('faceTemplates')) {
          const faceStore = db.createObjectStore('faceTemplates', {
            keyPath: 'id',
          });
          faceStore.createIndex('userId', 'userId', { unique: false });
        }

        // Encryption keys store
        if (!db.objectStoreNames.contains('encryptionKeys')) {
          const keyStore = db.createObjectStore('encryptionKeys', {
            keyPath: 'id',
          });
          keyStore.createIndex('userId', 'userId', { unique: false });
        }
      },
    });
  }

  async storeFaceTemplate(
    userId: string,
    descriptors: Float32Array[]
  ): Promise<void> {
    try {
      await this.initialize();
      if (!this.db) throw new Error('Database not initialized');

      const template = {
        id: `face-${userId}`,
        userId,
        descriptors,
        createdAt: new Date(),
      };

      await this.db.put('faceTemplates', template);
    } catch (error) {
      console.error('Error storing face template:', error);
      throw error;
    }
  }

  async getFaceTemplate(userId: string): Promise<Float32Array[] | null> {
    try {
      await this.initialize();
      if (!this.db) throw new Error('Database not initialized');

      const template = await this.db.get('faceTemplates', `face-${userId}`);
      return template?.descriptors || null;
    } catch (error) {
      console.error('Error getting face template:', error);
      throw error;
    }
  }

  async storeWrappedPrivateKey(
    userId: string,
    wrappedKey: string,
    iv: Uint8Array
  ): Promise<void> {
    try {
      await this.initialize();
      if (!this.db) throw new Error('Database not initialized');

      const keyData = {
        id: `key-${userId}`,
        userId,
        wrappedPrivateKey: wrappedKey,
        iv,
        createdAt: new Date(),
      };

      await this.db.put('encryptionKeys', keyData);
    } catch (error) {
      console.error('Error storing wrapped private key:', error);
      throw error;
    }
  }

  async getWrappedPrivateKey(userId: string): Promise<{ wrappedKey: string; iv: Uint8Array } | null> {
    try {
      await this.initialize();
      if (!this.db) throw new Error('Database not initialized');

      const keyData = await this.db.get('encryptionKeys', `key-${userId}`);
      if (!keyData) return null;

      return {
        wrappedKey: keyData.wrappedPrivateKey,
        iv: keyData.iv,
      };
    } catch (error) {
      console.error('Error getting wrapped private key:', error);
      throw error;
    }
  }

  async clearUserData(userId: string): Promise<void> {
    try {
      await this.initialize();
      if (!this.db) throw new Error('Database not initialized');

      const tx = this.db.transaction(['faceTemplates', 'encryptionKeys'], 'readwrite');
      await Promise.all([
        tx.objectStore('faceTemplates').delete(`face-${userId}`),
        tx.objectStore('encryptionKeys').delete(`key-${userId}`),
        tx.done,
      ]);
    } catch (error) {
      console.error('Error clearing user data:', error);
      throw error;
    }
  }
}

export const indexedDBManager = IndexedDBManager.getInstance();