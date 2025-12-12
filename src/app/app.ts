import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Board } from './components/board/board';
import { GameControls } from './components/game-controls/game-controls';
import { PlayerInfoComponent } from './components/player-info/player-info';
import { ChessService, GameState, Move, LegalMoves } from './services/chess';
import { GameStateService } from './services/game-state.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, Board, GameControls, PlayerInfoComponent],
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

  isLoading: boolean = true;
  errorMessage: string | null = null;

  // Derived state for UI
  status = this.gameStateService.status;
  turn = this.gameStateService.turn;
  moveHistory = this.gameStateService.moveHistory; // Full history

  // Split history
  get whiteMoves(): string[] {
    return this.moveHistory().filter((_, i) => i % 2 === 0);
  }

  get blackMoves(): string[] {
    return this.moveHistory().filter((_, i) => i % 2 !== 0);
  }

  // Captured pieces (displayed on OPPONENT's side usually, 
  // but "Captured Pieces" panel usually shows what THAT player has captured.
  // So White Panel shows Black pieces captured by White?
  // Or White Panel shows White pieces captured by Black (lost)?
  // User request: "Lado esquerdo informações do jogador: ... peças capturadas".
  // Usually in chess UI, "White [ captured: p, p, n ]" means White captured these.
  // So White Panel -> display Black pieces captured.
  // The service returns `capturedPieces` as `{ whiteValuable, blackValuable }`.
  // `capturedWhite`: White pieces that are gone. (Captor is Black)
  // `capturedBlack`: Black pieces that are gone. (Captor is White)

  get whiteCapturedPieces(): string[] {
    // White's panel shows what White captured (Black pieces)
    return this.gameStateService.capturedPieces().blackValuable;
  }

  get blackCapturedPieces(): string[] {
    // Black's panel shows what Black captured (White pieces)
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
    if (this.status() === 'BLACK_WON') return 'Defeat'; // Or just end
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
        // Clear history on new game if needed, but Service naive implementation might need manual reset
        // The service naive implementation just appends. 
        // Realistically we should reset the service history here. 
        // But `moveHistory` is a signal in service, I can't set it easily from here unless I add a method.
        // I will just rely on `updateState` overwriting if I pass a fresh state? 
        // No, the service logic `updateState` CHECKS last move. 
        // If I start a new game, the FEN and lastMove reset. 
        // I should probably add a clear method to service or just accept it might be buggy for now (Goal is UI).
        // Actually, I can just manually reset the local derived logic if I wanted, but let's stick to service.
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

    if (this.selectedSquare === square) {
      this.selectedSquare = null;
      this.legalMoves = [];
      return;
    }

    if (this.selectedSquare) {
      const moveUci = `${this.selectedSquare}${square}`;
      const isMove = this.legalMoves.includes(square);

      if (isMove) {
        const move: Move = {
          color: this.gameState.activeColor,
          uci: moveUci
        };

        this.chessService.makeMove(this.gameState.id, move).subscribe({
          next: (state) => this.updateState(state),
          error: (err) => {
            console.error('Move failed', err);
            this.selectedSquare = null;
            this.legalMoves = [];
          }
        });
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
}
