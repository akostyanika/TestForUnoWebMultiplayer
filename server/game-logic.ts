import { Card, CardColor, CardValue, Player, GameState } from "@shared/schema";
import { randomUUID } from "crypto";

export class UnoGameLogic {
  static createDeck(): Card[] {
    const cards: Card[] = [];
    const colors: CardColor[] = ["red", "blue", "green", "yellow"];
    const numbers: CardValue[] = ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9"];
    const specialCards: CardValue[] = ["skip", "reverse", "draw2"];

    colors.forEach((color) => {
      numbers.forEach((number) => {
        cards.push({ id: randomUUID(), color, value: number });
        if (number !== "0") {
          cards.push({ id: randomUUID(), color, value: number });
        }
      });

      specialCards.forEach((special) => {
        cards.push({ id: randomUUID(), color, value: special });
        cards.push({ id: randomUUID(), color, value: special });
      });
    });

    for (let i = 0; i < 4; i++) {
      cards.push({ id: randomUUID(), color: null, value: "wild" });
      cards.push({ id: randomUUID(), color: null, value: "wild_draw4" });
    }

    return this.shuffleDeck(cards);
  }

  static shuffleDeck(deck: Card[]): Card[] {
    const shuffled = [...deck];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  static dealInitialCards(players: Player[], drawPile: Card[]): void {
    const cardsPerPlayer = 7;
    players.forEach((player) => {
      player.cards = [];
      for (let i = 0; i < cardsPerPlayer; i++) {
        const card = drawPile.pop();
        if (card) {
          player.cards.push(card);
        }
      }
      player.hasCalledUno = false;
    });
  }

  static canPlayCard(card: Card, topCard: Card, currentColor: CardColor | null, playerHand?: Card[]): boolean {
    if (card.value === "wild") {
      return true;
    }

    if (card.value === "wild_draw4") {
      if (!playerHand) return true;
      const activeColor = currentColor || topCard.color;
      const hasMatchingColor = playerHand.some(
        (c) => c.color === activeColor && c.id !== card.id
      );
      return !hasMatchingColor;
    }

    const activeColor = currentColor || topCard.color;

    if (card.color === activeColor) {
      return true;
    }

    if (card.value === topCard.value) {
      return true;
    }

    return false;
  }

  static applyCardEffect(
    gameState: GameState,
    playedCard: Card,
    chosenColor?: CardColor
  ): string {
    let action = "";

    switch (playedCard.value) {
      case "skip":
        this.advanceTurn(gameState);
        action = `${gameState.players[gameState.currentPlayerIndex].name} was skipped!`;
        this.advanceTurn(gameState);
        return action;

      case "reverse":
        if (gameState.players.length === 2) {
          this.advanceTurn(gameState);
          action = `${gameState.players[gameState.currentPlayerIndex].name} was skipped!`;
          this.advanceTurn(gameState);
          return action;
        } else {
          gameState.direction =
            gameState.direction === "clockwise" ? "counterclockwise" : "clockwise";
          action = "Direction reversed!";
        }
        break;

      case "draw2":
        this.advanceTurn(gameState);
        this.drawCards(gameState, gameState.currentPlayerIndex, 2);
        action = `${gameState.players[gameState.currentPlayerIndex].name} drew 2 cards!`;
        this.advanceTurn(gameState);
        return action;

      case "wild":
        if (chosenColor) {
          gameState.currentColor = chosenColor;
          action = `Color changed to ${chosenColor}!`;
        }
        break;

      case "wild_draw4":
        if (chosenColor) {
          gameState.currentColor = chosenColor;
          this.advanceTurn(gameState);
          this.drawCards(gameState, gameState.currentPlayerIndex, 4);
          action = `${gameState.players[gameState.currentPlayerIndex].name} drew 4 cards! Color changed to ${chosenColor}!`;
          this.advanceTurn(gameState);
          return action;
        }
        break;

      default:
        gameState.currentColor = playedCard.color;
    }

    if (playedCard.color && playedCard.value !== "wild" && playedCard.value !== "wild_draw4") {
      gameState.currentColor = playedCard.color;
    }

    this.advanceTurn(gameState);
    return action;
  }

  static advanceTurn(gameState: GameState): void {
    const increment = gameState.direction === "clockwise" ? 1 : -1;
    gameState.currentPlayerIndex =
      (gameState.currentPlayerIndex + increment + gameState.players.length) %
      gameState.players.length;
  }

  static drawCards(gameState: GameState, playerIndex: number, count: number): void {
    const player = gameState.players[playerIndex];
    
    for (let i = 0; i < count; i++) {
      if (gameState.drawPile.length === 0) {
        this.reshuffleDiscardPile(gameState);
      }

      const card = gameState.drawPile.pop();
      if (card) {
        player.cards.push(card);
      }
    }

    player.hasCalledUno = false;
  }

  static reshuffleDiscardPile(gameState: GameState): void {
    if (gameState.discardPile.length <= 1) return;

    const topCard = gameState.discardPile[gameState.discardPile.length - 1];
    const cardsToShuffle = gameState.discardPile.slice(0, -1);
    gameState.discardPile = [topCard];
    
    gameState.drawPile.push(...this.shuffleDeck(cardsToShuffle));
  }

  static checkWinner(player: Player): boolean {
    return player.cards.length === 0;
  }

  static findCardInHand(player: Player, cardId: string): Card | undefined {
    return player.cards.find((c) => c.id === cardId);
  }

  static removeCardFromHand(player: Player, cardId: string): Card | undefined {
    const index = player.cards.findIndex((c) => c.id === cardId);
    if (index !== -1) {
      return player.cards.splice(index, 1)[0];
    }
    return undefined;
  }

  static hasPlayableCard(player: Player, topCard: Card, currentColor: CardColor | null): boolean {
    return player.cards.some((card) => this.canPlayCard(card, topCard, currentColor, player.cards));
  }

  static penalizeForMissedUnoCall(player: Player, gameState: GameState): void {
    if (player.cards.length === 1 && !player.hasCalledUno) {
      this.drawCards(gameState, gameState.players.indexOf(player), 2);
    }
  }
}
