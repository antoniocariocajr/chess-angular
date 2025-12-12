import { Component, Input, HostBinding } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
    selector: 'app-player-info',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './player-info.html',
    styleUrl: './player-info.css'
})
export class PlayerInfoComponent {
    @Input() name: string = 'Player';
    @Input() color: 'w' | 'b' = 'w';

    @HostBinding('class.active-turn')
    @Input() isTurn: boolean = false;

    @Input() moves: string[] = [];
    @Input() capturedPieces: string[] = [];
    @Input() status: string = 'Playing'; // Playing, Winner, Draw

    getPieceIcon(piece: string): string {
        const icons: { [key: string]: string } = {
            'p': '♟', 'n': '♞', 'b': '♝', 'r': '♜', 'q': '♛', 'k': '♚',
            'P': '♙', 'N': '♘', 'B': '♗', 'R': '♖', 'Q': '♕', 'K': '♔'
        };
        // If piece is uppercase and color is black, or lowercase and color is white, 
        // we might want to ensure we show the correct visual. 
        // For captured pieces, usually white captures black pieces (show black icons)
        // and black captures white pieces (show white icons).
        return icons[piece] || piece;
    }
}
