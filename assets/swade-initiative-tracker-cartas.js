// Copiado de twistymaze/swade-initiative-tracker (antes
// ervwalter/swade-initiative-tracker), commit
// 4f16f51387fd10d8c103e2f3c9383e220a84ae16, arquivos
// src/utils/cardIds.ts, src/utils/cardScoring.ts e
// src/utils/shuffle.ts, sob GNU GPL-3.0. Copyright (C) 2023
// Owlbear Rodeo (original initiative tracker); Copyright (C) 2024
// ervwalter (SWADE modifications). Unica adaptacao: tipos
// TypeScript removidos para rodar como JavaScript no navegador e
// os tres arquivos juntos neste modulo; a logica e a do original.
// Fonte: https://github.com/twistymaze/swade-initiative-tracker

// SWADE Initiative Tracker - Card ID Utilities

// Card ID constants
export const RED_JOKER_ID = 'JK-R';
export const BLACK_JOKER_ID = 'JK-B';

/** Suits in SWADE precedence order (Spades > Hearts > Diamonds > Clubs) */
export const SUITS = ['S', 'H', 'D', 'C'];

/** Ranks from high to low (Ace high) */
export const RANKS = ['A', 'K', 'Q', 'J', '10', '9', '8', '7', '6', '5', '4', '3', '2'];

const SUIT_SYMBOLS = { S: '♠', H: '♥', D: '♦', C: '♣' };

/**
 * Generate deterministic card ID from rank and suit
 * Examples: "AS" (Ace of Spades), "10H" (Ten of Hearts), "JK-R" (Red Joker)
 */
export function getCardId(rank, suit, jokerColor) {
  if (rank === 'JOKER') {
    return jokerColor === 'RED' ? RED_JOKER_ID : BLACK_JOKER_ID;
  }
  return `${rank}${suit}`;
}

/** True when the card ID is either Joker */
export function isJokerId(cardId) {
  return cardId === RED_JOKER_ID || cardId === BLACK_JOKER_ID;
}

/**
 * Generate all card IDs for a standard 54-card deck
 */
export function generateAllCardIds() {
  const cardIds = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      cardIds.push(getCardId(rank, suit));
    }
  }
  cardIds.push(RED_JOKER_ID, BLACK_JOKER_ID);
  return cardIds;
}

/**
 * Create a complete cards lookup table with labels
 */
export function buildCardsLookup() {
  const cards = {};

  for (const suit of SUITS) {
    for (const rank of RANKS) {
      const cardId = getCardId(rank, suit);
      cards[cardId] = { id: cardId, rank, suit, label: `${rank}${SUIT_SYMBOLS[suit]}` };
    }
  }

  cards[RED_JOKER_ID] = { id: RED_JOKER_ID, rank: 'JOKER', jokerColor: 'RED', label: 'Joker' };
  cards[BLACK_JOKER_ID] = { id: BLACK_JOKER_ID, rank: 'JOKER', jokerColor: 'BLACK', label: 'Joker' };

  return cards;
}

/** Static lookup of all 54 cards (never changes). */
export const CARDS = buildCardsLookup();

/**
 * Text name of a card for screen readers and tooltips. The Jokers share the visible label
 * "Joker" (only the colour differs), so their names say the colour.
 */
export function getCardName(cardId) {
  if (cardId === RED_JOKER_ID) return 'Red Joker';
  if (cardId === BLACK_JOKER_ID) return 'Black Joker';
  return CARDS[cardId]?.label ?? cardId;
}

// SWADE Card Scoring Utility
// Shared function to avoid circular dependencies between slices and selectors

/**
 * Score table for all 54 cards. Higher scores go first in initiative order.
 *
 * - Black Joker: 1001 (highest)
 * - Red Joker: 1000
 * - Regular cards: rank * 10 + suit
 *   - Ranks: A=14, K=13, Q=12, J=11, 10=10, ..., 2=2
 *   - Suits: S=4, H=3, D=2, C=1
 */
const CARD_SCORES = (() => {
  const scores = {
    [BLACK_JOKER_ID]: 1001,
    [RED_JOKER_ID]: 1000,
  };
  RANKS.forEach((rank, rankIndex) => {
    SUITS.forEach((suit, suitIndex) => {
      scores[getCardId(rank, suit)] = (14 - rankIndex) * 10 + (4 - suitIndex);
    });
  });
  return scores;
})();

/**
 * Calculate the SWADE initiative score for a card.
 * Returns -1 for no card and 0 for an unknown card ID.
 */
export const getCardScore = (cardId) => {
  if (!cardId) return -1;
  return CARD_SCORES[cardId] ?? 0;
};

/** Fisher-Yates shuffle. Shuffles `items` in place and returns it. */
export function fisherYatesShuffle(items, random = Math.random) {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  return items;
}

/** A random unsigned 32-bit seed (for action `prepare` callbacks, never for reducers). */
export function randomSeed() {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.getRandomValues) return cryptoApi.getRandomValues(new Uint32Array(1))[0];
  return Math.floor(Math.random() * 0x1_0000_0000);
}

/**
 * Seeded PRNG (mulberry32): the same seed always gives the same sequence in [0, 1).
 * Reducers use it so that the same state and action always give the same result.
 */
export function seededRandom(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x1_0000_0000;
  };
}

/** A deterministic 32-bit hash of a string (FNV-1a). */
export function hashString(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}
