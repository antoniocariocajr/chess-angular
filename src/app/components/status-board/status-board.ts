import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GameStateService } from '../../services/game-state.service';

@Component({
    selector: 'app-status-board',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './status-board.html',
    styleUrl: './status-board.css'
})
export class StatusBoard {
    private gameStateService = inject(GameStateService);

    status = this.gameStateService.status;
    turn = this.gameStateService.turn;
    halfMoveClock = this.gameStateService.halfMoveClock;
    fullMoveNumber = this.gameStateService.fullMoveNumber;
    inCheck = this.gameStateService.inCheck;
}
