import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-game-controls',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './game-controls.html',
  styleUrl: './game-controls.css',
})
export class GameControls {
  @Input() status: string = ''; // IN_PROGRESS, CHECKMATE, etc.
  @Input() activeColor: string = 'w';
  @Input() inCheck: boolean = false;

  @Output() newGame = new EventEmitter<void>();

  get statusMessage(): string {
    if (this.status === 'CHECKMATE') return 'Checkmate!';
    if (this.status === 'STALEMATE') return 'Stalemate!';
    if (this.inCheck) return 'Check!';
    return `Turn: ${this.activeColor === 'w' ? 'White' : 'Black'}`;
  }
}
