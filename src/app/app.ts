import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Board } from './components/board/board';
import { GameControls } from './components/game-controls/game-controls';
import { StatusBoard } from './components/status-board/status-board';
import { HistoryBoard } from './components/history-board/history-board';
import { ChessService, GameState, Move, LegalMoves } from './services/chess';
import { GameStateService } from './services/game-state.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, Board, GameControls, StatusBoard, HistoryBoard],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {
  title = 'bill-chess-angular';
  private chessService = inject(ChessService);
  private gameStateService = inject(GameStateService);

  gameState: GameState | null = null;
  selectedSquare: string | null = null;
  legalMoves: string[] = []; // Target squares
  legalMovesRaw: string[] = []; // Full UCI strings from backend

  isLoading: boolean = true;
  errorMessage: string | null = null;

  ngOnInit() {
    this.startNewGame();
  }

  startNewGame() {
    this.isLoading = true;
    this.errorMessage = null;
    this.chessService.initGame().subscribe({
      next: (state) => {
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

    // Check if bot needs to move
    if (state.botNext && state.status === 'IN_PROGRESS') {
      setTimeout(() => this.makeBotMove(), 500); // Small delay for UX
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
      // e.g. selected "e2", clicked "e4". Move is "e2e4"
      const moveUci = `${this.selectedSquare}${square}`;

      // Check if valid move by checking target (simplified validation)
      const isMove = this.legalMoves.includes(square);

      if (isMove) {
        // Find the full UCI from raw moves if possible to handle promotion correctly
        // But legalMovesRaw is list of strings. We should better match there.
        // For now, assume standard non-promotion or auto-queen.

        // Execute move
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

    // Select new square
    this.selectedSquare = square;
    this.chessService.getLegalMoves(this.gameState.id, square).subscribe({
      next: (response) => {
        this.legalMovesRaw = response.moves;
        // Extract target squares. e.g. "e2e4" -> "e4".
        this.legalMoves = response.moves.map(m => m.slice(2, 4));
      },
      error: (err) => {
        // Likely not a piece of current color or empty.
        this.selectedSquare = null;
        this.legalMoves = [];
      }
    });
  }
}
