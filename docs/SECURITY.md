# Security Considerations and Privacy Choices

## Overview

FaceVault implements a comprehensive security model that prioritizes user privacy while providing strong cryptographic protection for sensitive files. This document outlines the key security considerations, privacy choices, and potential risks associated with the system.

## Security Model

### Key Management

**Client-Side Key Generation**
- Asymmetric key pairs (RSA-OAEP 2048) are generated entirely on the client side using the Web Crypto API
- Private keys never leave the user's device in plaintext form
- Public keys are stored on the server for file encryption purposes only

**Key Wrapping with Biometric Data**
- Private keys are encrypted ("wrapped") using a Key-Encryption-Key (KEK) derived from the user's face template
- The KEK is generated using PBKDF2 with the face descriptor as input and a system salt
- Wrapped private keys are stored locally in IndexedDB, not on the server

**Zero-Knowledge Architecture**
- The server never has access to plaintext private keys or face templates
- All encryption and decryption operations occur client-side
- Server only stores wrapped keys and encrypted file metadata

### Face Recognition and Biometric Security

**Local Face Processing**
- Face detection, enrollment, and authentication are performed entirely client-side
- Raw face images are never transmitted to or stored on the server
- Only face descriptors (128-dimensional vectors) are stored locally in IndexedDB

**Liveness Detection**
- Multi-step enrollment process captures face from multiple angles
- Blink detection and head movement challenges prevent spoofing attempts
- Face variation analysis ensures genuine enrollment

**Anti-Spoofing Measures**
- Challenge-response authentication with random prompts
- Eye aspect ratio analysis for blink detection
- Multiple verification thresholds for different security levels

### File Encryption

**End-to-End Encryption**
- Files are encrypted client-side using AES-GCM with 256-bit keys before upload
- AES file keys are encrypted with the user's public key
- Server only stores encrypted file blobs and metadata

**Cryptographic Algorithms**
- Asymmetric encryption: RSA-OAEP with 2048-bit keys
- Symmetric encryption: AES-GCM with 256-bit keys
- Key derivation: PBKDF2 with SHA-256 and 100,000 iterations
- Biometric key derivation: Custom implementation using face descriptors

## Privacy Choices

### Data Minimization

**Minimal Server Storage**
- Server only stores:
  - User account metadata (username, email, password hash)
  - Public keys for file encryption
  - Wrapped private keys (encrypted with biometric data)
  - Encrypted file metadata (filenames, sizes, timestamps)
  - Non-reversible face templates (for biometric verification)

**No Raw Biometric Storage**
- Raw face images are never stored or transmitted
- Face descriptors are stored only locally on the user's device
- Server stores no biometric data whatsoever

### User Consent and Control

**Explicit Enrollment**
- Users must explicitly enroll their face through a multi-step process
- Clear consent is obtained before any biometric data processing
- Users can delete their biometric data at any time

**Account Recovery Options**
- Standard email/password authentication for account recovery
- Warning about irrevocability of biometric lock if recovery not set
- OTP-based recovery flow for password reset

### Local Data Storage

**Browser-Based Storage**
- Face templates and wrapped keys stored in IndexedDB
- Data is tied to the specific browser and device
- Users can clear all data through browser settings

## Potential Risks and Mitigations

### Biometric Security Risks

**Risk: Biometric Spoofing**
- *Description*: Attackers may attempt to bypass face authentication using photos or videos
- *Mitigation*: Multi-step liveness detection with blink challenges and head movement verification

**Risk: Biometric Template Theft**
- *Description*: Local storage of face templates could be compromised
- *Mitigation*: Templates are never transmitted to server; users can clear local data at any time

**Risk: Irrevocable Biometric Lock**
- *Description*: Loss of face biometrics (injury, aging) could permanently lock users out
- *Mitigation*: Account recovery flow with email-based OTP; clear warnings during enrollment

### Cryptographic Risks

**Risk: Key Compromise**
- *Description*: Compromise of wrapped private key and face template could lead to key recovery
- *Mitigation*: Strong key derivation with PBKDF2; users can re-enroll with new face data

**Risk: Algorithm Vulnerabilities**
- *Description*: Future vulnerabilities in cryptographic algorithms
- *Mitigation*: Use of well-established, industry-standard algorithms; planned upgrade paths

### Implementation Risks

**Risk: Client-Side Attacks**
- *Description*: XSS or other client-side attacks could compromise encryption keys
- *Mitigation*: Strict Content Security Policy; regular security audits; input validation

**Risk: Man-in-the-Middle Attacks**
- *Description*: Interception of data during transmission
- *Mitigation*: Mandatory HTTPS for all communications; certificate pinning

## Compliance Considerations

### GDPR Compliance

**Data Processing Lawfulness**
- Legitimate interest for security purposes
- Explicit user consent for biometric processing
- Clear purpose limitation

**Data Subject Rights**
- Right to erasure: Users can delete all biometric data
- Right to access: Users can view their account data
- Right to data portability: Users can export their encrypted files

### CCPA Compliance

**Consumer Rights**
- Right to know what personal information is collected
- Right to delete personal information
- Right to opt-out of sale of personal information (not applicable)

## Best Practices for Users

1. **Device Security**
   - Use strong device authentication (PIN, password, fingerprint)
   - Keep browsers and operating systems updated
   - Avoid using public computers for sensitive operations

2. **Account Security**
   - Use strong, unique passwords
   - Enable account recovery options
   - Regularly review account activity

3. **Biometric Security**
   - Ensure good lighting during enrollment
   - Follow liveness detection prompts naturally
   - Re-enroll if significant changes occur to appearance

## Future Security Enhancements

1. **Multi-Factor Authentication**
   - Support for additional authentication factors
   - Hardware security key integration

2. **Advanced Biometric Processing**
   - Integration with more sophisticated face recognition models
   - Continuous authentication during sessions

3. **Enhanced Cryptographic Features**
   - Post-quantum cryptography support
   - Hardware-based key storage (WebAuthn)

---

*This document is subject to updates as the system evolves and new security considerations are identified.*