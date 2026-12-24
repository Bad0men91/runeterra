import { User } from 'firebase/auth';
import { Character } from '../types';

export function getCharacterOwnerUid(character: Character | null | undefined): string | null {
  if (!character) return null;
  const uid = character.ownerUid || character.userId;
  return uid && uid.trim().length > 0 ? uid.trim() : null;
}

export function isCharacterUnclaimed(character: Character | null | undefined): boolean {
  return !getCharacterOwnerUid(character);
}

export function isCharacterOwnedByUser(
  character: Character | null | undefined,
  uid: string | null | undefined
): boolean {
  if (!uid) return false;
  const owner = getCharacterOwnerUid(character);
  return Boolean(owner && owner === uid);
}

export function canControlCharacter(
  character: Character | null | undefined,
  user: User | null | undefined,
  isAdmin: boolean
): boolean {
  if (isAdmin) return true;
  if (!user || user.isAnonymous) return false;
  return isCharacterOwnedByUser(character, user.uid);
}

export function getCharacterOwnerLabel(character: Character): string {
  if (isCharacterUnclaimed(character)) return 'Unclaimed';
  return character.ownerName || character.ownerEmail || character.player || 'Claimed Adventurer';
}

export function stampCharacterOwnership(character: Character, user: User): Character {
  return {
    ...character,
    ownerUid: user.uid,
    userId: user.uid,
    ownerEmail: user.email || '',
    ownerName: user.displayName || user.email?.split('@')[0] || 'Adventurer',
    claimedAt: new Date().toISOString(),
  };
}

export function clearCharacterOwnership(character: Character): Character {
  return {
    ...character,
    ownerUid: null,
    userId: undefined,
    ownerEmail: null,
    ownerName: null,
    claimedAt: null,
  };
}
