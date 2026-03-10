// Client-side cryptographic operations
export class CryptoManager {
  private static instance: CryptoManager;
  
  static getInstance(): CryptoManager {
    if (!CryptoManager.instance) {
      CryptoManager.instance = new CryptoManager();
    }
    return CryptoManager.instance;
  }

  // Generate RSA key pair for asymmetric encryption
  async generateKeyPair(): Promise<CryptoKeyPair> {
    return await crypto.subtle.generateKey(
      {
        name: "RSA-OAEP",
        modulusLength: 2048,
        publicExponent: new Uint8Array([1, 0, 1]),
        hash: "SHA-256",
      },
      true, // extractable
      ["encrypt", "decrypt"]
    );
  }

  // Generate AES-GCM key for symmetric encryption
  async generateAESKey(): Promise<CryptoKey> {
    return await crypto.subtle.generateKey(
      {
        name: "AES-GCM",
        length: 256,
      },
      true, // extractable
      ["encrypt", "decrypt"]
    );
  }

  // Export public key to base64
  async exportPublicKey(publicKey: CryptoKey): Promise<string> {
    const exported = await crypto.subtle.exportKey("spki", publicKey);
    return btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(exported))));
  }

  // Export private key to base64
  async exportPrivateKey(privateKey: CryptoKey): Promise<string> {
    const exported = await crypto.subtle.exportKey("pkcs8", privateKey);
    return btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(exported))));
  }

  // Import public key from base64
  async importPublicKey(keyData: string): Promise<CryptoKey> {
    const binaryData = Uint8Array.from(atob(keyData), c => c.charCodeAt(0));
    return await crypto.subtle.importKey(
      "spki",
      binaryData,
      {
        name: "RSA-OAEP",
        hash: "SHA-256",
      },
      true,
      ["encrypt"]
    );
  }

  // Import private key from base64
  async importPrivateKey(keyData: string): Promise<CryptoKey> {
    const binaryData = Uint8Array.from(atob(keyData), c => c.charCodeAt(0));
    return await crypto.subtle.importKey(
      "pkcs8",
      binaryData,
      {
        name: "RSA-OAEP",
        hash: "SHA-256",
      },
      true,
      ["decrypt"]
    );
  }

  // Wrap (encrypt) private key with KEK
  async wrapPrivateKey(privateKey: CryptoKey, kek: CryptoKey): Promise<{ wrappedKey: string; iv: Uint8Array }> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const wrapped = await crypto.subtle.wrapKey(
      "pkcs8",
      privateKey,
      kek,
      {
        name: "AES-GCM",
        iv: iv,
      }
    );
    return {
      wrappedKey: btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(wrapped)))),
      iv: iv
    };
  }

  // Unwrap (decrypt) private key with KEK
  async unwrapPrivateKey(wrappedKey: string, kek: CryptoKey, iv: Uint8Array): Promise<CryptoKey> {
    const wrappedData = Uint8Array.from(atob(wrappedKey), c => c.charCodeAt(0));
    return await crypto.subtle.unwrapKey(
      "pkcs8",
      wrappedData,
      kek,
      {
        name: "AES-GCM",
        iv: iv,
      },
      {
        name: "RSA-OAEP",
        hash: "SHA-256",
      },
      true,
      ["decrypt"]
    );
  }

  // Encrypt file with AES-GCM
  async encryptFile(fileData: ArrayBuffer, aesKey: CryptoKey): Promise<{ encrypted: ArrayBuffer; iv: Uint8Array }> {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv: iv,
      },
      aesKey,
      fileData
    );
    return { encrypted, iv };
  }

  // Decrypt file with AES-GCM
  async decryptFile(encryptedData: ArrayBuffer, aesKey: CryptoKey, iv: Uint8Array): Promise<ArrayBuffer> {
    return await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv,
      },
      aesKey,
      encryptedData
    );
  }

  // Encrypt AES key with RSA public key
  async encryptAESKey(aesKey: CryptoKey, publicKey: CryptoKey): Promise<string> {
    const exported = await crypto.subtle.exportKey("raw", aesKey);
    const encrypted = await crypto.subtle.encrypt(
      {
        name: "RSA-OAEP",
      },
      publicKey,
      exported
    );
    return btoa(String.fromCharCode.apply(null, Array.from(new Uint8Array(encrypted))));
  }

  // Decrypt AES key with RSA private key
  async decryptAESKey(encryptedKey: string, privateKey: CryptoKey): Promise<CryptoKey> {
    const encryptedData = Uint8Array.from(atob(encryptedKey), c => c.charCodeAt(0));
    const decrypted = await crypto.subtle.decrypt(
      {
        name: "RSA-OAEP",
      },
      privateKey,
      encryptedData
    );
    
    return await crypto.subtle.importKey(
      "raw",
      decrypted,
      {
        name: "AES-GCM",
        length: 256,
      },
      true,
      ["encrypt", "decrypt"]
    );
  }

  // Generate KEK from face template (simplified - in production use PBKDF2)
  async generateKEKFromFaceData(faceDescriptor: Float32Array): Promise<CryptoKey> {
    // Convert face descriptor to consistent byte array
    const buffer = new ArrayBuffer(faceDescriptor.length * 4);
    const view = new Float32Array(buffer);
    view.set(faceDescriptor);
    
    // Use the face descriptor as key material
    const keyMaterial = await crypto.subtle.importKey(
      "raw",
      buffer,
      { name: "PBKDF2" },
      false,
      ["deriveKey"]
    );

    // Derive KEK using PBKDF2
    return await crypto.subtle.deriveKey(
      {
        name: "PBKDF2",
        salt: new TextEncoder().encode("SecureVault-Face-KEK"),
        iterations: 100000,
        hash: "SHA-256",
      },
      keyMaterial,
      {
        name: "AES-GCM",
        length: 256,
      },
      false,
      ["wrapKey", "unwrapKey"]
    );
  }
}

export const cryptoManager = CryptoManager.getInstance();
