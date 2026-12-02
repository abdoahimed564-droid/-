import { Lock, X } from 'lucide-react';
import type { DecryptedChannelMessage, DecryptedMessage } from '../types/chat';

interface CipherInspectorModalProps {
  message: DecryptedMessage | DecryptedChannelMessage | null;
  onClose: () => void;
}

export function CipherInspectorModal({ message, onClose }: CipherInspectorModalProps) {
  if (!message) return null;

  const formatCipherPreview = (ciphertext: string) =>
    ciphertext.length > 512
      ? `${ciphertext.slice(0, 512)}… (${ciphertext.length.toLocaleString()} chars total)`
      : ciphertext;

  const isDm = 'conversationId' in message;
  const envelopePreview = isDm
    ? {
        id: message.id,
        conversationId: message.conversationId,
        senderId: message.senderId,
        recipientId: message.recipientId,
        algorithm: 'ECDH-P256 + HKDF-SHA256 + AES-256-GCM',
        ivBase64: message.iv,
        ciphertextBase64: formatCipherPreview(message.ciphertext),
        senderKeyFingerprint: message.senderKeyFingerprint,
        recipientKeyFingerprint: message.recipientKeyFingerprint,
        expiresAtMs: message.expiresAtMs ?? null,
      }
    : {
        id: message.id,
        serverId: message.serverId,
        channelId: message.channelId,
        senderId: message.senderId,
        algorithm: 'Server AES-256-GCM (ECDH-wrapped per member)',
        ivBase64: message.iv,
        ciphertextBase64: formatCipherPreview(message.ciphertext),
      };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/45 p-4 backdrop-blur-[1px]">
      <div
        className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
        role="dialog"
        aria-label="Encrypted message envelope inspector"
      >
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              Zero-Knowledge Envelope
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close inspector"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            Below is the exact sealed payload stored in Cloud Firestore for this message. Plaintext
            never touches the database and is decrypted exclusively inside your browser memory.
          </p>

          <pre className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-[11px] leading-relaxed text-slate-800 dark:text-slate-200 overflow-x-auto max-h-80">
            {JSON.stringify(envelopePreview, null, 2)}
          </pre>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-white transition-colors"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
