import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-board',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './board.html',
  styleUrl: './board.css',
})
export class Board implements OnChanges {
  @Input() fen: string = '';
  @Input() legalMoves: string[] = []; // Target squares, e.g., ["e3", "e4"]
  @Input() lastMove: string | null = null; // e.g., "e2e4"
  @Input() orientation: 'w' | 'b' = 'w';

  @Output() squareClicked = new EventEmitter<string>();

  boardState: string[][] = []; // 8x8 grid of piece chars
  ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
  files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

  constructor() {
    this.initializeBoard();
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['fen']) {
      this.parseFen(this.fen);
    }
  }

  initializeBoard() {
    this.boardState = Array(8).fill(null).map(() => Array(8).fill(''));
  }

  parseFen(fen: string) {
    if (!fen) return;
    const [position] = fen.split(' ');
    let row = 0;
    let col = 0;
    this.initializeBoard();

    for (const char of position) {
      if (char === '/') {
        row++;
        col = 0;
      } else if (/\d/.test(char)) {
        col += parseInt(char, 10);
      } else {
        this.boardState[row][col] = char;
        col++;
      }
    }
  }

  getPieceIcon(piece: string): string {
    const icons: { [key: string]: string } = {
      'P': '♙', 'N': '♘', 'B': '♗', 'R': '♖', 'Q': '♕', 'K': '♔',
      'p': '♟', 'n': '♞', 'b': '♝', 'r': '♜', 'q': '♛', 'k': '♚'
    };
    return icons[piece] || '';
  }

  onSquareClick(rankIndex: number, fileIndex: number) {
    const rank = this.ranks[rankIndex];
    const file = this.files[fileIndex];
    this.squareClicked.emit(file + rank);
  }

  isLightSquare(rankIndex: number, fileIndex: number): boolean {
    return (rankIndex + fileIndex) % 2 === 0;
  }

  isHighlight(rankIndex: number, fileIndex: number): boolean {
    const square = this.files[fileIndex] + this.ranks[rankIndex];
    // Highlight if it's a legal move target OR selected source (need input for selected source?)
    // Actually, standard way is to show dots on legal targets.
    // Parent component manages selection logic?
    // For now, check if square is in legalMoves.
    // legalMoves usually contains full move strings or target squares?
    // If parent passes targets like "e3", then exact match.
    return this.legalMoves.includes(square);
  }
}
