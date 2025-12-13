import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Board } from './components/board/board';
import { GameControls } from './components/game-controls/game-controls';
import { PlayerInfoComponent } from './components/player-info/player-info';
import { PromotionModalComponent } from './components/promotion-modal/promotion-modal';
import { ChessService, GameState, Move, LegalMoves } from './services/chess';
import { GameStateService } from './services/game-state.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, Board, GameControls, PlayerInfoComponent, PromotionModalComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  title = 'Chess Game';
  private chessService = inject(ChessService);
  private gameStateService = inject(GameStateService);

  gameState: GameState | null = null;
  selectedSquare: string | null = null;
  legalMoves: string[] = [];
  legalMovesRaw: string[] = [];

  // Promotion State
  showPromotionModal: boolean = false;
  pendingPromotionMove: { uciBase: string, color: 'w' | 'b' } | null = null;

  isLoading: boolean = true;
  errorMessage: string | null = null;

  // Derived state for UI
  status = this.gameStateService.status;
  turn = this.gameStateService.turn;
  moveHistory = this.gameStateService.moveHistory; // Full history

  // Split history - Corrected logic
  // If first move is White (index 0), then Even = White, Odd = Black.
  // If game starts, history is empty.
  // If user says it's flipped, we can try to be more robust.
  // But standard chess always starts White.
  get whiteMoves(): string[] {
    return this.moveHistory().filter((_, i) => i % 2 === 0);
  }

  get blackMoves(): string[] {
    return this.moveHistory().filter((_, i) => i % 2 !== 0);
  }

  get whiteCapturedPieces(): string[] {
    // White's panel shows what Black captured (White pieces lost) - Wait, user wants "Player Info -> Captured Pieces".
    // Usually means "Pieces I captured".
    // White captured Black pieces.
    // Service returns { whiteValuable: [Pieces White lost], blackValuable: [Pieces Black lost] }
    // So White Panel (Player) should show `blackValuable` (Pieces Black lost = Captured by White).
    return this.gameStateService.capturedPieces().blackValuable;
  }

  get blackCapturedPieces(): string[] {
    return this.gameStateService.capturedPieces().whiteValuable;
  }

  get isWhiteTurn(): boolean {
    return this.turn() === 'White' && this.status() === 'IN_PROGRESS';
  }

  get isBlackTurn(): boolean {
    return this.turn() === 'Black' && this.status() === 'IN_PROGRESS';
  }

  get whiteStatus(): string {
    if (this.status() === 'WHITE_WON') return 'Winner';
    if (this.status() === 'BLACK_WON') return 'Defeat';
    if (this.status() === 'DRAW') return 'Draw';
    return this.isWhiteTurn ? 'Playing' : 'Waiting';
  }

  get blackStatus(): string {
    if (this.status() === 'BLACK_WON') return 'Winner';
    if (this.status() === 'WHITE_WON') return 'Defeat';
    if (this.status() === 'DRAW') return 'Draw';
    return this.isBlackTurn ? 'Playing' : 'Waiting';
  }

  ngOnInit() {
    this.startNewGame();
  }

  startNewGame() {
    this.isLoading = true;
    this.errorMessage = null;
    this.chessService.initGame().subscribe({
      next: (state) => {
        this.gameStateService.moveHistory.set([]);
        this.updateState(state);
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Failed to init game', err);
        this.isLoading = false;
        this.errorMessage = 'Could not connect to game server. Please ensure backend is running at localhost:8080 and try refreshing.';
      }
    });
  }

  updateState(state: GameState, resetSelection = true) {
    this.gameState = state;
    this.gameStateService.updateState(state);
    if (resetSelection) {
      this.selectedSquare = null;
      this.legalMoves = [];
      this.pendingPromotionMove = null;
      this.showPromotionModal = false;
    }

    if (state.botNext && state.status === 'IN_PROGRESS') {
      setTimeout(() => this.makeBotMove(), 500);
    }
  }

  makeBotMove() {
    if (!this.gameState) return;
    this.chessService.makeBotMove(this.gameState.id, 3).subscribe({
      next: (state) => this.updateState(state),
      error: (err) => console.error('Bot move failed', err)
    });
  }

  onSquareClicked(square: string) {
    if (!this.gameState) return;
    if (this.showPromotionModal) return; // Block clicks if modal open

    if (this.selectedSquare === square) {
      this.selectedSquare = null;
      this.legalMoves = [];
      return;
    }

    if (this.selectedSquare) {
      const moveUciBase = `${this.selectedSquare}${square}`;
      const isMove = this.legalMoves.includes(square);

      if (isMove) {
        // Check for promotion
        // Need to check raw moves if any starts with this base but longer (e.g. e7e8q)
        // OR simply check if piece is Pawn and rank is 8/1.
        // We don't have piece info handy locally easily without parsing FEN or checking board component state.
        // But we have `legalMovesRaw`.
        // If `legalMovesRaw` contains `${moveUciBase}q`, then it is a promotion.
        const isPromotion = this.legalMovesRaw.some(m => m.startsWith(moveUciBase) && m.length === 5);

        if (isPromotion) {
          this.pendingPromotionMove = {
            uciBase: moveUciBase,
            color: this.gameState.activeColor === 'w' ? 'w' : 'b'
          };
          this.showPromotionModal = true;
          return;
        }

        // Normal Move
        this.submitMove(moveUciBase);
        return;
      }
    }

    this.selectedSquare = square;
    this.chessService.getLegalMoves(this.gameState.id, square).subscribe({
      next: (response) => {
        this.legalMovesRaw = response.moves;
        this.legalMoves = response.moves.map(m => m.slice(2, 4));
      },
      error: (err) => {
        this.selectedSquare = null;
        this.legalMoves = [];
      }
    });
  }

  onPromote(pieceChar: string) {
    if (!this.pendingPromotionMove) return;
    const fullUci = this.pendingPromotionMove.uciBase + pieceChar;
    this.submitMove(fullUci);
    this.showPromotionModal = false;
    this.pendingPromotionMove = null;
  }

  onPromotionCancel() {
    this.showPromotionModal = false;
    this.pendingPromotionMove = null;
    this.selectedSquare = null;
    this.legalMoves = [];
  }

  submitMove(uci: string) {
    if (!this.gameState) return;
    const move: Move = {
      color: this.gameState.activeColor,
      uci: uci
    };

    this.chessService.makeMove(this.gameState.id, move).subscribe({
      next: (state) => this.updateState(state),
      error: (err) => {
        console.error('Move failed', err);
        this.selectedSquare = null;
        this.legalMoves = [];
      }
    });
  }
}
