import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameStateService } from '../../services/game-state.service';

@Component({
    selector: 'app-history-board',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './history-board.html',
    styleUrl: './history-board.css'
})
export class HistoryBoard {
    private gameStateService = inject(GameStateService);

    moveHistory = this.gameStateService.moveHistory;
    capturedPieces = this.gameStateService.capturedPieces;

    getPieceIcon(piece: string): string {
        const icons: { [key: string]: string } = {
            'p': '♟', 'n': '♞', 'b': '♝', 'r': '♜', 'q': '♛', 'k': '♚',
            'P': '♙', 'N': '♘', 'B': '♗', 'R': '♖', 'Q': '♕', 'K': '♔'
        };
        return icons[piece] || piece;
    }
}
