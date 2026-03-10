# FaceVault Architecture

## Overview

FaceVault is a secure file encryption and decryption web application that uses face recognition as a second-factor authentication mechanism. The system implements end-to-end encryption with client-side key management and biometric-based key unlocking.

## Architecture Diagram

```mermaid
graph TB
    A[User Browser] --> B[Frontend App]
    B --> C[Face Detection/Recognition]
    B --> D[Crypto Operations]
    B --> E[IndexedDB Storage]
    B --> F[API Server]
    F --> G[PostgreSQL Database]
    F --> H[File Storage]
    
    subgraph Client-Side [Client Side - Browser]
        B
        C
        D
        E
    end
    
    subgraph Server-Side [Server Side]
        F
        G
        H
    end
    
    C --> C1[face-api.js]
    C --> C2[MediaStream API]
    
    D --> D1[Web Crypto API]
    D --> D2[RSA-OAEP]
    D --> D3[AES-GCM]
    D --> D4[PBKDF2]
    
    E --> E1[Face Templates]
    E --> E2[Wrapped Private Keys]
    
    F --> F1[Express.js]
    F --> F2[Passport.js]
    F --> F3[Rate Limiting]
    
    G --> G1[User Accounts]
    G --> G2[Public Keys]
    G --> G3[File Metadata]
    
    H --> H1[Encrypted File Blobs]
```

## System Components

### 1. Frontend Application

**Technologies:**
- React with TypeScript
- Tailwind CSS for styling
- Wouter for routing
- TanStack Query for server state management

**Key Responsibilities:**
- User interface for registration, login, and file management
- Face enrollment and authentication workflows
- Client-side encryption and decryption of files
- Management of cryptographic keys and biometric templates

### 2. Face Detection and Recognition

**Technologies:**
- face-api.js for face detection and recognition
- MediaStream API for camera access

**Key Responsibilities:**
- Face enrollment with multi-angle capture
- Liveness detection with blink and movement challenges
- Face authentication for key unlocking
- Generation of face descriptors for key derivation

### 3. Cryptographic Operations

**Technologies:**
- Web Crypto API for all cryptographic operations
- RSA-OAEP for asymmetric encryption
- AES-GCM for symmetric encryption
- PBKDF2 for key derivation

**Key Responsibilities:**
- Generation of RSA key pairs for asymmetric encryption
- Generation of AES keys for file encryption
- Wrapping/unwrapping of private keys with biometric-derived KEK
- Encryption/decryption of files and keys

### 4. Local Storage

**Technologies:**
- IndexedDB for persistent client-side storage

**Key Responsibilities:**
- Storage of face templates (descriptors)
- Storage of wrapped private keys
- Management of user-specific cryptographic data

### 5. Backend API Server

**Technologies:**
- Node.js with Express.js
- PostgreSQL for database storage
- Passport.js for authentication

**Key Responsibilities:**
- User account management (registration, login, recovery)
- Storage of public keys and file metadata
- Rate limiting and security measures
- File upload and download endpoints

### 6. Database

**Technologies:**
- PostgreSQL with Drizzle ORM

**Key Responsibilities:**
- Storage of user account information
- Storage of public keys
- Storage of encrypted file metadata

### 7. File Storage

**Key Responsibilities:**
- Storage of encrypted file blobs
- File upload and download handling

## Data Flow

### User Registration
1. User provides username, email, and password
2. Client generates RSA key pair
3. User enrolls face through multi-step process
4. Private key is wrapped with face-derived KEK
5. Public key and wrapped private key stored on server
6. Face templates stored locally in IndexedDB

### File Encryption
1. User selects file for upload
2. Client generates random AES key
3. File is encrypted with AES key
4. AES key is encrypted with user's public key
5. Encrypted file and metadata sent to server
6. Server stores encrypted file blob and metadata

### File Decryption
1. User requests file download
2. Server returns encrypted file blob and metadata
3. User performs face authentication
4. Face template used to derive KEK
5. KEK used to unwrap private key
6. Private key decrypts AES key
7. AES key decrypts file content
8. Decrypted file provided to user

## Security Model

### Zero-Knowledge Architecture
- Private keys never leave the client in plaintext
- Server never has access to face templates
- All encryption/decryption happens client-side
- Raw face images are never stored or transmitted

### Key Management
- Asymmetric keys generated client-side
- Private keys wrapped with biometric-derived KEK
- KEK derived from face templates using PBKDF2
- Public keys stored on server for file encryption

### Biometric Security
- Face detection and recognition client-side only
- Multi-step enrollment with liveness detection
- Challenge-response authentication
- Anti-spoofing measures with blink detection

## Deployment

### Development Environment
- Docker Compose for local development
- PostgreSQL database container
- Node.js application container

### Production Deployment
- Can be deployed to any Node.js hosting platform
- PostgreSQL database (can use managed services)
- Static file serving for frontend assets
- HTTPS required for all communications

## Future Enhancements

### Security Improvements
- Hardware security module (HSM) integration
- Post-quantum cryptography support
- Advanced biometric processing algorithms

### Feature Enhancements
- Multi-factor authentication options
- File sharing capabilities
- Mobile application support
- Advanced file management features